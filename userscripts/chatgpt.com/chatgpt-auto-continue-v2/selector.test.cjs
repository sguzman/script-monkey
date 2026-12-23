const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'chatgpt-auto-continue-usage-guard.user.js'),'utf8');
const api=new Function(src.slice(src.indexOf('const BASELINE='),src.indexOf('function formatCountdown('))+';return {BASELINE,validConfig,sameConfig,configurationStep,configVerified,selectorComposerReady,selectors,fieldAttrs,SHARED_PICKER,diagnostic:()=>selectorDiagnostic};')();
const {BASELINE,configurationStep,selectors,fieldAttrs}=api;
function fixture(initial={model:'GPT-6.2 Sol',effort:'High',speed:'Fast'},opts={}){
 const selected={...initial},clicks=[],opened=[],controls={},menus={},body={};let open=null;
 const doc={body,documentElement:{},activeElement:body,defaultView:{PointerEvent:class{}},getElementById:id=>open&&id===open+'-menu'?menus[open]:null,querySelectorAll:sel=>{
  const field=Object.keys(selectors).find(k=>selectors[k]===sel);
  if(field){if(opts.missing===field)return [];return opts.ambiguous===field?[controls[field],controls[field]]:[controls[field]];}
  return open?[menus[open]]:[];
 }};
 const node=(tag,attrs,text='')=>({tagName:tag,textContent:text,disabled:false,getClientRects:()=>[{}],getAttribute:k=>attrs[k]??null,hasAttribute:k=>attrs[k]!=null,matches:()=>false});
 for(const field of Object.keys(selectors)){
  const attrs={id:field,'aria-haspopup':'menu','aria-controls':field+'-menu','data-composer-navigation-target':field};
  const c=node('BUTTON',attrs);c.id=field;c.getAttribute=k=>k==='aria-expanded'?String(open===field):k===fieldAttrs[field][0]?selected[field]:attrs[k]??null;c.hasAttribute=k=>c.getAttribute(k)!==null;
  c.dispatchEvent=()=>{open=field;opened.push(field);};c.click=c.dispatchEvent;controls[field]=c;
  const menu=node('DIV',{'role':'menu','aria-labelledby':field});
  menu.querySelector=()=>opts.slider===field?{}:null;
  menu.querySelectorAll=()=>{
   let choices=field==='model'?['Default','GPT-6 Luna','GPT-6.1 Terra','GPT-6.2 Sol','GPT-6.3 Astra']:field==='effort'?['Low','Medium','High','Max']:['Standard','Fast','Ultrafast'];
   if(opts.noTarget===field)choices=choices.filter(x=>x!==BASELINE[field]);
   if(opts.duplicate===field)choices.push(BASELINE[field]);
   return choices.map(value=>{const o=node('DIV',{},value);o.click=()=>{clicks.push([field,value]);if(opts.noChange!==field)selected[field]=value;open=null;doc.activeElement=c;};return o;});
  };menus[field]=menu;
 }
 if(opts.otherFocus)doc.activeElement={matches:()=>false};
 return {doc,selected,clicks,opened};
}
function run(f,target=BASELINE,state={}){for(let now=0;now<=12000;now+=350){const r=configurationStep(f.doc,target,state,now);if(r.done)return r;}throw Error('selector did not terminate');}
let n=0;const check=(name,fn)=>{fn();n++;console.log('PASS '+name);};
check('baseline from Sol High Fast selects exact allowed values',()=>{const f=fixture();assert(run(f).ok);assert.equal(f.selected.model,BASELINE.model);assert.equal(f.selected.effort,BASELINE.effort);assert.equal(f.selected.speed,'Fast');assert.deepEqual(f.clicks,[['model','GPT-6 Luna']]);});
check('baseline already selected never clicks',()=>{const f=fixture(BASELINE);assert(run(f).ok);assert.equal(f.clicks.length,0);});
check('approved Terra or Sol configurations verify independently',()=>{for(const model of ['GPT-6.1 Terra','GPT-6.2 Sol'])for(const effort of ['Medium','High']){const f=fixture(BASELINE);assert(run(f,{model,effort}).ok);assert.equal(f.selected.model,model);assert.equal(f.selected.effort,effort);}});
check('invalid model, effort and speed produce no clicks',()=>{for(const target of [{...BASELINE,model:'GPT-6.3 Astra'},{...BASELINE,model:'Default'},{...BASELINE,effort:'Max'}]){const f=fixture();assert(!run(f,target).ok);assert.equal(f.clicks.length,0);}});
for(const opt of [{missing:'model'},{ambiguous:'model'},{duplicate:'model'},{noTarget:'model'},{slider:'model'},{otherFocus:true}]){
 check(JSON.stringify(opt)+' fails closed',()=>{const f=fixture(undefined,opt);assert(!run(f).ok);assert.equal(f.clicks.length,0);});
}
check('speed control is never required or selected',()=>{const f=fixture();assert(run(f).ok);assert(!('speed' in selectors));assert(!f.clicks.some(([field])=>field==='speed'));assert.equal(f.selected.speed,'Fast');});
check('unverified selection never reports ready',()=>{const f=fixture(undefined,{noChange:'model'});assert(!run(f).ok);assert.equal(f.clicks.length,1);});
check('configuration drift during selection prevents success',()=>{const f=fixture(BASELINE),state={};assert(!configurationStep(f.doc,BASELINE,state,0).done);f.selected.model='GPT-6.2 Sol';configurationStep(f.doc,BASELINE,state,10);configurationStep(f.doc,BASELINE,state,20);assert(!configurationStep(f.doc,BASELINE,state,30).ok);});
check('changing target mid-transaction fails before any override click',()=>{const f=fixture(),state={};configurationStep(f.doc,BASELINE,state,0);assert(!configurationStep(f.doc,{...BASELINE,model:'GPT-6.2 Sol'},state,10).ok);assert.equal(f.clicks.length,0);});
function sharedFixture(opts={}){
 const body={},clicks=[];let expanded=false,subOpen=false,selected=opts.selected||'Default',displayModel=opts.displayModel||'GPT-6.2 Sol',effort=opts.effort||'High',speed=opts.speed||'Standard';
 const doc={body,documentElement:{},activeElement:body,defaultView:{PointerEvent:class{},KeyboardEvent:class{constructor(type,init){this.key=init.key;}}}};
 function node(tag,attrs={},text=''){return {tagName:tag,textContent:text,getClientRects:()=>[{}],getAttribute:k=>attrs[k]??null,hasAttribute:k=>attrs[k]!=null,querySelectorAll:()=>[],matches:()=>false,focus(){doc.activeElement=this;}};}
 const trigger=node('BUTTON',{'aria-haspopup':'menu','aria-label':'Select ChatGPT model','data-composer-navigation-target':'reasoning','aria-controls':'picker'});trigger.id='trigger';
 const oldGet=trigger.getAttribute;trigger.getAttribute=k=>k==='aria-expanded'?String(expanded):k==='data-selected-reasoning-effort'?effort.toLowerCase():oldGet(k);trigger.hasAttribute=k=>trigger.getAttribute(k)!==null;
 // The December 16 live diagnostic: the open trigger has no visible model label.
 trigger.querySelectorAll=()=>expanded?[]:[node('SPAN',{},displayModel.replace('GPT-','')),node('SPAN',{},effort)];
 trigger.dispatchEvent=e=>{
   if(e?.key==='Enter'){
     assert.equal(doc.activeElement,trigger);
     clicks.push('keyboard-open');
     if(!opts.keyboardRefuses)expanded=true;
   }else{
     clicks.push('pointer-open');
     if(!opts.pointerRefuses)expanded=true;
   }
 };
 trigger.click=trigger.dispatchEvent;
 const root=node('DIV',{role:'menu','aria-labelledby':'trigger'}),group=node('DIV',{role:'group'}),sub=node('DIV',{role:'menu','aria-labelledby':'subtrigger'});
 const models=['Default','','GPT-6.2 Sol','GPT-6.1 Terra','GPT-6 Luna'];
 const modelRows=models.map(name=>{const r=node('DIV',{role:'menuitemradio'},name);r.closest=()=>group;r.getAttribute=k=>k==='aria-checked'?String(name===selected):k==='role'?'menuitemradio':null;
   r.click=()=>{clicks.push('model:'+name);if(!opts.modelRefuses){selected=name;displayModel=name;}expanded=false;doc.activeElement=trigger;};
   r.dispatchEvent=e=>{if(e.key==='Escape'){clicks.push('close');expanded=false;subOpen=false;doc.activeElement=trigger;}};return r;});
 group.querySelectorAll=()=>modelRows;
 if(opts.radioFocusRefuses)for(const row of modelRows)row.focus=()=>{};
 root.dispatchEvent=e=>{
   if(e.key==='Escape'){
     clicks.push('root-close');
     if(!opts.closeRefuses){expanded=false;doc.activeElement=trigger;}
   }
 };
 const slider=node('SPAN',{role:'slider','aria-valuemin':'0','aria-valuemax':'4','aria-orientation':'horizontal'});
 const sliderGet=slider.getAttribute;slider.getAttribute=k=>k==='aria-valuenow'?String(['Low','Medium','High','Extra High','Max'].indexOf(effort)):sliderGet(k);
 slider.dispatchEvent=e=>{clicks.push('effort:'+e.key);if(!opts.effortRefuses){const levels=['Low','Medium','High','Extra High','Max'];if(e.key==='ArrowLeft')effort=levels[levels.indexOf(effort)-1];if(e.key==='ArrowRight')effort=levels[levels.indexOf(effort)+1];}if(e.key==='Escape'){expanded=false;doc.activeElement=trigger;}};
 const subtrigger=node('DIV',{role:'menuitem','aria-haspopup':'menu','aria-controls':'speed-menu'},'');subtrigger.id='subtrigger';
 const subGet=subtrigger.getAttribute;subtrigger.getAttribute=k=>k==='aria-expanded'?String(subOpen):subGet(k);
 subtrigger.dispatchEvent=e=>{if(e.key==='ArrowRight'){clicks.push('submenu');subOpen=true;}if(e.key==='Escape'){expanded=false;doc.activeElement=trigger;}};
 const speedRows=(opts.noSpeed?['Other models']:['Standard','Fast','Ultrafast']).map(name=>{const r=node('DIV',{role:'menuitemradio'},name);
   r.getAttribute=k=>k==='aria-checked'?String(name===speed):k==='role'?'menuitemradio':null;r.click=()=>{clicks.push('speed:'+name);speed=name;subOpen=false;doc.activeElement=subtrigger;};
   r.dispatchEvent=e=>{if(e.key==='Escape'){clicks.push('close submenu');subOpen=false;doc.activeElement=subtrigger;}};return r;});
 sub.querySelectorAll=sel=>sel.includes('menuitemradio')||sel.includes('button')?speedRows:[];sub.contains=e=>speedRows.includes(e);
 root.querySelectorAll=sel=>sel==='[role="slider"]'?[slider]:sel.includes('aria-haspopup')?[subtrigger]:sel.includes('button')?[group,...modelRows,slider,subtrigger]:sel.includes('menuitemradio')?modelRows:[];
 root.contains=e=>[...modelRows,slider,subtrigger,group].includes(e);
 doc.getElementById=id=>id==='picker'&&expanded?root:id==='speed-menu'&&subOpen?sub:null;
 doc.querySelectorAll=sel=>[selectors.model,selectors.effort,api.SHARED_PICKER,'button[aria-haspopup]'].includes(sel)?[trigger]:sel.startsWith('[role="menu"]')?(expanded?[root,...(subOpen?[sub]:[])]:[]):[];
 return {doc,clicks,manualClose:()=>{expanded=false;doc.activeElement=trigger;},changeModel:m=>{selected=m;displayModel=m;},state:()=>({selected,displayModel,effort,speed,expanded,subOpen})};
}
check('observed unified picker selects the exact explicit model and named effort without touching speed',()=>{
 const f=sharedFixture({effort:'Medium'});const result=run(f);assert(result.ok,result.message);
 assert.deepEqual(f.state(),{selected:'GPT-6 Luna',displayModel:'GPT-6 Luna',effort:'High',speed:'Standard',expanded:false,subOpen:false});
 assert.equal(f.clicks.filter(x=>x.startsWith('model:')).length,1);
 assert.equal(f.clicks.filter(x=>x==='effort:ArrowRight').length,1);
 assert(api.configVerified(f.doc,BASELINE));
});
check('Default is never accepted even if the rendered model label already equals Luna',()=>{
 const f=sharedFixture({displayModel:'GPT-6 Luna',effort:'Medium'});assert(run(f).ok);
 assert(f.clicks.includes('model:GPT-6 Luna'));
});
check('unified picker never opens submenus',()=>{const f=sharedFixture({speed:'Fast'});assert(run(f).ok);assert(!f.clicks.includes('submenu'));assert(!f.clicks.some(x=>x.startsWith('speed:')));assert.equal(f.state().speed,'Fast');});
check('native slider refusal performs one bounded attempt and fails closed',()=>{
 const f=sharedFixture({effort:'Medium',effortRefuses:true});const result=run(f);assert(!result.ok);assert.equal(f.clicks.filter(x=>x==='effort:ArrowRight').length,1);assert(!f.clicks.includes('submenu'));
});


