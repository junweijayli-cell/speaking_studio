'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const R=require('../browser-runtime.js');
function speechHost(){
  const instances=[];
  class Recognition{
    constructor(){instances.push(this);this.starts=0;this.stops=0;this.aborts=0;}
    start(){this.starts++;}
    stop(){this.stops++;}
    abort(){this.aborts++;}
  }
  return {SpeechRecognition:Recognition,isSecureContext:true,instances};
}
const phrase=(text,final=true)=>Object.assign([{transcript:text}],{isFinal:final});
test('browser speech is unavailable without a recognition API or secure context',()=>{
  assert.equal(R.createDictation({isSecureContext:true}),null);assert.equal(R.createDictation({...speechHost(),isSecureContext:false}),null);
});
test('start reaches the recognition API synchronously and resolves only when listening',async()=>{
  const host=speechHost(),speech=R.createDictation(host),states=[];
  const started=speech.start({onState:s=>states.push(s)});assert.equal(host.instances[0].starts,1);assert.deepEqual(states,['starting']);
  host.instances[0].onstart();await started;assert.deepEqual(states,['starting','listening']);
  const stopped=speech.stop();host.instances[0].onend();await stopped;
});
test('incremental recognition results do not duplicate final text; partial text is separate',async()=>{
  const host=speechHost(),speech=R.createDictation(host),finals=[],partials=[];
  const start=speech.start({onFinal:t=>finals.push(t),onPartial:t=>partials.push(t)}),rec=host.instances[0];rec.onstart();await start;
  rec.onresult({resultIndex:0,results:[phrase('I recommend approval.'),phrase('By Fri',false)]});
  rec.onresult({resultIndex:1,results:[phrase('I recommend approval.'),phrase('By Friday.')]});
  assert.deepEqual(finals,['I recommend approval.','By Friday.']);assert.deepEqual(partials,['By Fri','']);
  const stop=speech.stop();rec.onend();await stop;
});
test('stop waits for the recogniser to emit its final phrase and end',async()=>{
  const host=speechHost(),speech=R.createDictation(host),finals=[];const start=speech.start({onFinal:t=>finals.push(t)}),rec=host.instances[0];rec.onstart();await start;
  let resolved=false;const stop=speech.stop().then(()=>resolved=true);await Promise.resolve();assert.equal(resolved,false);assert.equal(rec.stops,1);
  rec.onresult({resultIndex:0,results:[phrase('The last words.')]});rec.onend();await stop;assert.deepEqual(finals,['The last words.']);assert.equal(resolved,true);
});
test('permission denial is normalised and aborts the native recogniser',async()=>{
  const host=speechHost(),speech=R.createDictation(host),start=speech.start({});host.instances[0].onerror({error:'not-allowed'});await assert.rejects(start,{code:'not_granted'});assert.equal(host.instances[0].aborts,1);await speech.stop();
});
test('network errors after start reach the application error callback',async()=>{
  const host=speechHost(),speech=R.createDictation(host),errors=[];const start=speech.start({onError:e=>errors.push(e.code)});host.instances[0].onstart();await start;host.instances[0].onerror({error:'network'});assert.deepEqual(errors,['speech_network']);await speech.stop();
});
test('a service pause restarts recognition without reopening a completed take',async()=>{
  const host=speechHost(),speech=R.createDictation(host);const start=speech.start({});host.instances[0].onstart();await start;host.instances[0].onend();await new Promise(resolve=>setTimeout(resolve,330));assert.equal(host.instances.length,2);host.instances[1].onstart();const stop=speech.stop();host.instances[1].onend();await stop;await new Promise(resolve=>setTimeout(resolve,330));assert.equal(host.instances.length,2);
});
test('recognition accent is validated and applied to subsequent takes',async()=>{
  const host=speechHost(),speech=R.createDictation(host);speech.setLanguage('en-GB');const start=speech.start({});assert.equal(host.instances[0].lang,'en-GB');host.instances[0].onstart();await start;const stop=speech.stop();host.instances[0].onend();await stop;assert.throws(()=>speech.setLanguage('invalid'),{code:'invalid_language'});
});
test('structured-output schemas forbid additional properties at every object level',()=>{
  const schema=R.strictSchema({type:'object',properties:{scores:{type:'object',properties:{clarity:{type:'number'}}},beats:{type:'array',items:{type:'object',properties:{name:{type:'string'}}}}}});assert.equal(schema.additionalProperties,false);assert.equal(schema.properties.scores.additionalProperties,false);assert.equal(schema.properties.beats.items.additionalProperties,false);
});
test('coach refuses a request before Puter sign-in without invoking AI',async()=>{
  let calls=0;const coach=R.createCoach({puter:{auth:{isSignedIn:()=>false},ai:{chat:()=>calls++}}});await assert.rejects(coach.json({}),{code:'sign_in_required'});assert.equal(calls,0);
});
test('Puter receives schema, bounded generation and abort signal; only readable verdict streams',async()=>{
  let request;const messages=[],parts=[];const reply={verdict:'A clear recommendation.',scores:{clarity:80}};
  const host={puter:{auth:{isSignedIn:()=>true},ai:{async chat(msg,options){request=options;messages.push(...msg);return (async function*(){for(const text of [JSON.stringify(reply).slice(0,38),JSON.stringify(reply).slice(38)])yield {type:'text',text};})();}}}};
  const coach=R.createCoach(host),controller=new AbortController();const result=await coach.json({system:'Coach safely.',prompt:'Practice data.',schema:{type:'object',properties:{}},signal:controller.signal,onText:s=>parts.push(s)});
  assert.deepEqual(result,reply);assert.equal(request.stream,true);assert.equal(request.fallback,false);assert.equal(request.max_tokens,2200);assert.equal(request.model,'gpt-4.1-mini');assert.ok(request.signal instanceof AbortSignal);assert.equal(messages[0].role,'system');assert.ok(parts.every(p=>p==='A clear recommendation.'));
});
test('Stop aborts the SDK request rather than only hiding feedback',async()=>{
  let aborted=false;const host={puter:{auth:{isSignedIn:()=>true},ai:{chat:(_,opts)=>new Promise((ok,no)=>opts.signal.addEventListener('abort',()=>{aborted=true;no(new DOMException('Stopped','AbortError'));}))}}};
  const coach=R.createCoach(host),controller=new AbortController();const pending=coach.json({system:'',prompt:'',schema:{},signal:controller.signal});controller.abort();await assert.rejects(pending,{name:'AbortError'});assert.equal(aborted,true);
});
test('Puter errors distinguish quota, rate limits, authentication and cancelled sign-in',()=>{
  assert.equal(R.normaliseError({code:'insufficient_funds'}).code,'quota_exceeded');assert.equal(R.normaliseError({status:429}).code,'rate_limited');assert.equal(R.normaliseError({error:'auth_window_closed'}).code,'auth_cancelled');assert.equal(R.normaliseError({error:'popup_blocked'}).code,'popup_blocked');assert.equal(R.normaliseError({status:401}).code,'sign_in_required');
});
test('malformed AI output is rejected, not replaced with invented coach feedback',()=>{
  assert.throws(()=>R.parseReply('{broken'),{code:'invalid_response'});assert.deepEqual(R.parseReply('```json\n{"verdict":"Fine"}\n```'),{verdict:'Fine'});
});
test('pressure: Stop settles even if the SDK ignores its abort signal',async()=>{
  let rejectSDK;const host={puter:{auth:{isSignedIn:()=>true},ai:{chat:()=>new Promise((ok,no)=>rejectSDK=no)}}};
  const controller=new AbortController(),pending=R.createCoach(host).json({system:'',prompt:'',schema:{},signal:controller.signal});controller.abort();
  const outcome=await Promise.race([pending.then(()=> 'resolved',e=>e.name),new Promise(ok=>setTimeout(()=>ok('still pending'),40))]);
  rejectSDK(new DOMException('Cleanup','AbortError'));await pending.catch(()=>{});assert.equal(outcome,'AbortError');
});
test('pressure: Stop settles while an SDK stream stops yielding',async()=>{
  let rejectRead;const host={puter:{auth:{isSignedIn:()=>true},ai:{async chat(){return {[Symbol.asyncIterator](){return {next:()=>new Promise((ok,no)=>rejectRead=no)}}};}}}};
  const controller=new AbortController(),pending=R.createCoach(host).json({system:'',prompt:'',schema:{},signal:controller.signal});await Promise.resolve();await Promise.resolve();controller.abort();
  const outcome=await Promise.race([pending.then(()=> 'resolved',e=>e.name),new Promise(ok=>setTimeout(()=>ok('still pending'),40))]);
  rejectRead(new DOMException('Cleanup','AbortError'));await pending.catch(()=>{});assert.equal(outcome,'AbortError');
});
