const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'chatgpt-auto-continue-usage-guard.user.js'),'utf8');
const api=new Function(src.slice(src.indexOf('const BASELINE='),src.indexOf('function formatCountdown('))+';return {BASELINE,validConfig,sameConfig,configurationStep,configVerified,selectors,fieldAttrs,SHARED_PICKER,diagnostic:()=>selectorDiagnostic};')();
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
function run(f,target=BASELINE){const state={};for(let now=0;now<=12000;now+=350){const r=configurationStep(f.doc,target,state,now);if(r.done)return r;}throw Error('selector did not terminate');}
let n=0;const check=(name,fn)=>{fn();n++;console.log('PASS '+name);};
check('baseline from Sol High Fast selects exact allowed values',()=>{const f=fixture();assert(run(f).ok);assert.deepEqual(f.selected,BASELINE);assert.deepEqual(f.clicks,[['model','GPT-6 Luna'],['effort','Medium'],['speed','Standard']]);});
check('baseline already selected never clicks',()=>{const f=fixture(BASELINE);assert(run(f).ok);assert.equal(f.clicks.length,0);});
check('approved Terra or Sol configurations verify independently',()=>{for(const model of ['GPT-6.1 Terra','GPT-6.2 Sol'])for(const effort of ['Medium','High']){const f=fixture(BASELINE);assert(run(f,{model,effort,speed:'Standard'}).ok);assert.equal(f.selected.model,model);assert.equal(f.selected.effort,effort);}});
check('invalid model, effort and speed produce no clicks',()=>{for(const target of [{...BASELINE,model:'GPT-6.3 Astra'},{...BASELINE,model:'Default'},{...BASELINE,effort:'Max'},{...BASELINE,speed:'Fast'}]){const f=fixture();assert(!run(f,target).ok);assert.equal(f.clicks.length,0);}});
for(const opt of [{missing:'model'},{ambiguous:'model'},{duplicate:'model'},{noTarget:'model'},{slider:'model'},{otherFocus:true}]){
 check(JSON.stringify(opt)+' fails closed',()=>{const f=fixture(undefined,opt);assert(!run(f).ok);assert.equal(f.clicks.length,0);});
}
check('absent speed evidence blocks completion',()=>{const f=fixture(undefined,{missing:'speed'});assert(!run(f).ok);assert(!api.configVerified(f.doc,BASELINE));});
check('unverified selection never reports ready',()=>{const f=fixture(undefined,{noChange:'model'});assert(!run(f).ok);assert.equal(f.clicks.length,1);});
check('configuration drift during selection prevents success',()=>{const f=fixture(BASELINE),state={};assert(!configurationStep(f.doc,BASELINE,state,0).done);f.selected.model='GPT-6.2 Sol';configurationStep(f.doc,BASELINE,state,10);configurationStep(f.doc,BASELINE,state,20);assert(!configurationStep(f.doc,BASELINE,state,30).ok);});
check('changing target mid-transaction fails before any override click',()=>{const f=fixture(),state={};configurationStep(f.doc,BASELINE,state,0);assert(!configurationStep(f.doc,{...BASELINE,model:'GPT-6.2 Sol'},state,10).ok);assert.equal(f.clicks.length,0);});
check('observed combined trigger probes once and captures nested model labels without choosing',()=>{
 const body={},state={},clicks=[];let expanded=false;
 const node=(tag,attrs={},text='')=>({tagName:tag,textContent:text,getClientRects:()=>[{}],getAttribute:k=>attrs[k]??null,hasAttribute:k=>attrs[k]!=null,querySelectorAll:()=>[],matches:()=>false});
 const attrs={'aria-haspopup':'menu','aria-label':'Select ChatGPT model','data-composer-navigation-target':'reasoning','data-selected-reasoning-effort':'high','aria-controls':'picker'};
 const trigger=node('BUTTON',attrs);trigger.id='trigger';trigger.getAttribute=k=>k==='aria-expanded'?String(expanded):attrs[k]??null;trigger.hasAttribute=k=>trigger.getAttribute(k)!==null;trigger.dispatchEvent=()=>{expanded=true;clicks.push('open');};trigger.click=trigger.dispatchEvent;
 const item=node('DIV',{role:'menuitemradio','aria-checked':'false'},'GPT-6 Luna detail');item.querySelectorAll=()=>[node('SPAN',{},'GPT-6 Luna')];item.click=()=>clicks.push('option');
 const menu=node('DIV',{role:'menu','aria-labelledby':'trigger'});menu.querySelectorAll=sel=>sel.includes('button')?[item]:[];
 const doc={body,documentElement:{},activeElement:body,defaultView:{PointerEvent:class{}},getElementById:id=>expanded&&id==='picker'?menu:null,querySelectorAll:sel=>{
   if([selectors.model,selectors.effort,api.SHARED_PICKER,'button[aria-haspopup]'].includes(sel))return [trigger];
   return sel.startsWith('[role="menu"]')&&expanded?[menu]:[];
 }};
 assert.equal(configurationStep(doc,BASELINE,state,0).done,false);
 const result=configurationStep(doc,BASELINE,state,350);
 assert(result.done&&!result.ok);assert.deepEqual(clicks,['open']);
 const diag=api.diagnostic();assert(diag.roots[0].children[0].labels.includes('GPT-6 Luna'));assert.deepEqual(diag.roots[0].controlledBy,[0]);
});
console.log(n+' selector regressions passed');
