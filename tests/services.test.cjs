require('./register-typescript.cjs');
const test=require('node:test');const assert=require('node:assert/strict');
const {request,day,itinerary}=require('./fixtures.cjs');
const {foreignBudgetINR,inrToForeignMinor,parseForeignMinor}=require('../lib/currency-contract.ts');
const currency=require('../lib/currency.ts');const weather=require('../lib/weather.ts');const {geocodeCity}=require('../lib/geocode-city.ts');const {dateForDay,TripRequest}=require('../lib/trip-request.ts');
test('foreign budgets use exact arithmetic and never round the INR ceiling upwards',()=>{
 assert.equal(parseForeignMinor('10.05'),1005);assert.ok(Number.isNaN(parseForeignMinor('10.001')));assert.equal(foreignBudgetINR(1005,'92.42'),928);assert.equal(inrToForeignMinor(928,'92.42'),1004);
 for(const currencyName of ['USD','EUR','GBP']){const trip={...request,budgetINR:928,foreignBudget:{currency:currencyName,amountMinorUnits:1005,quote:{rate:'92.42',date:'2027-01-01'}}};assert.equal(TripRequest.safeParse(trip).success,true);assert.equal(TripRequest.safeParse({...trip,budgetINR:929}).success,false);}
});
test('currency service honors scaled amount and validates provider rates',async()=>{
 const old=global.fetch;let requests=0;
 try{global.fetch=async(url)=>{requests++;const q=new URL(url).searchParams;const amount=Number(q.get('amount'));return Response.json({amount,base:q.get('base'),date:'2027-01-01',rates:{[q.get('symbols')]:amount*92.42}});};
 const converted=await currency.convertCurrencyAmount({amount:100,base:'EUR',symbols:'INR'});assert.equal(converted.convertedAmount,9242);assert.equal(converted.date,'2027-01-01');
 const same=await currency.convertCurrencyAmount({amount:20,base:'GBP',symbols:'GBP'});assert.equal(same.convertedAmount,20);assert.equal(requests,1);
 const quote=await currency.getCurrencyQuote('EUR');assert.equal(quote.rate,'92.42');
 const req={...request,budgetINR:9242,foreignBudget:{currency:'EUR',amountMinorUnits:10000,quote}};await currency.verifyTripQuote(req,undefined,true);
 await assert.rejects(()=>currency.verifyTripQuote({...req,foreignBudget:{...req.foreignBudget,quote:{...quote,rate:'92.43'}}},undefined,true),e=>e.code==='RATE_CHANGED');
 global.fetch=async()=>Response.json({amount:1,base:'USD',date:'2027-01-01',rates:{INR:0}});await assert.rejects(()=>currency.getCurrencyQuote('USD'));
 }finally{global.fetch=old;}
});
test('weather boundary is based on Kolkata calendar date; out-of-window dates never fetch',async()=>{
 const old=global.fetch;let calls=0;global.fetch=async()=>{calls++;throw Error('must not call')};
 try{const now=new Date('2027-12-31T19:00:00Z');assert.equal(weather.indiaToday(now),'2028-01-01');const plan={...itinerary(),days:[day(1,'Kochi'),day(2,'Kochi')]};const trip={...request,startDate:'2028-01-16',endDate:'2028-01-17'};
 const result=await weather.weatherForTrip(trip,plan,undefined,now);assert.deepEqual(result.days.map(x=>x.status),['unavailable','future']);assert.equal(calls,1);
 calls=0;const future=await weather.weatherForTrip({...trip,startDate:'2028-01-17'},plan,undefined,now);assert.deepEqual(future.days.map(x=>x.status),['future','future']);assert.equal(calls,0);
 calls=0;const past=await weather.weatherForTrip({...trip,startDate:'2027-12-29'},plan,undefined,now);assert.deepEqual(past.days.map(x=>x.status),['past','past']);assert.equal(calls,0);
 }finally{global.fetch=old;}
});
test('geocoding rejects foreign or ambiguous results and weather reports missing values honestly',async()=>{
 const old=global.fetch;let geoCalls=0,forecastCalls=0;
 try{global.fetch=async(url)=>{const u=new URL(url);if(u.hostname.startsWith('geocoding')){geoCalls++;return Response.json({results:[{name:'Udupi',latitude:13.34,longitude:74.74,country_code:'US',admin1:'Karnataka',feature_code:'PPL'}]});}throw Error('unexpected')};assert.equal(await geocodeCity('Udupi'),null);
 global.fetch=async(url)=>{const u=new URL(url);if(u.hostname.startsWith('geocoding')){geoCalls++;return Response.json({results:[{name:'Udupi',latitude:13.34,longitude:74.74,country_code:'IN',admin1:'Karnataka',feature_code:'PPL'}]});}forecastCalls++;const today=weather.indiaToday();return Response.json({timezone:'Asia/Kolkata',daily_units:{temperature_2m_max:'\u00b0C',precipitation_probability_max:'%'},daily:{time:[today,dateForDay(today,2)],temperature_2m_max:[30,null],precipitation_probability_max:[40,20]}});};
 const today=weather.indiaToday();const trip={...request,startDate:today,endDate:dateForDay(today,2)};const plan={...itinerary(),days:[day(1,'Udupi'),day(2,'Udupi')]};const result=await weather.weatherForTrip(trip,plan);assert.deepEqual(result.days.map(x=>x.status),['available','partial']);assert.equal(result.days[1].maxTemperatureC,null);assert.equal(forecastCalls,1);assert.ok(geoCalls>0);
 }finally{global.fetch=old;}
});

