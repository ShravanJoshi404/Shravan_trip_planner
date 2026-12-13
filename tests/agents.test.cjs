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
 const services={ season:()=>concurrent({entries:[],forecasts:[]}),logistics:()=>concurrent(route()),culture:()=>concurrent(culture()),compose:async()=>itinerary(),budget:async(_request,draft)=>{seenDraft=draft;return budget()} };
 const result=await orchestratePlanner(request,context,new AbortController().signal,services);
 assert.equal(started,3);assert.equal(seenDraft.days[0].city,"Kochi");assert.deepEqual(result.days.map(d=>d.estCostINR),[1000,2000]);
 const bad={...services,compose:async()=>{const x=itinerary();x.days[0].city="Delhi";return x}};
 await assert.rejects(()=>orchestratePlanner(request,context,new AbortController().signal,bad));
 const infeasible={...services,budget:async()=>({status:"infeasible",dailyEstimates:[],explanation:"Too costly"})};
 await assert.rejects(()=>orchestratePlanner(request,context,new AbortController().signal,infeasible),e=>e.code==="BUDGET_TOO_LOW");
});
