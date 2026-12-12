// Dependency-free regression tests for the shipped state machine.
const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'chatgpt-auto-continue.user.js'),'utf8');
new Function(src);
const code=src.slice(src.indexOf('function parseWaitSeconds('),src.indexOf('function signalState('))+
src.slice(src.indexOf('  function detach('),src.indexOf('  function begin('))+
src.slice(src.indexOf('  function act('),src.indexOf('  function schedule('))+
src.slice(src.indexOf('  function freshPair('),src.indexOf('  function renderedChildren('));
const make=new Function(code+`
let armedRoute='chat',currentRoute='chat',run,acquiring=false,requestToken=0,explicitStart=false;
let now=10000,signal='finished',pair={uid:'u2',aid:'a2',after:true,assistant:{}},status='CONTINUE',effort=null,reason='fresh-assistant-terminal-action';
let drafts=0,reasoningCalls=0,reasoningOK=true,releases=0,acquires=0,notices=[],hud='';
const Date={now:()=>now},route=()=>currentRoute,phase=()=>signal,turns=()=>pair;
const document={documentElement:{dataset:{get chatSignalsReason(){return reason;}}}};
const EVENTS={},notify=(event)=>notices.push(event),render=msg=>hud=msg,acquire=()=>acquires++;
const marker=()=>({status,raw:status?'[['+status+']]':null,reasoning:effort,reason:'missing'});
reasoningStep=()=>{reasoningCalls++;return {done:true,ok:reasoningOK,message:'effort result'};};
const prepareDraft=()=>{drafts++;return 'prepared';},setArmedRoute=v=>armedRoute=v;
function reset(step='settling',count=0){
  armedRoute=currentRoute='chat';signal='finished';reason='fresh-assistant-terminal-action';
  pair={uid:'u2',aid:'a2',after:true,assistant:{}};status='CONTINUE';effort=null;reasoningOK=true;drafts=reasoningCalls=releases=acquires=0;notices=[];hud='';
  run={route:'chat',step,count,settings:{max:2,delay:3,waitMinutes:3,prepareDraft:true,continuePrompt:'continue'},
    priorUser:'u1',priorAssistant:'a1',activeUser:'u2',completion:{uid:'u2',aid:'a2'},until:now,
    deadline:now-1,sawGeneration:true,release:()=>releases++};
}
return {reset,act,stop,advance:n=>now+=n,set:(x)=>{if('signal'in x)signal=x.signal;if('status'in x)status=x.status;if('effort'in x)effort=x.effort;if('reasoningOK'in x)reasoningOK=x.reasoningOK;if('pair'in x)pair=x.pair;if('route'in x)currentRoute=x.route;if('reason'in x)reason=x.reason;},
state:()=>({armedRoute,run,drafts,reasoningCalls,releases,acquires,notices,hud})};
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
check('reasoning change at expiry prevents stale selection and draft',()=>{
 h.reset();h.set({effort:'HIGH'});h.act();h.set({effort:'MEDIUM'});h.advance(3000);h.act();assert.equal(h.state().run.step,'paused');assert.equal(h.state().reasoningCalls,0);assert.equal(h.state().drafts,0);
});
check('valid effort applied once at expiry',()=>{
 h.reset();h.set({effort:'HIGH'});h.act();assert.equal(h.state().reasoningCalls,0);h.advance(3000);h.act();assert.equal(h.state().reasoningCalls,1);assert.equal(h.state().drafts,1);h.act();assert.equal(h.state().reasoningCalls,1);
});
check('unverified effort does not prepare draft',()=>{
 h.reset();h.set({effort:'HIGH',reasoningOK:false});h.act();h.advance(3000);h.act();assert.equal(h.state().run.step,'ready');assert.equal(h.state().reasoningCalls,1);assert.equal(h.state().drafts,0);
});
check('terminal status does not select effort',()=>{
 h.reset();h.set({effort:'HIGH',status:'QA_REQUIRED'});h.act();assert.equal(h.state().reasoningCalls,0);assert.equal(h.state().drafts,0);
});
for(const effort of ['EXTRA_HIGH','MAX']){
 check(effort+' selects once and prepares one draft',()=>{
  h.reset();h.set({effort});h.act();h.advance(3000);h.act();h.act();
  assert.equal(h.state().reasoningCalls,1);assert.equal(h.state().drafts,1);
 });
 check(effort+' skips draft on failed verification',()=>{
  h.reset();h.set({effort,reasoningOK:false});h.act();h.advance(3000);h.act();
  assert.equal(h.state().drafts,0);assert.equal(h.state().reasoningCalls,1);
 });
 check(effort+' does not apply to a terminal marker',()=>{
  h.reset();h.set({effort,status:'ALL_DONE'});h.act();h.advance(3000);h.act();
  assert.equal(h.state().reasoningCalls,0);assert.equal(h.state().drafts,0);
 });
}
console.log(passed+' armed-state regressions passed');
