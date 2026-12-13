require("./register-typescript.cjs");
const test = require("node:test");
const assert = require("node:assert/strict");
const { request, itinerary } = require("./fixtures.cjs");
const { parseChatRequest, readChatBody, CHAT_BODY_LIMIT } = require("../lib/chat-request.ts");
const chat = require("../lib/trip-chat.ts");
const { POST } = require("../app/api/chat/route.ts");
const { TRIP_CHAT_SYSTEM_PROMPT } = require("../lib/prompts.ts");
const question = (text="Can we rest more?") => ({id:"q1",role:"user",parts:[{type:"text",text}]});
const payload = () => ({messages:[question()],tripRequest:structuredClone(request),itinerary:itinerary()});
const req = (body, signal) => new Request("http://localhost/api/chat",{method:"POST",body:JSON.stringify(body),signal});
function source(parts) { return {stream:new ReadableStream({start(controller){for(const part of parts)controller.enqueue(part);controller.close();}})}; }

test("chat contract permits text states and rejects roles, tools, files, blank/long text, duplicate IDs and excessive history", async()=>{
  await parseChatRequest(payload());
  const okay=payload();okay.messages[0].parts[0].state="done";await parseChatRequest(okay);
  for(const mutate of [
    b=>b.messages[0].role="system", b=>b.messages[0].role="developer", b=>b.messages[0].role="assistant",
    b=>b.messages[0].parts=[{type:"file",url:"https://example.com",mediaType:"text/plain"}],
    b=>b.messages[0].parts=[{type:"tool-search",toolCallId:"t"}],
    b=>b.messages[0].parts[0].text=" ", b=>b.messages[0].parts[0].text="x".repeat(2001),
    b=>b.messages.push(question()), b=>b.messages=Array.from({length:21},(_,i)=>({...question(),id:String(i)})),
    b=>b.tripRequest.budgetINR=0, b=>b.itinerary.days[0].estCostINR={min:1,max:2},
  ]) {const body=payload();mutate(body);await assert.rejects(()=>parseChatRequest(body));}
});

test("body reader bounds actual UTF-8 bytes even without content-length",async()=>{
  assert.deepEqual(await readChatBody(req(payload())),payload());
  const body='"'+"\u20b9".repeat(23000)+'"';
  assert.ok(body.length<CHAT_BODY_LIMIT);assert.ok(Buffer.byteLength(body)>CHAT_BODY_LIMIT);
  await assert.rejects(()=>readChatBody(new Request("http://localhost",{method:"POST",body})),e=>e.status===413);
  await assert.rejects(()=>readChatBody(new Request("http://localhost",{method:"POST",body:"{"})),e=>e.status===400);
});

test("chat route validates trip before provider and safely handles missing configuration",async()=>{
  const original=chat.callTripChat;const key=process.env.GOOGLE_GENERATIVE_AI_API_KEY;let calls=0;
  chat.callTripChat=()=>{calls++;throw Error("must not call")};
  try{
    process.env.GOOGLE_GENERATIVE_AI_API_KEY="";
    for(const mutate of [b=>b.tripRequest.regionOrCities="Paris",b=>b.itinerary.days[0].city="Paris",b=>b.itinerary.days[0].estCostINR=30000,b=>b.itinerary.days[0].travel.hours=3]){
      const body=payload();mutate(body);assert.equal((await POST(req(body))).status,422);
    }
    const missing=await POST(req(payload()));assert.equal(missing.status,503);assert.equal((await missing.json()).error.code,"CHAT_NOT_CONFIGURED");assert.equal(calls,0);
  }finally{chat.callTripChat=original;if(key===undefined)delete process.env.GOOGLE_GENERATIVE_AI_API_KEY;else process.env.GOOGLE_GENERATIVE_AI_API_KEY=key;}
});

