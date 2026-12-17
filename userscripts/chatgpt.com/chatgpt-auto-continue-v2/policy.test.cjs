const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'chatgpt-auto-continue-usage-guard.user.js'),'utf8');
const core=src.slice(src.indexOf('const BASELINE='),src.indexOf('function formatCountdown('));
const runtime=src.slice(src.indexOf('  // One-turn debt'),src.indexOf('  function begin('));
const make=new Function('priorDebt',core+`
let now=0,signal='finished',pair={uid:'u1',aid:'a1'},baselineVerified=true,eligible=true,confirmed=true,storageOK=true,selectOK=true,done=true,selectionCalls=[],selectionAttempts=[],messages=[],pauses=0,confirmCalls=0,lastPauseEvent=null,requiresBaseline=false;
const host={},document={},debtKeyName='chatgpt-auto-continue-v2-restore-route';
const store=new Map(priorDebt?[[debtKeyName,priorDebt]]:[]);
const sessionStorage={getItem:k=>store.get(k)||null,setItem:(k,v)=>{if(!storageOK)throw Error('storage');store.set(k,v);},removeItem:k=>{if(!storageOK)throw Error('storage');store.delete(k);}};
const window={confirm:()=>{confirmCalls++;return confirmed;}};
const render=msg=>messages.push(msg),hold=(r,e,msg)=>messages.push(msg),pause=(r,e,msg,t,manualRecovery=false)=>{r.step='paused';pauses++;messages.push(msg);lastPauseEvent=e;requiresBaseline=manualRecovery;};
const el=()=>({addEventListener:()=>{}}),schedule=()=>{},route=()=> 'chat',phase=()=>signal,turns=()=>pair;
const run={route:'chat',step:'paused',initialPending:false,policyBlocked:false,policyJob:null,override:null};
composerEligible=()=>eligible;configVerified=()=>baselineVerified;
configurationStep=(doc,target,attempt,now)=>{selectionCalls.push({...target});selectionAttempts.push({...attempt});return {done,ok:selectOK,message:selectOK?'verified':'failed'};};
`+runtime+`
return {run,BASELINE,manualPolicy,tick:()=>runPolicy(run,signal,pair,now+=350),set:x=>{if('signal'in x)signal=x.signal;if('pair'in x)pair=x.pair;if('baselineVerified'in x)baselineVerified=x.baselineVerified;if('eligible'in x)eligible=x.eligible;if('confirmed'in x)confirmed=x.confirmed;if('storageOK'in x)storageOK=x.storageOK;if('selectOK'in x)selectOK=x.selectOK;if('done'in x)done=x.done;if('shared'in x)sharedReceipt=x.shared?{target:BASELINE}:null;},state:()=>({debtRoute,selectionCalls,selectionAttempts,messages,pauses,confirmCalls,lastPauseEvent,requiresBaseline})};
`);
const approved={model:'GPT-6.1 Terra',effort:'Medium'};
let n=0;const check=(name,fn)=>{fn();n++;console.log('PASS '+name);};
check('one-turn override sets debt, waits for a manually sent turn, reverts even before terminal footer',()=>{
 const h=make(null);h.manualPolicy(approved,'override');
 assert.equal(h.state().debtRoute,'chat');h.tick();assert.equal(h.run.override.phase,'awaiting');
 assert.equal(h.tick(),true);assert.equal(h.state().selectionCalls.length,1);
 h.set({signal:'generating',pair:{uid:'u2',aid:'a2'}});assert.equal(h.tick(),false);assert.equal(h.run.override.phase,'inFlight');
 h.set({signal:'finished'});assert.equal(h.tick(),true);assert.deepEqual(h.state().selectionCalls,[approved,h.BASELINE]);assert.equal(h.state().debtRoute,null);assert.equal(h.run.override,null);
});
check('declined confirmation cannot select or create debt',()=>{const h=make(null);h.set({confirmed:false});h.manualPolicy(approved,'override');assert.equal(h.state().debtRoute,null);assert.equal(h.run.policyJob,null);});
check('unknown baseline cannot authorize override',()=>{const h=make(null);h.set({baselineVerified:false});h.manualPolicy(approved,'override');assert.equal(h.state().confirmCalls,0);assert.equal(h.run.policyJob,null);});
check('failed persistence prevents any selection',()=>{const h=make(null);h.set({storageOK:false});h.manualPolicy(approved,'override');assert.equal(h.run.policyJob,null);});
check('reload debt is restored; old approval is not reused',()=>{const h=make('chat');h.tick();h.tick();assert.deepEqual(h.state().selectionCalls,[h.BASELINE]);assert.equal(h.state().debtRoute,null);assert.equal(h.run.override,null);});
check('turn changes mid-selection block without using old approval',()=>{const h=make(null);h.manualPolicy(approved,'override');h.set({pair:{uid:'u2',aid:'a2'},signal:'generating'});h.tick();assert(h.run.policyBlocked);assert.equal(h.state().debtRoute,'chat');assert.equal(h.state().selectionCalls.length,0);});
check('failed restoration retains obligation and prevents subsequent continuation',()=>{const h=make(null);h.manualPolicy(approved,'override');h.tick();h.set({pair:{uid:'u2',aid:'a2'},signal:'generating'});h.tick();h.set({signal:'finished',selectOK:false});h.tick();assert(h.run.policyBlocked);assert.equal(h.state().debtRoute,'chat');assert(h.tick());assert.equal(h.state().selectionCalls.length,2);});
check('explicit baseline cancels unused approval',()=>{const h=make(null);h.manualPolicy(approved,'override');h.tick();h.manualPolicy(h.BASELINE,'restore');h.tick();assert.equal(h.run.override,null);assert.equal(h.state().debtRoute,null);assert.deepEqual(h.state().selectionCalls,[approved,h.BASELINE]);});
check('busy or nonempty composer cannot start override',()=>{const h=make(null);h.set({eligible:false});h.manualPolicy(approved,'override');assert.equal(h.run.policyJob,null);assert.equal(h.state().confirmCalls,0);});
check('automatic baseline is applied before normal continuation',()=>{const h=make(null);h.run.initialPending=true;h.tick();h.tick();assert.deepEqual(h.state().selectionCalls,[h.BASELINE]);assert.equal(h.run.initialPending,false);});
check('unified-picker override requires live baseline check in the same selection transaction',()=>{const h=make(null);h.set({shared:true});h.manualPolicy(approved,'override');h.tick();assert.deepEqual(h.state().selectionCalls,[approved]);assert.equal(h.state().selectionAttempts[0].requireBaseline,true);assert.equal(h.run.override.phase,'awaiting');});
check('selector errors have a distinct status and require explicit baseline recovery',()=>{
 const h=make(null);h.manualPolicy(approved,'override');h.set({selectOK:false});h.tick();
 assert(h.run.policyBlocked);assert.equal(h.state().lastPauseEvent,'selector');assert(h.state().requiresBaseline);
 assert.equal(h.state().debtRoute,'chat');h.tick();assert.equal(h.state().selectionCalls.length,1);
 h.set({selectOK:true});h.manualPolicy(h.BASELINE,'restore');h.tick();assert(!h.run.policyBlocked);assert.equal(h.state().debtRoute,null);
});
console.log(n+' policy regressions passed');
