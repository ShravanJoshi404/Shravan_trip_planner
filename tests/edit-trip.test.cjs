require('./register-typescript.cjs');
const test=require('node:test');const assert=require('node:assert/strict');
const {request,day,itinerary}=require('./fixtures.cjs');const edit=require('../lib/trip-edit.ts');const {prepareTrip}=require('../lib/travel-reference.ts');const {POST}=require('../app/api/edit-trip/route.ts');
const trip={...request,regionOrCities:'Bangalore, Mysore',startingCity:'Bangalore',days:4,endDate:'2027-12-04'};
const plan={...itinerary(),days:[day(1,'Bengaluru'),day(2,'Bengaluru'),day(3,'Bengaluru'),day(4,'Mysuru',{mode:'road',from:'Bengaluru',to:'Mysuru',hours:4})]};
const changed={...plan,days:[day(1,'Bengaluru'),day(2,'Bengaluru'),day(3,'Mysuru',{mode:'road',from:'Bengaluru',to:'Mysuru',hours:4}),day(4,'Mysuru')]};
const prepared=prepareTrip(trip);const payload=()=>({tripRequest:structuredClone(trip),itinerary:structuredClone(plan),instruction:'Spend two days in Mysore',conversation:[{role:'user',text:'I want two days in Mysore'},{role:'assistant',text:'You can spend two days in Mysuru.'}]});
const req=body=>new Request('http://localhost/api/edit-trip',{method:'POST',body:JSON.stringify(body)});
test('edit validation requires requested city days and preserves route and budget checks',()=>{
 assert.equal(prepared.ok,true);const result=edit.validateEdit({outcome:'updated',message:'Updated.',cityDayCounts:[{city:'Mysore',days:2}],itinerary:changed},trip,prepared.context);assert.equal(result.itinerary.days.filter(d=>d.city==='Mysuru').length,2);
 assert.throws(()=>edit.validateEdit({outcome:'updated',message:'Updated.',cityDayCounts:[{city:'Mysore',days:2}],itinerary:plan},trip,prepared.context),e=>e.code==='EDIT_NOT_MET');
 const over=structuredClone(changed);over.days[0].estCostINR=30000;assert.throws(()=>edit.validateEdit({outcome:'updated',message:'Updated.',cityDayCounts:[],itinerary:over},trip,prepared.context),e=>e.code==='BUDGET_TOO_LOW');
 assert.deepEqual(edit.validateEdit({outcome:'clarify',message:'Please clarify.',cityDayCounts:[],itinerary:null},trip,prepared.context),{outcome:'clarify',message:'Please clarify.'});
});
test('edit API rejects malformed and invalid original trip before calling the model; handles success and safe failure',async()=>{
 const original=edit.callTripEdit;const key=process.env.GOOGLE_GENERATIVE_AI_API_KEY;let calls=0;
 try{process.env.GOOGLE_GENERATIVE_AI_API_KEY='synthetic-test-key';edit.callTripEdit=async(body)=>{calls++;assert.equal(body.instruction,'Spend two days in Mysore');return {outcome:'updated',message:'Updated.',itinerary:changed};};
 const invalid=payload();invalid.itinerary.days[0].city='Paris';assert.equal((await POST(req(invalid))).status,422);assert.equal((await POST(req({...payload(),instruction:''}))).status,400);assert.equal(calls,0);
 const response=await POST(req(payload()));assert.equal(response.status,200);assert.equal((await response.json()).itinerary.days[2].city,'Mysuru');assert.equal(calls,1);
 edit.callTripEdit=()=>{throw Object.assign(new Error('private provider information'),{statusCode:429});};const failure=await POST(req(payload()));assert.equal(failure.status,429);assert.ok(!(await failure.text()).includes('private provider information'));
 }finally{edit.callTripEdit=original;if(key===undefined)delete process.env.GOOGLE_GENERATIVE_AI_API_KEY;else process.env.GOOGLE_GENERATIVE_AI_API_KEY=key;}
});