test('itinerary API verifies the provider rate and rejects a changed quote before model generation',async()=>{
 const planner=require('../lib/plan-itinerary.ts');const {POST}=require('../app/api/itinerary/route.ts');const originalPlanner=planner.callPlanner;const oldFetch=global.fetch;const key=process.env.GOOGLE_GENERATIVE_AI_API_KEY;let calls=0;
 try{process.env.GOOGLE_GENERATIVE_AI_API_KEY='test-only-not-a-real-key';global.fetch=async()=>Response.json({amount:1,base:'GBP',date:'2027-01-01',rates:{INR:100.25}});planner.callPlanner=async()=>{calls++;return itinerary();};
 const quote={rate:'100.25',date:'2027-01-01'};const req={...request,budgetINR:10025,foreignBudget:{currency:'GBP',amountMinorUnits:10000,quote}};const post=body=>POST(new Request('http://localhost',{method:'POST',body:JSON.stringify(body)}));
 assert.equal((await post({...req,budgetINR:10026})).status,400);assert.equal(calls,0);
 const changed={...req,foreignBudget:{...req.foreignBudget,quote:{...quote,rate:'100.26'}},budgetINR:10026};assert.equal((await post(changed)).status,409);assert.equal(calls,0);
 assert.equal((await post(req)).status,200);assert.equal(calls,1);
 }finally{planner.callPlanner=originalPlanner;global.fetch=oldFetch;if(key===undefined)delete process.env.GOOGLE_GENERATIVE_AI_API_KEY;else process.env.GOOGLE_GENERATIVE_AI_API_KEY=key;}
});

test('weather API rejects malformed and unreviewed itineraries before external calls',async()=>{
 const {POST}=require('../app/api/weather/route.ts');const old=global.fetch;let calls=0;global.fetch=async()=>{calls++;throw Error('unexpected')};
 try{const plan=itinerary();plan.days[0].city='Paris';const r=await POST(new Request('http://localhost',{method:'POST',body:JSON.stringify({tripRequest:request,itinerary:plan})}));assert.equal(r.status,400);assert.equal(calls,0);assert.equal(r.headers.get('cache-control'),'no-store');}finally{global.fetch=old;}
});
