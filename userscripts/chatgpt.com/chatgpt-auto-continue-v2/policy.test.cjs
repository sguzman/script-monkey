const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'chatgpt-auto-continue-usage-guard.user.js'),'utf8');
const core=src.slice(src.indexOf('const BASELINE='),src.indexOf('function formatCountdown('));
const runtime=src.slice(src.indexOf('  // One-turn restoration obligation'),src.indexOf('  function begin('));
const make=new Function('priorDebt',core+`
let now=0,signal='finished',pair={uid:'u1',aid:'a1',after:true},baselineVerified=true,eligible=true,confirmed=true,storageOK=true,selectOK=true,done=true,selectionCalls=[],selectionAttempts=[],messages=[],pauses=0,confirmCalls=0,lastPauseEvent=null,requiresBaseline=false;
const host={},document={documentElement:{dataset:{chatSignalsReason:'finished'}}},debtKeyName='chatgpt-auto-continue-v2-restore-route';
const store=new Map(priorDebt?[[debtKeyName,priorDebt]]:[]);
const sessionStorage={getItem:k=>store.get(k)||null,setItem:(k,v)=>{if(!storageOK)throw Error('storage');store.set(k,v);},removeItem:k=>{if(!storageOK)throw Error('storage');store.delete(k);}};

const render=msg=>messages.push(msg),hold=(r,e,msg)=>messages.push(msg),pause=(r,e,msg,t,manualRecovery=false)=>{r.step='paused';pauses++;messages.push(msg);lastPauseEvent=e;requiresBaseline=manualRecovery;};
const el=()=>({addEventListener:()=>{}}),schedule=()=>{},route=()=> 'chat',phase=()=>signal,turns=()=>pair;
const run={route:'chat',step:'paused',initialPending:false,policyBlocked:false,policyJob:null,override:null};
selectorComposerReady=()=>eligible;configVerified=()=>baselineVerified;
configurationStep=(doc,target,attempt,now)=>{selectionCalls.push({...target});selectionAttempts.push({...attempt});return {done,ok:selectOK,message:selectOK?'verified':'failed'};};
`+runtime+`
return {run,BASELINE,manualBaseline,manualExtraHigh,request:target=>beginNextSelection(run,target,pair),verify:target=>finishNextSelection(run,target,pair),tick:()=>runPolicy(run,signal,pair,now+=350),set:x=>{if('signal'in x)signal=x.signal;if('pair'in x)pair=x.pair;if('baselineVerified'in x)baselineVerified=x.baselineVerified;if('eligible'in x)eligible=x.eligible;if('confirmed'in x)confirmed=x.confirmed;if('storageOK'in x)storageOK=x.storageOK;if('selectOK'in x)selectOK=x.selectOK;if('done'in x)done=x.done;if('shared'in x)sharedReceipt=x.shared?{target:BASELINE}:null;},state:()=>({debtRoute,selectionCalls,selectionAttempts,messages,pauses,confirmCalls,lastPauseEvent,requiresBaseline})};
`);
const approved={model:'GPT-6.1 Terra',effort:'Medium'};
let n=0;const check=(name,fn)=>{fn();n++;console.log('PASS '+name);};
check('next-turn request records debt before selection and consumes exactly once',()=>{
 const h=make(null);assert(h.request(approved));assert.equal(h.state().debtRoute,'chat');assert(h.verify(approved));assert.equal(h.run.override.phase,'awaiting');
 assert.equal(h.tick(),false);assert.equal(h.state().selectionCalls.length,0);
 h.set({signal:'generating',pair:{uid:'u2',aid:'a1',after:false}});assert.equal(h.tick(),false);assert.equal(h.run.override.phase,'inFlight');
 h.set({signal:'finished',pair:{uid:'u2',aid:'a2',after:true}});assert.equal(h.tick(),true);
 assert.deepEqual(h.state().selectionCalls,[h.BASELINE]);assert.equal(h.state().debtRoute,null);assert.equal(h.run.override,null);
});
check('unsupported target never records restoration obligation',()=>{const h=make(null);assert(!h.request({model:'GPT-6.3 Astra',effort:'High'}));assert.equal(h.state().debtRoute,null);});
check('baseline requires no debt',()=>{const h=make(null);assert(h.request(h.BASELINE));assert(h.verify(h.BASELINE));assert.equal(h.state().debtRoute,null);assert.equal(h.run.override,null);});
check('failed persistence prevents a request',()=>{const h=make(null);h.set({storageOK:false});assert(!h.request(approved));assert.equal(h.run.override,null);});
check('reload debt restores baseline; no old automatic request is reused',()=>{const h=make('chat');h.tick();h.tick();assert.deepEqual(h.state().selectionCalls,[h.BASELINE]);assert.equal(h.state().debtRoute,null);assert.equal(h.run.override,null);});
check('different target or turn cannot finish an automatic request',()=>{const h=make(null);assert(h.request(approved));assert(!h.verify({model:approved.model,effort:'High'}));h.set({pair:{uid:'u2',aid:'a2',after:true}});assert(!h.verify(approved));});
check('failed restoration retains obligation and blocks subsequent automation',()=>{const h=make(null);h.request(approved);h.verify(approved);h.set({pair:{uid:'u2',aid:'a2',after:true},signal:'finished',selectOK:false});h.tick();assert(h.run.policyBlocked);assert.equal(h.state().debtRoute,'chat');assert(h.tick());assert.equal(h.state().selectionCalls.length,1);});
check('manual baseline cancels unused automatic request',()=>{const h=make(null);h.request(approved);h.verify(approved);h.manualBaseline();h.tick();assert.equal(h.run.override,null);assert.equal(h.state().debtRoute,null);assert.deepEqual(h.state().selectionCalls,[h.BASELINE]);});
check('busy composer waits for manual restoration and recovers automatically',()=>{const h=make(null);h.set({eligible:false});h.manualBaseline();assert(h.run.policyJob);h.tick();assert.equal(h.state().selectionCalls.length,0);assert(!h.run.policyBlocked);h.set({eligible:true});h.tick();assert.equal(h.run.policyJob,null);assert.deepEqual(h.state().selectionCalls,[h.BASELINE]);});
check('initial baseline waits without blocking on temporary composer unavailability',()=>{const h=make(null);h.run.initialPending=true;h.set({eligible:false});h.tick();h.tick();assert(!h.run.policyBlocked);assert.equal(h.state().selectionCalls.length,0);h.set({eligible:true,pair:{uid:'u2',aid:'a2',after:true}});h.tick();assert.equal(h.run.initialPending,false);assert.deepEqual(h.state().selectionCalls,[h.BASELINE]);});
check('initial baseline is applied automatically',()=>{const h=make(null);h.run.initialPending=true;h.tick();h.tick();assert.deepEqual(h.state().selectionCalls,[h.BASELINE]);assert.equal(h.run.initialPending,false);});
check('selector failures preserve debt and require explicit baseline recovery',()=>{const h=make(null);h.request(approved);h.verify(approved);h.set({pair:{uid:'u2',aid:'a2',after:true},signal:'finished',selectOK:false});h.tick();assert(h.run.policyBlocked);assert.equal(h.state().lastPauseEvent,'selector');assert(h.state().requiresBaseline);h.set({selectOK:true});h.manualBaseline();h.tick();assert(!h.run.policyBlocked);assert.equal(h.state().debtRoute,null);});
check('manual Extra High records a one-turn obligation and restores High',()=>{
 const h=make(null);h.manualExtraHigh();assert.equal(h.state().debtRoute,'chat');
 h.tick();assert.equal(h.run.override.phase,'awaiting');
 assert.deepEqual(h.state().selectionCalls,[{model:'GPT-6 Luna',effort:'Extra High'}]);
 h.set({signal:'generating',pair:{uid:'u2',aid:'a1',after:false}});h.tick();
 h.set({signal:'finished',pair:{uid:'u2',aid:'a2',after:true}});h.tick();
 assert.deepEqual(h.state().selectionCalls.at(-1),h.BASELINE);assert.equal(h.state().debtRoute,null);
});
check('manual Extra High cannot select when restoration storage fails',()=>{
 const h=make(null);h.set({storageOK:false});h.manualExtraHigh();
 assert(h.run.policyBlocked);assert.equal(h.state().selectionCalls.length,0);
});
console.log(n+' policy regressions passed');