test("route streams multiple deltas with current trip/history, safe mid-stream errors and bounded answers",async()=>{
  const original=chat.callTripChat;const key=process.env.GOOGLE_GENERATIVE_AI_API_KEY;
  process.env.GOOGLE_GENERATIVE_AI_API_KEY="synthetic-test-key";
  try{
    let captured;let capturedSignal;
    chat.callTripChat=(messages,signal)=>{captured=messages;capturedSignal=signal;return source([{type:"start"},{type:"text-start",id:"t"},{type:"text-delta",id:"t",text:"Take breaks. "},{type:"text-delta",id:"t",text:"Keep afternoons light."},{type:"text-end",id:"t"},{type:"finish",finishReason:"stop"}]);};
    const controller=new AbortController();const response=await POST(req(payload(),controller.signal));
    assert.equal(response.status,200);assert.equal(response.headers.get("cache-control"),"no-store");assert.match(response.headers.get("content-type"),/event-stream/);
    const text=await response.text();assert.match(text,/Take breaks/);assert.match(text,/Keep afternoons/);assert.equal((text.match(/text-delta/g)||[]).length,2);
    assert.match(captured[0].content,/Kochi/);assert.match(captured[0].content,/budgetINR/);assert.equal(captured.at(-1).content[0].text,"Can we rest more?");controller.abort();assert.equal(capturedSignal.aborted,true);
    chat.callTripChat=()=>source([{type:"start"},{type:"text-start",id:"t"},{type:"text-delta",id:"t",text:"Partial"},{type:"error",error:Object.assign(Error("SECRET provider detail"),{statusCode:429})}]);
    const failed=await(await POST(req(payload()))).text();assert.match(failed,/request limit/);assert.ok(!failed.includes("SECRET"));
    chat.callTripChat=()=>source([{type:"start"},{type:"text-start",id:"t"},{type:"text-delta",id:"t",text:"x".repeat(10000)},{type:"text-end",id:"t"},{type:"finish",finishReason:"length"}]);
    const bounded=await(await POST(req(payload()))).text();const delta=bounded.split("\n").filter(line=>line.startsWith("data: {")).map(line=>JSON.parse(line.slice(6))).filter(part=>part.type==="text-delta").map(part=>part.delta).join("");assert.ok(delta.length<=2000);assert.match(delta,/Reply shortened/);
    for(const [statusCode,expected] of [[429,429],[401,503],[500,502]]){chat.callTripChat=()=>{throw Object.assign(Error("private details"),{statusCode});};const failed=await POST(req(payload()));assert.equal(failed.status,expected);assert.ok(!(await failed.text()).includes("private details"));}
    assert.equal(chat.chatProblem(Error("secret"),true).code,"CHAT_TIMEOUT");
    assert.match(TRIP_CHAT_SYSTEM_PROMPT,/not JSON/);assert.match(TRIP_CHAT_SYSTEM_PROMPT,/predicted estimates/);
  }finally{chat.callTripChat=original;if(key===undefined)delete process.env.GOOGLE_GENERATIVE_AI_API_KEY;else process.env.GOOGLE_GENERATIVE_AI_API_KEY=key;}
});


test("timeout becomes a safe stream error; client cancellation stays an abort", async()=>{
  const original=chat.callTripChat;const originalTimeout=AbortSignal.timeout;const key=process.env.GOOGLE_GENERATIVE_AI_API_KEY;
  process.env.GOOGLE_GENERATIVE_AI_API_KEY="synthetic-test-key";
  try{
    for(const clientCancelled of [false,true]){
      const timeout=new AbortController();const client=new AbortController();
      AbortSignal.timeout=()=>timeout.signal;
      chat.callTripChat=(_messages,signal)=>({stream:new ReadableStream({start(controller){
        controller.enqueue({type:"start"});controller.enqueue({type:"text-start",id:"t"});controller.enqueue({type:"text-delta",id:"t",text:"First chunk"});
        signal.addEventListener("abort",()=>{controller.enqueue({type:"abort"});controller.close();},{once:true});
      }})});
      const response=await POST(req(payload(),client.signal));const reader=response.body.getReader();
      const first=await reader.read();assert.equal(first.done,false);
      let text=new TextDecoder().decode(first.value);
      if(clientCancelled)client.abort();else timeout.abort();
      while(true){const chunk=await reader.read();if(chunk.done)break;text+=new TextDecoder().decode(chunk.value);}
      if(clientCancelled){assert.match(text,/"type":"abort"/);assert.ok(!text.includes("took too long"));}
      else {assert.match(text,/took too long/);assert.match(text,/"type":"error"/);}
    }
  }finally{chat.callTripChat=original;AbortSignal.timeout=originalTimeout;if(key===undefined)delete process.env.GOOGLE_GENERATIVE_AI_API_KEY;else process.env.GOOGLE_GENERATIVE_AI_API_KEY=key;}
});
