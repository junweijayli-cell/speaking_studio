(function(root){
  'use strict';
  const SDK_URL='https://js.puter.com/v2/';
  const MODEL='gpt-4.1-mini';
  const error=(code,message)=>Object.assign(new Error(message),{code});
  function abortable(value,signal){
    return new Promise((resolve,reject)=>{
      const stop=()=>reject(new DOMException('Coaching stopped.','AbortError'));
      if(signal.aborted)stop();else signal.addEventListener('abort',stop,{once:true});
      Promise.resolve(value).then(result=>{signal.removeEventListener('abort',stop);resolve(result);},err=>{signal.removeEventListener('abort',stop);reject(err);});
    });
  }
  function strictSchema(schema){
    const result=JSON.parse(JSON.stringify(schema));
    function visit(s){if(!s||typeof s!=='object')return;if(s.type==='object')s.additionalProperties=false;if(s.properties)Object.values(s.properties).forEach(visit);if(s.items)visit(s.items);}
    visit(result);return result;
  }
  function normaliseError(err){
    if(err?.name==='AbortError'||err?.code==='AbortError')return err;
    const code=String(err?.code||err?.error?.code||err?.error||err?.status||'').toLowerCase();
    if(/429|rate.?limit/.test(code))return error('rate_limited','Puter is rate limited. Wait before requesting another take.');
    if(/insufficient|allowance|quota|balance|usage.?limit|402/.test(code))return error('quota_exceeded','Your Puter AI allowance is exhausted. Check your Puter account.');
    if(/auth_window_closed|cancel/.test(code))return error('auth_cancelled','Sign-in was cancelled. Your transcript has not been sent for coaching.');
    if(/popup_blocked/.test(code))return error('popup_blocked','Allow the Puter sign-in popup, then click Sign in again.');
    if(/401|unauth|auth|token/.test(code))return error('sign_in_required','Sign in to Puter before requesting AI feedback.');
    return error('unavailable','Puter coaching is unavailable right now. Your local feedback is ready.');
  }
  function parseReply(text){
    const clean=String(text).trim().replace(/^```(?:json)?\s*/i,'').replace(/\s*```$/,'');
    if(clean.length>40000)throw error('invalid_response','The AI response was too long.');
    try{return JSON.parse(clean);}catch{throw error('invalid_response','The coach returned incomplete or invalid JSON. No automatic retry was made.');}
  }
  function createDictation(host){
    const Recognition=host.SpeechRecognition||host.webkitSpeechRecognition;
    if(!Recognition||host.isSecureContext===false)return null;
    let session=null,language='en-SG';
    const mapCode=code=>code==='not-allowed'?'not_granted':code==='service-not-allowed'?'speech_service':code==='audio-capture'?'audio_capture':code==='network'?'speech_network':code==='language-not-supported'?'speech_language':'unavailable';
    function finish(s,err){
      if(s.done)return;s.done=true;clearTimeout(s.restart);clearTimeout(s.startTimeout);clearTimeout(s.stopTimeout);
      if(session===s)session=null;
      s.callbacks.onState?.('stopped');
      if(!s.started)s.reject(err||(s.stopping?new DOMException('Microphone start cancelled.','AbortError'):error('unavailable','The microphone did not start.')));
      if(err&&s.started&&!s.stopping)s.callbacks.onError?.(err);
      if(s.stopResolve){if(err)s.stopReject(err);else s.stopResolve();}
    }
    function begin(s){
      if(s.done||s.stopping)return;
      const recognition=new Recognition();s.recognition=recognition;s.finalised=new Set();
      recognition.lang=language;recognition.continuous=true;recognition.interimResults=true;recognition.maxAlternatives=1;
      recognition.onstart=()=>{if(s.done||s.recognition!==recognition)return;s.running=true;if(!s.started){s.started=true;clearTimeout(s.startTimeout);s.resolve();}s.callbacks.onState?.('listening');};
      recognition.onresult=event=>{
        if(s.done||s.recognition!==recognition)return;
        let provisional='';
        for(let i=0;i<event.results.length;i++){
          const result=event.results[i],text=String(result[0]?.transcript||'');
          if(result.isFinal){if(!s.finalised.has(i)){s.finalised.add(i);if(text.trim())s.callbacks.onFinal?.(text);}}
          else provisional+=(provisional?' ':'')+text;
        }
        s.callbacks.onPartial?.(provisional);
      };
      recognition.onerror=event=>{
        if(s.done||s.recognition!==recognition)return;
        if(event.error==='no-speech')return;
        if(event.error==='aborted'&&s.stopping){finish(s);return;}
        const err=error(mapCode(event.error),'Speech recognition failed: '+event.error);
        finish(s,err);try{recognition.abort();}catch{}
      };
      recognition.onend=()=>{
        if(s.done||s.recognition!==recognition)return;s.running=false;
        if(s.stopping){finish(s);return;}
        if(!s.started){finish(s,error('unavailable','The recognition service stopped before listening.'));return;}
        // Browser services may end a continuous session after a pause. Resume the same take.
        s.callbacks.onState?.('starting');s.restart=setTimeout(()=>{try{begin(s);}catch(err){finish(s,error('unavailable',err.message));}},300);
      };
      recognition.start();
    }
    return {
      setLanguage(value){if(!['en-SG','en-GB','en-US','en-AU'].includes(value))throw error('invalid_language','Unsupported recognition language.');language=value;},
      get language(){return language;},
      start(callbacks){
        if(session)return Promise.reject(error('busy','The microphone is already in use.'));
        let resolve,reject;const promise=new Promise((ok,no)=>{resolve=ok;reject=no;});
        const s={callbacks,resolve,reject,started:false,running:false,stopping:false,done:false};session=s;
        s.startTimeout=setTimeout(()=>{finish(s,error('speech_timeout','The microphone did not start.'));try{s.recognition?.abort();}catch{}},20000);
        callbacks.onState?.('starting');
        // This initial call remains on the user's click stack, before returning the promise.
        try{begin(s);}catch(err){finish(s,error(err.name==='NotAllowedError'?'not_granted':'unavailable',err.message));}
        return promise;
      },
      stop(){
        const s=session;if(!s)return Promise.resolve();if(s.stopPromise)return s.stopPromise;
        s.stopping=true;clearTimeout(s.restart);s.callbacks.onState?.('stopping');
        s.stopPromise=new Promise((resolve,reject)=>{s.stopResolve=resolve;s.stopReject=reject;});
        if(!s.running){try{s.recognition?.abort();}catch{}finish(s);return s.stopPromise;}
        s.stopTimeout=setTimeout(()=>{finish(s,error('stop_timeout','The recogniser did not confirm a clean stop.'));try{s.recognition.abort();}catch{}},2500);
        try{s.recognition.stop();}catch(err){finish(s,error('stop_failed',err.message));}
        return s.stopPromise;
      }
    };
  }
  function createTTS(host){
    if(!host.speechSynthesis||!host.SpeechSynthesisUtterance)return null;
    let settle=null;
    const stop=()=>{host.speechSynthesis.cancel();if(settle){settle();settle=null;}};
    return {stop:async()=>stop(),speak({text}){stop();return new Promise((resolve,reject)=>{const utterance=new host.SpeechSynthesisUtterance(text);utterance.lang='en-SG';utterance.rate=.95;settle=resolve;utterance.onend=()=>{settle=null;resolve();};utterance.onerror=e=>{settle=null;if(e.error==='canceled'||e.error==='interrupted')resolve();else reject(error('tts_failed','Prompt audio could not play.'));};host.speechSynthesis.speak(utterance);});}};
  }
  function createCoach(host){
    let sdkPromise=null;
    const coach={status:'not_loaded',message:'',model:MODEL,manual:true};
    const emit=()=>host.dispatchEvent?.(new host.Event('studio-coach-state'));
    coach.load=function(){
      if(host.puter?.ai?.chat){coach.status=host.puter.auth.isSignedIn()?'signed_in':'signed_out';emit();return Promise.resolve();}
      if(sdkPromise)return sdkPromise;
      coach.status='loading';coach.message='Loading the Puter sign-in service…';emit();
      sdkPromise=new Promise((resolve,reject)=>{
        const script=host.document.createElement('script');script.src=SDK_URL;script.async=true;script.referrerPolicy='no-referrer';
        const timer=setTimeout(()=>fail(),20000);
        const fail=()=>{clearTimeout(timer);script.remove();sdkPromise=null;coach.status='error';coach.message='Puter could not load. Check your connection or content blocker, then try again.';emit();reject(error('sdk_unavailable',coach.message));};
        script.onerror=fail;script.onload=()=>{clearTimeout(timer);if(!host.puter?.ai?.chat){fail();return;}coach.status=host.puter.auth.isSignedIn()?'signed_in':'signed_out';coach.message='';emit();resolve();};
        host.document.head.appendChild(script);
      });return sdkPromise;
    };
    coach.connect=function(){
      if(!host.puter?.auth?.signIn)return Promise.reject(error('sdk_unavailable','Load the AI coach first.'));
      // signIn opens a popup, so call synchronously from the Sign in button, with no preceding await.
      let promise;try{promise=host.puter.auth.signIn();}catch(err){return Promise.reject(normaliseError(err));}
      coach.status='signing_in';coach.message='Complete sign-in in the Puter window.';emit();
      return Promise.resolve(promise).then(()=>{if(!host.puter.auth.isSignedIn())throw error('sign_in_required','Sign-in did not complete.');coach.status='signed_in';coach.message='';emit();}).catch(err=>{const mapped=normaliseError(err);coach.status='signed_out';coach.message=mapped.message;emit();throw mapped;});
    };
    coach.disconnect=async function(){
      if(host.puter?.auth?.signOut)await host.puter.auth.signOut();coach.status='signed_out';coach.message='Disconnected. No more transcripts will be sent.';emit();
    };
    coach.json=async function({system,prompt,schema,signal,onText}){
      if(!host.puter?.auth?.isSignedIn())throw error('sign_in_required','Sign in to Puter to request AI feedback.');
      if(signal?.aborted)throw new DOMException('Coaching stopped.','AbortError');
      const controller=new AbortController();let timedOut=false,streamFinished=false,iterator=null;
      const abort=()=>controller.abort();signal?.addEventListener('abort',abort,{once:true});
      const timeout=setTimeout(()=>{timedOut=true;controller.abort();},90000);
      try{
        const stream=await abortable(host.puter.ai.chat([{role:'system',content:system},{role:'user',content:prompt}],{model:MODEL,stream:true,signal:controller.signal,max_tokens:2200,temperature:.3,fallback:false,outputFormat:{type:'json_schema',name:'speaking_coach',strict:true,schema:strictSchema(schema)}}),controller.signal);
        let text='';
        if(!stream?.[Symbol.asyncIterator])throw error('invalid_response','Puter did not return a response stream.');
        iterator=stream[Symbol.asyncIterator]();
        while(true){
          const next=await abortable(iterator.next(),controller.signal);if(next.done){streamFinished=true;break;}const part=next.value;
          if(controller.signal.aborted)throw new DOMException('Coaching stopped.','AbortError');
          if(part?.type==='error')throw part;
          if(part?.type==='text'||(!part?.type&&typeof part?.text==='string'))text+=part.text||'';
          if(text.length>40000)throw error('invalid_response','The AI response exceeded the size limit.');
          // Stream the readable verdict only; never expose incomplete structured JSON as prose.
          const verdict=text.match(/"verdict"\s*:\s*"((?:[^"\\]|\\.)*)"/);
          if(verdict)try{onText?.(JSON.parse('"'+verdict[1]+'"'));}catch{}
        }
        if(controller.signal.aborted)throw new DOMException('Coaching stopped.','AbortError');
        return parseReply(text);
      }catch(err){
        if(timedOut)throw error('coach_timeout','Coaching took too long. Your local feedback is ready; no automatic retry was made.');
        if(controller.signal.aborted)throw new DOMException('Coaching stopped.','AbortError');
        if(['invalid_response','sign_in_required'].includes(err?.code))throw err;
        throw normaliseError(err);
      }finally{clearTimeout(timeout);signal?.removeEventListener('abort',abort);if(!streamFinished){controller.abort();try{Promise.resolve(iterator?.return?.()).catch(()=>{});}catch{}}}
    };
    return coach;
  }
  function createRuntime(host){return {kind:'browser',dictation:createDictation(host),tts:createTTS(host),sample:createCoach(host)};}
  const api={createDictation,createTTS,createCoach,createRuntime,strictSchema,normaliseError,parseReply,MODEL,SDK_URL};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  else if(!root.SpeakingStudioRuntime)root.SpeakingStudioRuntime=createRuntime(root);
})(typeof window!=='undefined'?window:globalThis);
