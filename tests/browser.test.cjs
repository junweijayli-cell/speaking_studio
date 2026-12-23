'use strict';
const {test,before,after}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require('playwright');
const {createServer}=require('../scripts/serve.cjs');
let browser,server,url;
const output=path.join(__dirname,'output');
before(async()=>{
  fs.mkdirSync(output,{recursive:true});server=createServer();await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));url='http://127.0.0.1:'+server.address().port;
  browser=await chromium.launch({channel:process.env.STUDIO_BROWSER||'msedge',headless:true});
});
after(async()=>{await browser?.close();await new Promise(resolve=>server?.close(resolve));});
async function open(config=null,viewport={width:1440,height:1050}){
  const context=await browser.newContext({viewport,acceptDownloads:true});const page=await context.newPage();page.errors=[];page.on('pageerror',err=>page.errors.push(err.message));
  if(!config)await page.addInitScript(()=>{window.SpeakingStudioRuntime={};});
  if(config)await page.addInitScript(config=>{
    const data=new Map(),log=[],state={starts:0,stops:0,coachCalls:0,aborts:0,gesture:[],options:null,log};window.__mock=state;
    if(config.account){data.set('data/users/test-user/settings/preferences',{prep:0,fillerMode:'unknown',micChecked:false,weights:{pace:25,tics:20,sentence:20,opening:20,variety:15},teamOptIn:false,theme:'system'});}
    const runtime={};
    if(config.voice)runtime.dictation={start(options){state.starts++;state.gesture.push(navigator.userActivation.isActive);state.options=options;if(config.voiceError)return Promise.reject({code:config.voiceError});options.onState('listening');if(!config.noWords)options.onFinal('Um, I recommend the revised design.');return Promise.resolve();},async stop(){state.stops++;await new Promise(resolve=>setTimeout(resolve,15));if(!config.noWords)state.options.onFinal('Basically, we need approval by Friday.');state.options.onState('stopped');}};
    if(config.coach)runtime.sample={json(options){state.coachCalls++;state.lastRequest={cache:options.cache,modelTier:options.modelTier,context:JSON.parse(options.prompt)};options.onText('Keep the decision at the front of your answer.');if(config.coachError)return Promise.reject({code:config.coachError});if(config.malformed)return Promise.resolve({verdict:'broken'});if(config.slow)return new Promise((resolve,reject)=>options.signal.addEventListener('abort',()=>{state.aborts++;reject({name:'AbortError'});}));return Promise.resolve({verdict:'Your recommendation is easy to follow.',strongest_line:'I recommend the revised design.',fixes:['Name the decision owner.'],rewritten_opening:'Approve the revised design today to protect the programme.',beat_map:[{beat:'Point',covered:true,order:1,seconds:3,evidence:'The answer opens with a recommendation.'}],followups:['Who owns the approval?','What is the cost impact?','What happens if approval is delayed?'],next_drill:'Repeat the answer in thirty seconds.',scores:{clarity:80,structure:75,concision:82,confidence:78}});}};
    if(config.account){runtime.user={current:async()=>({id:'test-user',name:'Test colleague'}),profiles:async ids=>ids.map(id=>({id,name:'Test colleague'}))};runtime.db={get:async p=>{log.push(['get',p]);return data.get(p)||null;},list:async p=>{log.push(['list',p]);return [...data].filter(([k])=>k.startsWith(p+'/')).map(([,v])=>structuredClone(v));},set:async(p,value)=>{log.push(['set',p]);if(config.failWrites)throw Error('Test failure');data.set(p,structuredClone(value));},delete:async p=>{log.push(['delete',p]);if(config.failDelete)throw Error('Test delete failure');data.delete(p);}};state.getData=()=>Object.fromEntries(data);}
    window.SpeakingStudioRuntime=runtime;
  },config);
  await page.goto(url);await page.waitForFunction(()=>document.querySelector('[data-action="prepare"]')||document.querySelector('#main h1'));
  return {page,context};
}
async function zeroPrep(page){const range=page.locator('#prep-range');if(await range.count())await range.evaluate(el=>{el.value='0';el.dispatchEvent(new Event('input',{bubbles:true}));});}
async function typedTake(page,mode='scenario',text='I recommend the revised design. We need approval by Friday to protect the programme. Please confirm the owner today.',duration=12){
  await page.locator('[data-mode="'+mode+'"]').click();await zeroPrep(page);await page.locator('[data-action="prepare"]').click();await page.locator('#typed-transcript').fill(text);await page.locator('#manual-duration').fill(String(duration));await page.locator('[data-action="finish"]').click();await page.locator('.score-ring').waitFor();
}
test('all four typed flows finish, retain session results, and show four charts',async()=>{
  const {page,context}=await open();
  for(const mode of ['scenario','articulation','framework','pressure']){await typedTake(page,mode);assert.match(await page.locator('#practice-panel').innerText(),/Typed · estimated delivery/);}
  await page.locator('[data-page="progress"]').click();assert.equal(await page.locator('tbody tr').count(),4);assert.equal(await page.locator('.chart-grid .panel').count(),4);assert.match(await page.locator('#main').innerText(),/Session progress only/);assert.deepEqual(page.errors,[]);await context.close();
});
test('typed pace uses the user supplied spoken duration',async()=>{
  const {page,context}=await open();await typedTake(page,'scenario',Array(120).fill('word').join(' '),60);assert.match(await page.locator('.metrics-grid').innerText(),/120 WPM/);assert.deepEqual(page.errors,[]);await context.close();
});
test('custom prompts are usable and HTML is rendered as inert text',async()=>{
  const {page,context}=await open();await page.locator('[data-action="custom"]').click();
  const values={title:'<img src=x onerror="window.injected=true">',role:'Architect',audience:'Client',ask:'Please approve the layout.',stakes:'Issue date is Friday.',constraint:'Lead with the decision.'};
  for(const [name,value]of Object.entries(values))await page.locator('#custom-form [name="'+name+'"]').fill(value);
  await page.locator('#custom-form [type="submit"]').click();assert.equal(await page.locator('.scenario-title').innerText(),values.title);assert.equal(await page.evaluate(()=>window.injected),undefined);assert.equal(await page.locator('.scenario-title img').count(),0);await typedTake(page);assert.deepEqual(page.errors,[]);await context.close();
});
test('mic unavailable has an explicit fallback and does not start a fake microphone',async()=>{
  const {page,context}=await open();await page.locator('#mic-nav').click();assert.equal(await page.locator('[data-action="mic-start"]').isDisabled(),true);assert.match(await page.locator('#main').innerText(),/Microphone unavailable/);assert.deepEqual(page.errors,[]);await context.close();
});
test('zero score weights are rejected and theme can be changed',async()=>{
  const {page,context}=await open();await page.locator('.topbar [data-page="settings"]').click();for(const el of await page.locator('[data-weight]').all())await el.fill('0');await page.locator('[data-action="save-weights"]').click();assert.match(await page.locator('#notice').innerText(),/at least one/);await page.locator('#theme-select').selectOption('dark');assert.equal(await page.locator('html').getAttribute('data-theme'),'dark');await page.screenshot({path:path.join(output,'settings-dark.png'),fullPage:true});assert.deepEqual(page.errors,[]);await context.close();
});
test('desktop, tablet and mobile have no page overflow',async()=>{
  const {page,context}=await open();for(const width of [1440,960,768,390,320]){await page.setViewportSize({width,height:1000});const sizes=await page.evaluate(()=>({viewport:innerWidth,body:document.documentElement.scrollWidth,overflow:[...document.querySelectorAll('body *')].filter(el=>el.getBoundingClientRect().right>innerWidth+1).map(el=>({tag:el.tagName,cls:el.className,right:Math.round(el.getBoundingClientRect().right),width:Math.round(el.getBoundingClientRect().width)})).slice(0,18)}));if([1440,390].includes(width))await page.screenshot({path:path.join(output,'practice-'+width+'.png'),fullPage:true});assert.ok(sizes.body<=sizes.viewport+1,'Overflow at '+width+': '+JSON.stringify(sizes));}
  assert.deepEqual(page.errors,[]);await context.close();
});
test('a voice take starts within the click gesture, awaits final words, and calls coach once',async()=>{
  const {page,context}=await open({voice:true,coach:true,account:true});await page.locator('[data-action="prepare"]').click();await page.locator('[data-action="finish"]').click();await page.locator('#coach-panel').getByText('Your recommendation is easy to follow.').waitFor();
  const state=await page.evaluate(()=>({starts:__mock.starts,stops:__mock.stops,gesture:__mock.gesture,coachCalls:__mock.coachCalls,request:__mock.lastRequest,log:__mock.log,data:__mock.getData()}));
  assert.equal(state.starts,1);assert.equal(state.stops,1);assert.deepEqual(state.gesture,[true]);assert.equal(state.coachCalls,1);assert.equal(state.request.cache,false);assert.equal(state.request.modelTier,'default');assert.match(state.request.context.transcript,/Friday/);assert.ok(Object.keys(state.data).some(k=>k.startsWith('data/users/test-user/takes/')));assert.ok(!state.log.some(([op,p])=>op==='set'&&p.startsWith('team/')));
  await page.screenshot({path:path.join(output,'voice-review.png'),fullPage:true});assert.deepEqual(page.errors,[]);await context.close();
});
test('mic check preserves raw words and calibrates the filler measure',async()=>{
  const {page,context}=await open({voice:true,account:true});await page.locator('#mic-nav').click();await page.locator('[data-action="mic-start"]').click();await page.locator('[data-action="mic-stop"]').click();assert.match(await page.locator('#mic-raw').innerText(),/Um, I recommend/);await page.locator('[data-calibrate="detectable"]').click();await page.locator('[data-action="prepare"]').click();await page.locator('[data-action="finish"]').click();assert.match(await page.locator('.metrics-grid').innerText(),/Fillers/i);assert.deepEqual(page.errors,[]);await context.close();
});
test('microphone denial switches to typed once without another permission request',async()=>{
  const {page,context}=await open({voice:true,voiceError:'not_granted',account:true});await page.locator('[data-action="prepare"]').click();await page.locator('#typed-transcript').waitFor();await page.locator('#typed-transcript').fill('I recommend approval today.');await page.locator('[data-action="finish"]').click();await page.locator('.score-ring').waitFor();await page.locator('[data-action="retry"]').click();await page.locator('[data-action="prepare"]').click();assert.equal(await page.evaluate(()=>__mock.starts),1);assert.equal(await page.locator('#typed-transcript').count(),1);assert.deepEqual(page.errors,[]);await context.close();
});
test('coach Stop aborts the request and keeps deterministic results',async()=>{
  const {page,context}=await open({coach:true,slow:true});await typedTake(page);await page.locator('[data-action="stop-coach"]').click();assert.equal(await page.evaluate(()=>__mock.aborts),1);assert.match(await page.locator('#coach-status').innerText(),/Coaching stopped/);assert.equal(await page.locator('.score-ring').count(),1);assert.deepEqual(page.errors,[]);await context.close();
});
test('coach rate limit is explicit and never auto retries',async()=>{
  const {page,context}=await open({coach:true,coachError:'rate_limited'});await typedTake(page);await page.getByText('The coach is rate limited.',{exact:false}).waitFor();assert.equal(await page.evaluate(()=>__mock.coachCalls),1);assert.deepEqual(page.errors,[]);await context.close();
});
test('coach not_granted hides panel and is not requested on the next take',async()=>{
  const {page,context}=await open({coach:true,coachError:'not_granted'});await typedTake(page);await page.waitForFunction(()=>!document.querySelector('#coach-panel'));await page.locator('[data-action="retry"]').click();await typedTake(page);assert.equal(await page.evaluate(()=>__mock.coachCalls),1);assert.deepEqual(page.errors,[]);await context.close();
});
test('malformed coach JSON degrades to local feedback',async()=>{
  const {page,context}=await open({coach:true,malformed:true});await typedTake(page);await page.getByText('The coach did not return usable feedback.',{exact:false}).waitFor();assert.equal(await page.locator('.score-ring').count(),1);assert.deepEqual(page.errors,[]);await context.close();
});
test('team sharing is off by default, writes only an aggregate, and opt out removes it',async()=>{
  const {page,context}=await open({account:true});await typedTake(page);await page.locator('.topbar [data-page="settings"]').click();assert.equal(await page.locator('#team-optin').isChecked(),false);await page.locator('#team-optin').check();await page.getByText('Your practice rollup is now shared.',{exact:false}).waitFor();
  const rollup=await page.evaluate(()=>__mock.getData()['team/test-user']);assert.deepEqual(Object.keys(rollup).sort(),['bestScore','id','lastPractised','streak','takes'].sort());assert.equal(rollup.takes,1);assert.equal(rollup.transcript,undefined);await page.locator('#team-optin').uncheck();await page.getByText('Your team rollup has been removed.',{exact:false}).waitFor();assert.equal(await page.evaluate(()=>__mock.getData()['team/test-user']),undefined);
  const log=await page.evaluate(()=>__mock.log);assert.ok(log.filter(([,p])=>p.startsWith('data/users/')).every(([,p])=>p.startsWith('data/users/test-user/')));assert.deepEqual(page.errors,[]);await context.close();
});
test('CSV export produces a real browser download',async()=>{
  const {page,context}=await open();await typedTake(page);await page.locator('[data-page="progress"]').click();const downloadPromise=page.waitForEvent('download');await page.locator('[data-action="export"]').click();const download=await downloadPromise;assert.match(download.suggestedFilename(),/^speaking-studio-.*\.csv$/);await download.saveAs(path.join(output,'export.csv'));assert.match(fs.readFileSync(path.join(output,'export.csv'),'utf8'),/Words per minute/);assert.deepEqual(page.errors,[]);await context.close();
});
test('timer finishes a voice pressure take and includes the final settled phrase',async()=>{
  const {page,context}=await open({voice:true,account:true});await page.clock.install();await page.locator('[data-mode="pressure"]').click();await page.locator('[data-action="prepare"]').click();await page.clock.runFor(15100);await page.locator('.score-ring').waitFor();await page.locator('summary').filter({hasText:'Read your full transcript'}).click();assert.match(await page.locator('.review-transcript').innerText(),/approval by Friday/);assert.equal(await page.evaluate(()=>__mock.stops),1);assert.deepEqual(page.errors,[]);await context.close();
});
test('prep countdown never starts the microphone without a second click',async()=>{
  const {page,context}=await open({voice:true});await page.clock.install();await page.locator('[data-action="prepare"]').click();await page.clock.runFor(15200);await page.locator('[data-action="start"]').waitFor();assert.equal(await page.evaluate(()=>__mock.starts),0);await page.locator('[data-action="start"]').click();assert.deepEqual(await page.evaluate(()=>__mock.gesture),[true]);await page.locator('[data-action="cancel-take"]').click();assert.deepEqual(page.errors,[]);await context.close();
});

