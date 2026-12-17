// Dependency-free regression tests for the shipped state machine.
const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'chatgpt-auto-continue-usage-guard.user.js'),'utf8');
new Function(src);
const code=src.slice(src.indexOf('function parseWaitSeconds('),src.indexOf('function signalState('))+
src.slice(src.indexOf('  function detach('),src.indexOf('  // One-turn restoration obligation'))+
src.slice(src.indexOf('  function act('),src.indexOf('  function schedule('))+
src.slice(src.indexOf('  function freshPair('),src.indexOf('  function renderedChildren('));
const runtime=src.slice(src.indexOf('  // One-turn restoration obligation'),src.indexOf('  function begin('));
const make=new Function(code+`
let armedRoute='chat',currentRoute='chat',run,acquiring=false,requestToken=0,explicitStart=false;
let now=10000,signal='finished',pair={uid:'u2',aid:'a2',after:true,assistant:{}},status='CONTINUE',effort=null,config=null,reason='fresh-assistant-terminal-action';
let drafts=0,reasoningCalls=0,reasoningOK=true,releases=0,acquires=0,notices=[],hud='',selected={...BASELINE},selectionTargets=[],storageOK=true,composerReady=true;
const Date={now:()=>now},route=()=>currentRoute,phase=()=>signal,turns=()=>pair;
const document={documentElement:{dataset:{get chatSignalsReason(){return reason;}}}};
const EVENTS={},notify=(event)=>notices.push(event),render=msg=>hud=msg,acquire=()=>acquires++;
const marker=()=>({status,raw:status?'[['+status+']]':null,reasoning:effort,config,reason:'missing'});
const store=new Map(),sessionStorage={getItem:k=>store.get(k)||null,setItem:(k,v)=>{if(!storageOK)throw Error('storage');store.set(k,v);},removeItem:k=>{if(!storageOK)throw Error('storage');store.delete(k);}};
const el=()=>({addEventListener:()=>{}}),schedule=()=>{},host={};
selectorComposerReady=()=>composerReady;configVerified=(doc,t)=>sameConfig(selected,t);
configurationStep=(doc,t)=>{reasoningCalls++;selectionTargets.push({...t});if(reasoningOK)selected={...t};return {done:true,ok:reasoningOK,message:'configuration result'};};
const prepareDraft=()=>{drafts++;return 'prepared';},setArmedRoute=v=>armedRoute=v;
`+runtime+`
function reset(step='settling',count=0){
  armedRoute=currentRoute='chat';signal='finished';reason='fresh-assistant-terminal-action';
  pair={uid:'u2',aid:'a2',after:true,assistant:{}};status='CONTINUE';effort=null;config=null;reasoningOK=true;drafts=reasoningCalls=releases=acquires=0;notices=[];hud='';selected={...BASELINE};selectionTargets=[];storageOK=true;composerReady=true;store.clear();debtRoute=null;
  run={route:'chat',step,count,settings:{max:2,delay:3,waitMinutes:3,prepareDraft:true,continuePrompt:'continue'},
    priorUser:'u1',priorAssistant:'a1',activeUser:'u2',completion:{uid:'u2',aid:'a2'},until:now,
    deadline:now-1,sawGeneration:true,release:()=>releases++};
}
return {reset,act,stop,manualBaseline,advance:n=>now+=n,set:(x)=>{if('signal'in x)signal=x.signal;if('status'in x)status=x.status;if('effort'in x)effort=x.effort;if('config'in x)config=x.config;if('selected'in x)selected=x.selected;if('storageOK'in x)storageOK=x.storageOK;if('composerReady'in x)composerReady=x.composerReady;if('reasoningOK'in x)reasoningOK=x.reasoningOK;if('pair'in x)pair=x.pair;if('route'in x)currentRoute=x.route;if('reason'in x)reason=x.reason;},
state:()=>({armedRoute,run,drafts,reasoningCalls,releases,acquires,notices,hud,selected,selectionTargets,debtRoute})};
`);
const h=make();let passed=0;
function check(name,fn){fn();passed++;console.log('PASS '+name);}
const next={uid:'u3',aid:'a3',after:true,assistant:{}};
for(const marker of ['QA_REQUIRED','INPUT_REQUIRED','ALL_DONE','BLOCKED','CONTEXT_LIMIT']){
  check(marker+' pauses once and resumes on fresh manual turn',()=>{
    h.reset();h.set({status:marker});h.act();
    assert.equal(h.state().armedRoute,'chat');assert.equal(h.state().run.step,'paused');
    assert.equal(h.state().drafts,0);assert.equal(h.state().releases,0);
    h.act();assert.equal(h.state().notices.filter(n=>n===marker).length,1);
    h.set({signal:'generating'});h.act();assert.equal(h.state().run.step,'paused');
    h.set({pair:next});h.act();assert.equal(h.state().run.step,'active');
    h.set({signal:'finished',status:'CONTINUE'});h.act();h.advance(1000);h.act();
    h.advance(3000);h.act();assert.equal(h.state().run.step,'ready');assert.equal(h.state().drafts,1);
  });
}
for(const signal of ['interrupted','failed','limit','unknown','mismatch','unavailable']){
  check(signal+' preserves arm and prevents drafts until reliable recovery',()=>{
    h.reset();h.set({signal});h.act();h.advance(5000);h.act();
    assert.equal(h.state().armedRoute,'chat');assert.equal(h.state().drafts,0);assert.equal(h.state().releases,0);
    h.set({signal:'finished'});h.act();h.advance(3000);h.act();assert.equal(h.state().drafts,1);
  });
}
check('late marker recovers without rearming or notification spam',()=>{
  h.reset();h.set({status:null});h.act();h.advance(3000);h.act();
  assert.equal(h.state().notices.filter(n=>n==='invalid').length,1);assert.equal(h.state().drafts,0);
  h.set({status:'CONTINUE'});h.advance(2000);h.act();h.advance(3000);h.act();assert.equal(h.state().drafts,1);
});
check('early manual turn abandons old countdown',()=>{
  h.reset();h.act();h.set({pair:next,signal:'generating'});h.act();
  assert.equal(h.state().run.step,'active');assert.equal(h.state().run.activeUser,'u3');assert.equal(h.state().drafts,0);
});
check('changed marker during countdown cannot prepare draft',()=>{
  h.reset();h.act();h.set({status:'QA_REQUIRED'});h.advance(3000);h.act();
  assert.equal(h.state().run.step,'paused');assert.equal(h.state().drafts,0);
});
check('manual cancellation pauses without disarming',()=>{
  h.reset('active');h.set({signal:'idle',reason:'manual-cancel'});h.act();
  assert.equal(h.state().run.step,'paused');assert.equal(h.state().armedRoute,'chat');
});
check('budget exhausted pauses and manual turn resets budget',()=>{
  h.reset('settling',2);h.act();assert.equal(h.state().run.step,'paused');
  h.set({pair:next,signal:'generating'});h.act();assert.equal(h.state().run.count,0);
});
check('route change releases lock but preserves intent and reacquires on return',()=>{
  h.reset();h.set({route:'other'});h.act();assert.equal(h.state().run,null);
  assert.equal(h.state().armedRoute,'chat');assert.equal(h.state().releases,1);
  h.set({route:'chat'});h.act();assert.equal(h.state().acquires,1);
});
check('explicit stop clears intent and releases lock',()=>{
  h.reset();h.stop();assert.equal(h.state().armedRoute,null);assert.equal(h.state().run,null);assert.equal(h.state().releases,1);
});
check('expired old deadline is not a disarm trigger',()=>{
  h.reset();h.act();assert.equal(h.state().run.step,'delay');assert.equal(h.state().armedRoute,'chat');
});
check('reload and kill intent boundary is explicit in source',()=>{
  assert.equal(src.includes("armedRoute=sessionStorage.getItem(armKey)"),true);
  assert.equal(src.includes("if(event?.type!=='pagehide')setArmedRoute(null)"),true);
  assert.equal(src.includes("const active=explicitStart&&!restored"),true);
  assert.equal(src.includes("function finish("),false);
});
const base={model:'GPT-6 Luna',effort:'Medium'},terra={model:'GPT-6.1 Terra',effort:'Medium'},sol={model:'GPT-6.2 Sol',effort:'High'};
check('exact configuration selected immediately, before draft; no manual approval',()=>{
 h.reset();h.set({config:terra});h.act();assert.deepEqual(h.state().selected,terra);assert.equal(h.state().run.override.phase,'awaiting');assert.equal(h.state().debtRoute,'chat');
 assert.equal(h.state().reasoningCalls,1);assert.equal(h.state().drafts,0);h.advance(3000);h.act();
 assert.equal(h.state().run.step,'ready');assert.equal(h.state().drafts,1);assert.equal(h.state().reasoningCalls,1);
});
check('configuration change during countdown cancels stale selection and restores baseline',()=>{
 h.reset();h.set({config:sol});h.act();h.set({config:terra});h.advance(3000);h.act();assert.equal(h.state().run.step,'paused');assert.equal(h.state().drafts,0);
 h.act();assert.deepEqual(h.state().selected,base);assert.equal(h.state().debtRoute,null);
});
check('baseline verified before draft; no config or legacy high selects baseline',()=>{
 for(const effort of [null,'HIGH','KEEP','MEDIUM']){
  h.reset();h.set({effort,selected:sol});h.act();assert.deepEqual(h.state().selected,base);assert.equal(h.state().reasoningCalls,1);h.advance(3000);h.act();assert.equal(h.state().drafts,1);assert.equal(h.state().reasoningCalls,1);
 }
});
check('unverified selection does not prepare a draft',()=>{
 h.reset();h.set({config:sol,reasoningOK:false});h.act();assert.equal(h.state().run.step,'paused');assert.equal(h.state().run.policyBlocked,true);assert.equal(h.state().reasoningCalls,1);assert.equal(h.state().drafts,0);assert.equal(h.state().debtRoute,'chat');
});
check('explicit configuration with a pause status selects next manual turn without draft',()=>{
 h.reset();h.set({config:terra,status:'QA_REQUIRED'});h.act();assert.deepEqual(h.state().selected,terra);assert.equal(h.state().run.step,'paused');assert.equal(h.state().drafts,0);assert.equal(h.state().run.override.phase,'awaiting');
});
check('automatic request is consumed once, stale finished signal cannot restore early, then baseline restores',()=>{
 h.reset();h.set({config:sol});h.act();h.advance(3000);h.act();
 h.set({pair:{uid:'u3',aid:'a2',after:false,assistant:{}},signal:'finished'});h.act();assert.equal(h.state().run.override.phase,'inFlight');assert.deepEqual(h.state().selected,sol);
 h.set({pair:next,signal:'generating'});h.act();assert.deepEqual(h.state().selected,sol);
 h.set({signal:'finished',config:null,status:'ALL_DONE'});h.act();assert.deepEqual(h.state().selected,base);assert.equal(h.state().debtRoute,null);
 h.act();h.advance(1000);h.act();assert.equal(h.state().run.step,'paused');assert.deepEqual(h.state().selected,base);
});
check('successive exact requests choose new configurations after the previous turn',()=>{
 h.reset();h.set({config:terra});h.act();h.advance(3000);h.act();
 h.set({pair:next,signal:'generating'});h.act();
 h.set({signal:'finished',config:sol});h.act();h.act();h.advance(1000);h.act();
 assert.deepEqual(h.state().selected,sol);assert.equal(h.state().run.override.beforeUid,'u3');assert.equal(h.state().run.override.phase,'awaiting');
});
check('failed persistence does not select a nonbaseline model',()=>{
 h.reset();h.set({config:terra,storageOK:false});h.act();assert.equal(h.state().run.policyBlocked,true);assert.equal(h.state().reasoningCalls,0);assert.equal(h.state().drafts,0);
});
check('manual baseline cancels a selected request and prevents old footer from reapplying it',()=>{
 h.reset();h.set({config:terra});h.act();h.manualBaseline();h.act();
 assert.deepEqual(h.state().selected,base);assert.equal(h.state().debtRoute,null);assert.equal(h.state().run.step,'paused');h.act();assert.deepEqual(h.state().selected,base);
});
check('configuration is selected before waiting countdown and draft only at expiry',()=>{
 h.reset();h.set({config:terra,status:'WAITING'});h.act();assert.deepEqual(h.state().selected,terra);assert.equal(h.state().drafts,0);h.advance(180000);h.act();assert.equal(h.state().drafts,1);
});
check('disappearing status after request cancels it and restores baseline',()=>{
 h.reset();h.set({config:sol});h.act();h.set({status:null,config:null});h.advance(3000);h.act();assert.equal(h.state().run.step,'paused');assert.equal(h.state().drafts,0);h.act();assert.deepEqual(h.state().selected,base);assert.equal(h.state().debtRoute,null);
});
check('temporarily unavailable composer waits before selecting requested configuration',()=>{
 h.reset();h.set({config:terra,composerReady:false});h.act();assert.equal(h.state().run.step,'settling');assert.equal(h.state().reasoningCalls,0);assert(!h.state().run.policyBlocked);h.set({composerReady:true});h.act();assert.deepEqual(h.state().selected,terra);assert.equal(h.state().run.step,'delay');
});
check('busy composer at countdown expiry waits instead of discarding verified request',()=>{
 h.reset();h.set({config:terra});h.act();h.set({composerReady:false});h.advance(3000);h.act();assert.equal(h.state().run.step,'delay');assert.equal(h.state().drafts,0);h.set({composerReady:true});h.act();assert.equal(h.state().run.step,'ready');assert.equal(h.state().drafts,1);
});
check('ordinary completed turn without project footer restores a manually selected Sol High',()=>{
 h.reset();h.set({status:null,selected:sol});h.act();assert(h.state().run.policyJob);h.act();assert.deepEqual(h.state().selected,base);assert.equal(h.state().drafts,0);assert.equal(h.state().reasoningCalls,1);
 h.advance(3000);h.act();assert.equal(h.state().reasoningCalls,1);assert.equal(h.state().drafts,0);
});
check('missing-footer baseline does not repeatedly override a manual selection on the same old response',()=>{
 h.reset();h.set({status:null,selected:sol});h.act();h.act();h.advance(3000);h.act();h.set({selected:terra});h.advance(3000);h.act();assert.equal(h.state().reasoningCalls,1);assert.deepEqual(h.state().selected,terra);
});
check('genuine selector failure retries only after a fresh completed manual turn',()=>{
 h.reset();h.set({status:'ALL_DONE',selected:sol,reasoningOK:false});h.act();assert(h.state().run.policyBlocked);h.act();assert.equal(h.state().reasoningCalls,1);
 h.set({reasoningOK:true,pair:next,signal:'generating'});h.act();assert.equal(h.state().reasoningCalls,1);
 h.set({signal:'finished',status:null});h.act();h.act();assert(!h.state().run.policyBlocked);assert.deepEqual(h.state().selected,base);assert.equal(h.state().reasoningCalls,2);assert.equal(h.state().drafts,0);
});
console.log(passed+' armed-state regressions passed');