const allowed=['GPT-6 Luna','GPT-6.1 Terra','GPT-6.2 Sol'].flatMap(model=>['Medium','High'].map(effort=>({model,effort})));
let transitions=0;
for(const start of allowed)for(const target of allowed)for(const speed of ['Standard','Fast']){
 const f=sharedFixture({selected:start.model,displayModel:start.model,effort:start.effort,speed});
 const result=run(f,target);
 assert(result.ok,JSON.stringify({start,target,result}));
 assert.deepEqual(f.state(),{selected:target.model,displayModel:target.model,effort:target.effort,speed,expanded:false,subOpen:false});
 assert(api.configVerified(f.doc,target));
 assert(!f.clicks.includes('submenu')&&!f.clicks.some(x=>x.startsWith('speed:')));
 transitions++;
}
console.log(transitions+' unified picker switching transitions passed (all six authorized configurations, both mock speed values)');

check('automatic request opens by focused keyboard without a preflight menu',()=>{
 const f=sharedFixture({selected:BASELINE.model,displayModel:BASELINE.model,effort:BASELINE.effort,pointerRefuses:true});
 const target={model:BASELINE.model,effort:'Medium'};
 const result=run(f,target,{keyboardOpen:true});assert(result.ok,result.message);
 assert.equal(f.clicks.filter(x=>x==='keyboard-open').length,1);assert(!f.clicks.includes('pointer-open'));
 assert.equal(f.state().effort,'Medium');
});
check('automatic request selects the exact target from a nonbaseline or Default selection',()=>{
 for(const opts of [{selected:'Default',displayModel:BASELINE.model,effort:'Medium'},{selected:BASELINE.model,displayModel:BASELINE.model,effort:'High'}]){
   const f=sharedFixture(opts),target={model:'GPT-6.1 Terra',effort:'High'};
   assert(run(f,target,{keyboardOpen:true}).ok);
   assert.equal(f.state().selected,target.model);assert.equal(f.state().effort,target.effort);
   assert(!f.clicks.includes('submenu'));
 }
});
check('refused keyboard opening times out once without changing model or effort',()=>{
 const f=sharedFixture({selected:BASELINE.model,displayModel:BASELINE.model,effort:'Medium',keyboardRefuses:true});
 const result=run(f,{model:'GPT-6.2 Sol',effort:'High'},{keyboardOpen:true});
 assert(!result.ok);assert.deepEqual(f.clicks,['keyboard-open']);
});
check('all approved override configurations select and restore in realistic shared picker sequence',()=>{
 for(const target of allowed.filter(t=>!api.sameConfig(t,BASELINE))){
  const f=sharedFixture({selected:BASELINE.model,displayModel:BASELINE.model,effort:'Medium',pointerRefuses:true});
  assert(run(f,target,{keyboardOpen:true}).ok);
  // Ordinary baseline opening has its own native pointer path; test the restore
  // on a fresh fixture matching the verified override configuration.
  const restore=sharedFixture({selected:target.model,displayModel:target.model,effort:target.effort});
  assert(run(restore,BASELINE).ok);
  assert(!f.clicks.includes('submenu')&&!restore.clicks.includes('submenu'));
 }
});
check('live diagnostic: open trigger has no model label; exact checked radio and effort establish requested configuration',()=>{
 const f=sharedFixture({selected:BASELINE.model,displayModel:BASELINE.model,effort:BASELINE.effort});
 assert(run(f,BASELINE).ok);
 assert(api.configVerified(f.doc,BASELINE));
 const target={model:BASELINE.model,effort:'Medium'};
 const result=run(f,target,{keyboardOpen:true});
 assert(result.ok,result.message);
 assert(api.configVerified(f.doc,target));
 assert(run(f,BASELINE).ok);assert(api.configVerified(f.doc,BASELINE));
});
check('closed label mismatch still fails verification even with the correct checked radio',()=>{
 const f=sharedFixture({selected:BASELINE.model,displayModel:'GPT-6.2 Sol',effort:BASELINE.effort});
 const result=run(f,BASELINE);
 assert(!result.ok);assert(!api.configVerified(f.doc,BASELINE));
});
check('verified native menu closes even when radio rows cannot receive focus',()=>{
 const f=sharedFixture({selected:BASELINE.model,displayModel:BASELINE.model,effort:'Medium',radioFocusRefuses:true});
 const result=run(f,BASELINE);assert(result.ok,result.message);
 assert(f.clicks.includes('root-close'));assert(!f.clicks.includes('submenu'));
});
check('refused native dismissal waits for manual closure with no additional actions',()=>{
 const f=sharedFixture({selected:BASELINE.model,displayModel:BASELINE.model,effort:'Medium',closeRefuses:true});
 const target={model:BASELINE.model,effort:'Medium'},state={keyboardOpen:true};
 let result;
 for(let now=0;now<=10000;now+=350){result=configurationStep(f.doc,target,state,now);assert(!result.done);}
 assert(result.message.includes('Close the picker'));assert(!api.configVerified(f.doc,target));
 assert.equal(f.clicks.filter(x=>x==='root-close').length,1);
 assert(!f.clicks.includes('submenu'));
 f.manualClose();result=configurationStep(f.doc,target,state,11000);assert(result.ok,result.message);assert(api.configVerified(f.doc,target));
});
check('selection drift while awaiting manual closure blocks authorization',()=>{
 const f=sharedFixture({selected:BASELINE.model,displayModel:BASELINE.model,effort:'Medium',closeRefuses:true});
 const state={},target=BASELINE;
 for(let now=0;now<=5000;now+=350){assert(!configurationStep(f.doc,target,state,now).done);}
 f.changeModel('GPT-6.2 Sol');
 const result=configurationStep(f.doc,target,state,6000);assert(result.done&&!result.ok);assert(!api.configVerified(f.doc,target));
});
function composerFixture({text='',attached=false,busy=false,ambiguous=false,formBusy=false}={}){
 const form={querySelector:selector=>selector.includes('upload-progress')&&busy?{}:null,getAttribute:k=>k==='aria-busy'&&formBusy?'true':null};
 const editor={textContent:text,isContentEditable:true,getClientRects:()=>[{}],closest:()=>form,querySelector:()=>attached?{}:null};
 return {querySelectorAll:()=>ambiguous?[editor,editor]:[editor]};
}
check('model selection accepts existing draft text and completed attachments',()=>{
 assert(api.selectorComposerReady(composerFixture({text:'do not overwrite',attached:true})));
});
check('model selection waits for a genuinely busy or ambiguous composer',()=>{
 assert(!api.selectorComposerReady(composerFixture({busy:true})));
 assert(!api.selectorComposerReady(composerFixture({formBusy:true})));
 assert(!api.selectorComposerReady(composerFixture({ambiguous:true})));
 assert(!api.selectorComposerReady({querySelectorAll:()=>[]}));
});
console.log(n+' selector regressions passed');


check('manual Luna Extra High selects and restores High without touching speed',()=>{
 const target={model:'GPT-6 Luna',effort:'Extra High'};
 const f=sharedFixture({selected:BASELINE.model,displayModel:BASELINE.model,effort:'High'});
 assert(api.validConfig(target));assert(!api.validConfig({...target,model:'GPT-6.1 Terra'}));
 assert(!api.validConfig({...target,effort:'Max'}));
 assert(run(f,target,{keyboardOpen:true}).ok);assert.equal(f.state().effort,'Extra High');
 assert(run(f,BASELINE).ok);assert.equal(f.state().effort,'High');
});