// Exercise the actual browser-runtime.js adapter. Only the browser/vendor boundaries are fixtures.
async function openNative(config={}){
  const context=await browser.newContext({viewport:{width:1440,height:1050}}),page=await context.newPage();page.errors=[];page.on('pageerror',e=>page.errors.push(e.message));
  await page.addInitScript(config=>{
    window.__native={starts:0,stops:0,gesture:[],instances:[]};
    window.__timers=new Set();const originalSetInterval=window.setInterval.bind(window),originalClearInterval=window.clearInterval.bind(window);window.setInterval=(...args)=>{const handle=originalSetInterval(...args);__timers.add(handle);return handle;};window.clearInterval=handle=>{__timers.delete(handle);return originalClearInterval(handle);};
    if(config.voice){
      class Recognition{
        constructor(){this.results=[];window.__native.instances.push(this);}
        start(){__native.starts++;__native.gesture.push(navigator.userActivation.isActive);if(!config.delayedStart)queueMicrotask(()=>this.onstart?.());}
        stop(){__native.stops++;queueMicrotask(()=>{if(!config.noLastWords){this.results.push(Object.assign([{transcript:'We need approval by Friday.'}],{isFinal:true}));this.onresult?.({resultIndex:this.results.length-1,results:this.results});}this.onend?.();});}
        abort(){queueMicrotask(()=>this.onend?.());}
      }
      window.SpeechRecognition=Recognition;window.webkitSpeechRecognition=undefined;
    }else{window.SpeechRecognition=undefined;window.webkitSpeechRecognition=undefined;}
    window.__ai={calls:0,signIns:0,signInGesture:[],aborts:0,loads:0};
  },config);
  let sdkAttempts=0;await page.route('https://js.puter.com/v2/',async route=>{
    if(config.failSDKOnce&&++sdkAttempts===1){await route.abort('internetdisconnected');return;}
    const fixture=function(config){
      __ai.loads++;let signedIn=!!config.signedIn;
      const reply={verdict:'Your recommendation is clear and specific.',strongest_line:'I recommend approval today.',fixes:['Give one concrete benefit.'],rewritten_opening:'Approve the revised design today to protect the programme.',beat_map:[],followups:['Who approves the design?','What changes if approval is delayed?','What is the cost impact?'],next_drill:'Repeat the answer in thirty seconds.',scores:{clarity:86,structure:80,concision:84,confidence:80}};
      Object.defineProperty(reply,'strongest_line',{get(){return config.forgedQuote?'This sentence was never spoken by the user.':JSON.parse(__ai.lastRequest.messages[1].content).metrics.opening.first;},enumerable:true});
      window.puter={auth:{isSignedIn:()=>signedIn,signIn(){__ai.signIns++;__ai.signInGesture.push(navigator.userActivation.isActive);if(config.popupBlocked)return Promise.reject({error:'popup_blocked'});if(config.cancelSignIn)return Promise.reject({error:'auth_window_closed'});signedIn=true;return Promise.resolve({});},async signOut(){signedIn=false;}},ai:{async chat(messages,options){__ai.calls++;__ai.lastRequest={messages,model:options.model,stream:options.stream,max_tokens:options.max_tokens,outputFormat:options.outputFormat,fallback:options.fallback};if(config.aiError)throw {code:config.aiError};if(config.slowAI)return new Promise((ok,no)=>{if(!config.ignoreAbort)options.signal.addEventListener('abort',()=>{__ai.aborts++;no(new DOMException('Stopped','AbortError'));});});return (async function*(){const text=JSON.stringify(reply);for(let i=0;i<text.length;i+=40){if(options.signal.aborted)throw new DOMException('Stopped','AbortError');yield {type:'text',text:text.slice(i,i+40)};await new Promise(resolve=>setTimeout(resolve,2));}})();}}};
    };
    await route.fulfill({contentType:'text/javascript',body:'('+fixture.toString()+')('+JSON.stringify(config)+');'});
  });
  await page.goto(url);await page.locator('[data-action="prepare"]').waitFor();return {page,context};
}
async function connectNativeCoach(page){
  await page.locator('.topbar [data-page="settings"]').click();await page.locator('[data-action="ai-load"]').click();await page.locator('[data-action="ai-sign-in"]').waitFor();await page.locator('[data-action="ai-sign-in"]').click();await page.getByText('AI coach connected',{exact:true}).waitFor();
  await page.locator('[data-page="practice"]').click();
}
test('native browser speech starts on click, settles final words, and offers manual AI coaching',async()=>{
  const {page,context}=await openNative({voice:true});assert.equal(await page.locator('#capability-label').innerText(),'Microphone ready');await zeroPrep(page);await page.locator('[data-action="prepare"]').click();
  await page.evaluate(()=>{const rec=__native.instances[0];rec.results=[Object.assign([{transcript:'I recommend approval today.'}],{isFinal:true})];rec.onresult({resultIndex:0,results:rec.results});});await page.locator('[data-action="finish"]').click();await page.locator('.score-ring').waitFor();await page.locator('summary').filter({hasText:'Read your full transcript'}).click();assert.match(await page.locator('.review-transcript').innerText(),/approval by Friday/);assert.deepEqual(await page.evaluate(()=>__native.gesture),[true]);assert.equal(await page.evaluate(()=>__native.stops),1);assert.equal(await page.evaluate(()=>__ai.calls),0);assert.equal(await page.locator('[data-action="ai-load"]').count(),1);assert.deepEqual(page.errors,[]);await context.close();
});
test('browser recognition network failure preserves captured text in typed fallback',async()=>{
  const {page,context}=await openNative({voice:true});await zeroPrep(page);await page.locator('[data-action="prepare"]').click();await page.evaluate(()=>{const rec=__native.instances[0];rec.onresult({resultIndex:0,results:[Object.assign([{transcript:'Keep these words.'}],{isFinal:true})]});rec.onerror({error:'network'});});assert.equal(await page.locator('#typed-transcript').inputValue(),'Keep these words.');assert.match(await page.locator('#notice').innerText(),/could not connect/);await page.locator('[data-action="finish"]').click();await page.locator('.score-ring').waitFor();assert.deepEqual(page.errors,[]);await context.close();
});
test('Puter sign-in is on a click gesture and transcripts are sent only on Get AI feedback',async()=>{
  const {page,context}=await openNative();await connectNativeCoach(page);await typedTake(page);assert.equal(await page.evaluate(()=>__ai.calls),0);assert.deepEqual(await page.evaluate(()=>__ai.signInGesture),[true]);await page.locator('[data-action="get-coaching"]').click();await page.getByText('Your recommendation is clear and specific.',{exact:true}).waitFor();assert.equal(await page.evaluate(()=>__ai.calls),1);const request=await page.evaluate(()=>__ai.lastRequest);assert.equal(request.model,'gpt-4.1-mini');assert.equal(request.fallback,false);assert.equal(request.outputFormat.strict,true);assert.match(request.messages[1].content,/I recommend the revised design/);assert.equal(request.outputFormat.schema.properties.scores.additionalProperties,false);await page.screenshot({path:path.join(output,'puter-coach-review.png'),fullPage:true});assert.deepEqual(page.errors,[]);await context.close();
});
test('cancelled Puter sign-in makes no model call and permits another sign-in click',async()=>{
  const {page,context}=await openNative({cancelSignIn:true});await typedTake(page);await page.locator('[data-action="ai-load"]').click();await page.locator('[data-action="ai-sign-in"]').click();await page.getByText('Sign-in was cancelled.',{exact:false}).first().waitFor();assert.equal(await page.evaluate(()=>__ai.calls),0);assert.equal(await page.locator('[data-action="ai-sign-in"]').count(),1);assert.deepEqual(page.errors,[]);await context.close();
});
test('Puter quota failure retains local metrics and does not auto retry',async()=>{
  const {page,context}=await openNative({aiError:'insufficient_funds'});await connectNativeCoach(page);await typedTake(page);await page.locator('[data-action="get-coaching"]').click();await page.getByText('Your Puter AI allowance is exhausted.',{exact:false}).waitFor();assert.equal(await page.evaluate(()=>__ai.calls),1);assert.equal(await page.locator('.score-ring').count(),1);assert.deepEqual(page.errors,[]);await context.close();
});
test('Puter Stop cancels the underlying streamed request',async()=>{
  const {page,context}=await openNative({slowAI:true});await connectNativeCoach(page);await typedTake(page);await page.locator('[data-action="get-coaching"]').click();await page.locator('[data-action="stop-coach"]').click();assert.equal(await page.evaluate(()=>__ai.aborts),1);assert.match(await page.locator('#coach-status').innerText(),/Coaching stopped/);assert.deepEqual(page.errors,[]);await context.close();
});
test('speaking time waits for browser permission and listening to begin',async()=>{
  const {page,context}=await openNative({voice:true,delayedStart:true});await page.clock.install();await zeroPrep(page);await page.locator('[data-action="prepare"]').click();await page.clock.runFor(5000);assert.equal(await page.locator('#clock').innerText(),'1:00');await page.evaluate(()=>__native.instances[0].onstart());await page.clock.runFor(1000);assert.equal(await page.locator('#clock').innerText(),'1:00');await page.locator('[data-action="cancel-take"]').click();assert.deepEqual(page.errors,[]);await context.close();
});
test('Puter setup, review and settings fit mobile widths',async()=>{
  const {page,context}=await openNative();await page.setViewportSize({width:320,height:900});await typedTake(page);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));await page.locator('.topbar [data-page="settings"]').click();assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));await page.screenshot({path:path.join(output,'puter-settings-mobile.png'),fullPage:true});assert.deepEqual(page.errors,[]);await context.close();
});
test('pressure: logo returns from progress to the practice room',async()=>{
  const {page,context}=await openNative();try{await page.locator('[data-page="progress"]').click();await page.locator('.brand').click();assert.equal(await page.locator('[data-action="prepare"]').count(),1);assert.deepEqual(page.errors,[]);}finally{await context.close();}
});
test('pressure: discarding before microphone permission keeps the next take usable',async()=>{
  const {page,context}=await openNative({voice:true,delayedStart:true});try{await zeroPrep(page);await page.locator('[data-action="prepare"]').click();await page.locator('[data-action="cancel-take"]').click();assert.equal(await page.locator('#capability-label').innerText(),'Microphone ready');await page.locator('[data-action="prepare"]').click();assert.equal(await page.evaluate(()=>__native.starts),2);assert.deepEqual(page.errors,[]);}finally{await context.close();}
});
test('pressure: cancelling a pending mic check does not disable the microphone',async()=>{
  const {page,context}=await openNative({voice:true,delayedStart:true});try{await page.locator('#mic-nav').click();await page.locator('[data-action="mic-start"]').click();await page.locator('[data-action="mic-stop"]').click();assert.equal(await page.locator('[data-action="mic-start"]').isEnabled(),true);assert.deepEqual(page.errors,[]);}finally{await context.close();}
});
test('pressure: long custom prompt fields wrap instead of being clipped on mobile',async()=>{
  const {page,context}=await open();try{await page.setViewportSize({width:320,height:900});await page.locator('[data-action="custom"]').click();const fields={title:'A'.repeat(100),role:'R'.repeat(100),audience:'U'.repeat(120),ask:'C'.repeat(1600),stakes:'S'.repeat(250),constraint:'D'.repeat(160)};for(const [name,value]of Object.entries(fields))await page.locator('#custom-form [name="'+name+'"]').fill(value);await page.locator('#custom-form [type="submit"]').click();const overflowing=await page.locator('.brief-body').evaluate(el=>[...el.querySelectorAll('h2,p,dd,.brief-ask,.constraint')].filter(x=>x.scrollWidth>x.clientWidth+2).map(x=>x.className||x.tagName));assert.deepEqual(overflowing,[]);assert.deepEqual(page.errors,[]);}finally{await context.close();}
});
test('pressure: connecting the coach does not erase unsaved score weights',async()=>{
  const {page,context}=await openNative();try{await page.locator('.topbar [data-page="settings"]').click();await page.locator('[data-weight="pace"]').fill('7');await page.locator('[data-action="ai-load"]').click();await page.locator('[data-action="ai-sign-in"]').waitFor();assert.equal(await page.locator('[data-weight="pace"]').inputValue(),'7');assert.deepEqual(page.errors,[]);}finally{await context.close();}
});
test('pressure: blank text and invalid durations stay editable without creating a take',async()=>{
  const {page,context}=await openNative();try{await zeroPrep(page);await page.locator('[data-action="prepare"]').click();await page.locator('#typed-transcript').fill('   ');await page.locator('[data-action="finish"]').click();assert.equal(await page.locator('.score-ring').count(),0);await page.locator('#typed-transcript').fill('I recommend approval.');for(const duration of ['0','-1','3601']){await page.locator('#manual-duration').fill(duration);await page.locator('[data-action="finish"]').click();assert.equal(await page.locator('.score-ring').count(),0);}await page.locator('#manual-duration').fill('15');await page.locator('[data-action="finish"]').click();await page.locator('.score-ring').waitFor();assert.equal(await page.evaluate(()=>__ai.calls),0);assert.deepEqual(page.errors,[]);}finally{await context.close();}
});
test('pressure: maximum-length articulation transcript completes without freezing',async()=>{
  const {page,context}=await openNative();try{await typedTake(page,'articulation','stakeholder '.repeat(1000),300);assert.match(await page.locator('.score-header').innerText(),/1000 words/);await page.setViewportSize({width:320,height:900});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));assert.deepEqual(page.errors,[]);}finally{await context.close();}
});
test('pressure: rapid Finish clicks create one take and stop the microphone once',async()=>{
  const {page,context}=await openNative({voice:true});try{await zeroPrep(page);await page.locator('[data-action="prepare"]').click();await page.locator('[data-action="finish"]').evaluate(el=>{el.dispatchEvent(new MouseEvent('click',{bubbles:true}));el.dispatchEvent(new MouseEvent('click',{bubbles:true}));});await page.locator('.score-ring').waitFor();assert.equal(await page.evaluate(()=>__native.stops),1);await page.locator('[data-page="progress"]').click();assert.equal(await page.locator('tbody tr').count(),1);assert.deepEqual(page.errors,[]);}finally{await context.close();}
});
test('pressure: twenty successive takes leave no practice timers running',async()=>{
  const {page,context}=await openNative();try{for(let i=0;i<20;i++)await typedTake(page,['scenario','articulation','framework','pressure'][i%4]);await page.locator('[data-page="progress"]').click();assert.equal(await page.locator('tbody tr').count(),20);assert.equal(await page.evaluate(()=>__timers.size),0);assert.equal(await page.evaluate(()=>__ai.calls),0);assert.deepEqual(page.errors,[]);}finally{await context.close();}
});
test('pressure: blocked SDK download can be retried without reloading or losing results',async()=>{
  const {page,context}=await openNative({failSDKOnce:true});try{await typedTake(page);await page.locator('[data-action="ai-load"]').click();await page.getByText('Puter could not load.',{exact:false}).first().waitFor();await page.locator('[data-action="ai-load"]').click();await page.locator('[data-action="ai-sign-in"]').waitFor();assert.equal(await page.locator('.score-ring').count(),1);assert.equal(await page.evaluate(()=>__ai.calls),0);assert.deepEqual(page.errors,[]);}finally{await context.close();}
});
test('pressure: blocked sign-in popup leaves a usable retry button',async()=>{
  const {page,context}=await openNative({popupBlocked:true});try{await typedTake(page);await page.locator('[data-action="ai-load"]').click();await page.locator('[data-action="ai-sign-in"]').click();await page.getByText('Allow the Puter sign-in popup,',{exact:false}).first().waitFor();assert.equal(await page.locator('[data-action="ai-sign-in"]').isEnabled(),true);assert.equal(await page.evaluate(()=>__ai.calls),0);assert.deepEqual(page.errors,[]);}finally{await context.close();}
});
test('pressure: a nonresponsive AI SDK is bounded by the ninety-second deadline',async()=>{
  const {page,context}=await openNative({slowAI:true,ignoreAbort:true});try{await connectNativeCoach(page);await page.clock.install();await typedTake(page);await page.locator('[data-action="get-coaching"]').click();await page.clock.runFor(90100);await page.getByText('Coaching took too long.',{exact:false}).waitFor();assert.equal(await page.locator('[data-action="stop-coach"]').count(),0);assert.equal(await page.locator('.score-ring').count(),1);assert.deepEqual(page.errors,[]);}finally{await context.close();}
});
test('pressure: an old aborted request cannot overwrite a newer take status',async()=>{
  const {page,context}=await openNative({slowAI:true,ignoreAbort:true});try{await connectNativeCoach(page);await typedTake(page);await page.locator('[data-action="get-coaching"]').click();await page.locator('[data-page="progress"]').click();await page.locator('[data-page="practice"]').click();await page.locator('[data-action="retry"]').click();await typedTake(page);await page.locator('[data-action="get-coaching"]').click();assert.match(await page.locator('#coach-status').innerText(),/Reading your answer/);assert.equal(await page.evaluate(()=>__ai.calls),2);await page.locator('[data-action="stop-coach"]').click();assert.deepEqual(page.errors,[]);}finally{await context.close();}
});
test('pressure: Finish before microphone permission does not save an empty scored take',async()=>{
  const {page,context}=await openNative({voice:true,delayedStart:true});try{await zeroPrep(page);await page.locator('[data-action="prepare"]').click();await page.locator('[data-action="finish"]').click();assert.equal(await page.locator('.score-ring').count(),0);assert.match(await page.locator('#notice').innerText(),/not started listening/);await page.locator('[data-action="cancel-take"]').click();assert.equal(await page.locator('#capability-label').innerText(),'Microphone ready');assert.deepEqual(page.errors,[]);}finally{await context.close();}
});
test('pressure: keyboard mode navigation keeps the selected tab and focus aligned',async()=>{
  const {page,context}=await openNative();try{await page.locator('[data-mode="scenario"]').focus();for(let i=0;i<12;i++){await page.keyboard.press('ArrowRight');assert.equal(await page.locator('[role="tab"][aria-selected="true"]').getAttribute('data-mode'),['articulation','framework','pressure','scenario'][i%4]);}await page.keyboard.press('End');assert.equal(await page.locator('[role="tab"][aria-selected="true"]').getAttribute('data-mode'),'pressure');assert.deepEqual(page.errors,[]);}finally{await context.close();}
});
test('pressure: AI cannot attribute an invented quote to the speaker',async()=>{
  const {page,context}=await openNative({forgedQuote:true});try{await connectNativeCoach(page);await typedTake(page);await page.locator('[data-action="get-coaching"]').click();await page.waitForFunction(()=>!document.querySelector('[data-action="stop-coach"]'));assert.ok(!(await page.locator('#coach-panel').innerText()).includes('This sentence was never spoken by the user.'));assert.match(await page.locator('#coach-status').innerText(),/usable feedback/);assert.equal(await page.locator('.score-ring').count(),1);assert.deepEqual(page.errors,[]);}finally{await context.close();}
});
