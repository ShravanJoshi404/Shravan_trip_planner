require("./register-typescript.cjs");
const test = require("node:test");
const assert = require("node:assert/strict");
const { request, itinerary } = require("./fixtures.cjs");
const { prepareTrip } = require("../lib/travel-reference.ts");
const { validateLogisticsAdvice, runLogisticsAgent } = require("../lib/agents/logistics.ts");
const { validateCultureAdvice } = require("../lib/agents/culture.ts");
const { validateBudgetAdvice } = require("../lib/agents/budget.ts");
const { orchestratePlanner } = require("../lib/agents/composer.ts");
const context = prepareTrip(request).context;
const route = () => ({ days: [1, 2].map(day => ({ day, city: "Kochi", travel: { from: "Kochi", to: "Kochi", mode: "none", hours: 0 }, pacing: "Allow time to rest." })) });
const culture = () => ({ cities: [{ city: "Kochi", ideas: [{ activity: "Explore local food", interest: "Food", practicalNote: "Confirm opening hours." }] }] });
const budget = () => ({ status: "feasible", dailyEstimates: [{ day: 1, estCostINR: 1000 }, { day: 2, estCostINR: 2000 }], explanation: "Group estimates." });
test("logistics validates reviewed routes, continuity, and group coverage", async () => {
 assert.equal(validateLogisticsAdvice(route(), request, context).days.length, 2);
 for (const change of [x => {x.days[0].city="Paris"}, x => {x.days[1].travel.hours=1}, x => {x.days[1].travel.from="Delhi"}, x => {x.days[0].day=2}]) { const x=route();change(x);assert.throws(()=>validateLogisticsAdvice(x,request,context), e=>e.code==="INVALID_LOGISTICS"); }
 const controller=new AbortController(); controller.abort(); await assert.rejects(()=>runLogisticsAgent(request,context,controller.signal),{name:"AbortError"});
});
test("culture validates cities and interests; budget enforces days and ceiling", () => {
 assert.equal(validateCultureAdvice(culture(),request,context).cities.length,1);
 const x=culture();x.cities[0].ideas[0].interest="Wildlife";assert.throws(()=>validateCultureAdvice(x,request,context));
 assert.equal(validateBudgetAdvice(budget(),request).status,"feasible");
 for(const change of [x=>{x.dailyEstimates[0].estCostINR=20001}, x=>{x.dailyEstimates[1].day=1}, x=>{x.status="infeasible"}]){const x=budget();change(x);assert.throws(()=>validateBudgetAdvice(x,request));}
});
test("orchestration runs first specialists concurrently, then budgets the actual draft", async () => {
 let started=0, release; const gate=new Promise(resolve=>release=resolve); let seenDraft;
 const concurrent=async(value)=>{started++;if(started===3)release();await gate;return value};
 const services={ season:()=>concurrent({entries:[],forecasts:[]}),logistics:()=>concurrent(route()),culture:()=>concurrent(culture()),compose:async()=>itinerary(),critic:async()=>({score:90,passed:true,fixes:[]}),budget:async(_request,draft)=>{seenDraft=draft;return budget()} };
 const result=await orchestratePlanner(request,context,new AbortController().signal,services);
 assert.equal(started,3);assert.equal(seenDraft.days[0].city,"Kochi");assert.deepEqual(result.days.map(d=>d.estCostINR),[1000,2000]);
 const bad={...services,compose:async()=>{const x=itinerary();x.days[0].city="Delhi";return x}};
 await assert.rejects(()=>orchestratePlanner(request,context,new AbortController().signal,bad));
 const infeasible={...services,budget:async()=>({status:"infeasible",dailyEstimates:[],explanation:"Too costly"})};
 await assert.rejects(()=>orchestratePlanner(request,context,new AbortController().signal,infeasible),e=>e.code==="BUDGET_TOO_LOW");
});


test("invalid model route falls back only to validated preflight references", async () => {
 const trip={...request,regionOrCities:"Bangalore, Mysore",startingCity:"Bangalore",days:4,endDate:"2027-12-04"};
 const prepared=prepareTrip(trip);assert.equal(prepared.ok,true);
 const result=await runLogisticsAgent(trip,prepared.context,new AbortController().signal,async()=>({days:[]}));
 assert.equal(result.days.length,4);assert.equal(result.days[0].city,"Bengaluru");
 assert.ok(result.days.some(x=>x.city==="Mysuru"));
 assert.equal(result.days.find(x=>x.travel.mode!=="none").travel.hours,4);
 const bad={...prepared.context,suggestedRoute:["Paris",...prepared.context.suggestedRoute.slice(1)]};
 await assert.rejects(()=>runLogisticsAgent(trip,bad,new AbortController().signal,async()=>({days:[]})),e=>e.code==="INVALID_LOGISTICS");
 await assert.rejects(()=>runLogisticsAgent(trip,prepared.context,new AbortController().signal,async()=>{throw new Error("provider unavailable")}),/provider unavailable/);
});


test("critic permits one revision, receives fixes, and rechecks updated budget", async () => {
 const calls={compose:0,budget:0,critic:0}; let sent;
 const services={season:async()=>({entries:[],forecasts:[]}),logistics:async()=>route(),culture:async()=>culture(),
  compose:async(_r,_c,_s,_l,_u,_signal,revision)=>{calls.compose++;sent=revision;return itinerary()},
  budget:async()=>{calls.budget++;return budget()}, critic:async()=>{calls.critic++;return calls.critic===1?{score:45,passed:false,fixes:["Allow a longer break."]}:{score:90,passed:true,fixes:[]}}};
 const result=await orchestratePlanner(request,context,new AbortController().signal,services);
 assert.deepEqual(calls,{compose:2,budget:2,critic:2});assert.deepEqual(sent.fixes,["Allow a longer break."]);assert.equal(sent.draft.days[0].estCostINR,1000);assert.equal(result.days.length,2);
 calls.compose=0;calls.budget=0;calls.critic=0;services.critic=async()=>{calls.critic++;return {score:45,passed:false,fixes:["Fix pacing."]}};
 await assert.rejects(()=>orchestratePlanner(request,context,new AbortController().signal,services),e=>e.code==="ITINERARY_REVIEW_FAILED");
 assert.deepEqual(calls,{compose:2,budget:2,critic:2});
});

test("critic validates score, fixes and cancellation", async () => {
 const {runCriticAgent}=require("../lib/agents/critic.ts");const signal=new AbortController().signal;
 assert.equal((await runCriticAgent(request,itinerary(),context,signal,async()=>({score:80,passed:true,fixes:[]}))).passed,true);
 for(const raw of [{score:100,passed:true,fixes:["x"]},{score:60,passed:true,fixes:[]},{score:50,passed:false,fixes:[]},{score:101,passed:true,fixes:[]}])
  await assert.rejects(()=>runCriticAgent(request,itinerary(),context,signal,async()=>raw),e=>e.code==="INVALID_CRITIQUE");
 const controller=new AbortController();controller.abort();await assert.rejects(()=>runCriticAgent(request,itinerary(),context,controller.signal),{name:"AbortError"});
 await assert.rejects(()=>runCriticAgent(request,itinerary(),context,signal,async()=>{throw new Error("provider failure")}),/provider failure/);
});
