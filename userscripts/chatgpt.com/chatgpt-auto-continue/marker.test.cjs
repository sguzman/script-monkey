// Run with node marker.test.cjs; no dependencies.
const fs=require('node:fs');
const assert=require('node:assert/strict');
const source=fs.readFileSync(require('node:path').join(__dirname,'chatgpt-auto-continue.user.js'),'utf8');
new Function(source);
const parser=source.slice(source.indexOf('function parseWaitSeconds('),source.indexOf('function formatCountdown('))+source.slice(source.indexOf('  function renderedChildren('),source.indexOf('  // This is the sole composer-write path.'));
const results=new Function(parser+"\nconst getComputedStyle=node=>({display:node.getAttribute('data-mock-display')||'block',visibility:'visible'});\nconst txt=t=>({nodeType:3,nodeValue:t});\nfunction el(tag,attrs={},...children){\n  const node={nodeType:1,tagName:tag.toUpperCase(),childNodes:children.map(c=>typeof c==='string'?txt(c):c),shadowRoot:null,\n    getAttribute:k=>attrs[k]??null,hasAttribute:k=>Object.prototype.hasOwnProperty.call(attrs,k),\n    matches(sel){return sel.split(',').some(s=>{\n      s=s.trim();const m=/^\\[([^=\\]]+)(?:=\"([^\"]*)\")?\\]$/.exec(s);\n      return m?this.hasAttribute(m[1])&&(m[2]===undefined||attrs[m[1]]===m[2]):s.toUpperCase()===this.tagName;\n    });},\n    querySelector(sel){for(const child of this.childNodes){if(child.nodeType===1){if(child.matches(sel))return child;const hit=child.querySelector(sel);if(hit)return hit;}}return null;}\n  };return node;\n}\nconst p=t=>el('p',{},t), response=(...c)=>el('div',{},...c);\nconst card=()=>el('div',{},el('svg'),el('div',{},'Chapter7_Form107_AttachmentConfirmed_DRAFT.pdf'),el('div',{},'PDF'));\nconst explicit=()=>el('div',{'data-testid':'file-card'},el('div',{},'Report'),el('div',{},'PDF'));\nconst fileLink=()=>el('a',{href:'sandbox:/mnt/data/report.pdf'},'Download report');\nconst shadowCard=()=>{const host=el('div');host.shadowRoot={nodeType:11,childNodes:[el('svg'),el('div',{},'Chapter7_ScheduleC_HomesteadReview_DRA…'),el('div',{},'PDF')]};return host;};\nconst spanCard=(name,type='PDF')=>el('div',{},el('div',{},el('span',{},name)),el('div',{},el('span',{},type)));\nconst liveCard=(filename='ChatGPT_Auto_Continue_Attachment_Regression_Test.pdf',type='PDF',options={})=>{\n  const name=el('span',{class:'truncate',...(options.noTitle?{}:{title:filename})},filename);\n  const label=el('span',{class:'truncate'},el('span',{},type));\n  const group=el('span',{class:'flex'},name,label,el('span',{'data-mock-display':'none'},'Hidden label'),...(options.extra?[el('span',{},'Additional prose')]:[]));\n  return el('div',{class:'flex'},el('div',{},el('div',{class:options.noOverflow?'flex':'flex overflow-hidden'},el('div',{class:'flex'},el('span',{},el('span',{class:'flex items-center'},group))))));\n};\nconst cases=[\n ['observed nested span card with hidden label',response(p('[[CONTINUE]]'),liveCard()),'CONTINUE'],\n ['observed two cards',response(p('[[CONTINUE]]'),liveCard(),liveCard('table.csv','CSV')),'CONTINUE'],\n ['observed card terminal status',response(p('[[QA_REQUIRED]]'),liveCard()),'QA_REQUIRED'],\n ['observed card missing filename title',response(p('[[CONTINUE]]'),liveCard('report.pdf','PDF',{noTitle:true})),null],\n ['observed card missing overflow ancestor',response(p('[[CONTINUE]]'),liveCard('report.pdf','PDF',{noOverflow:true})),null],\n ['observed card mismatched type',response(p('[[CONTINUE]]'),liveCard('report.docx','PDF')),null],\n ['observed card extra visible text',response(p('[[CONTINUE]]'),liveCard('report.pdf','PDF',{extra:true})),null],\n ['observed card followed by prose',response(p('[[CONTINUE]]'),liveCard(),p('Extra text.')),null],\n ['observed card followed by another marker',response(p('[[CONTINUE]]'),liveCard(),p('[[ALL_DONE]]')),null],\n ['observed card only',response(liveCard()),null],\n ['live two-span card, no icon',response(p('[[CONTINUE]]'),spanCard('ChatGPT_Auto_Continue_Attachment_Regression_Test.pdf')),'CONTINUE'],\n ['live two-span card, literal truncation',response(p('[[CONTINUE]]'),spanCard('ChatGPT_Auto_Continue_Attachment_Regressi...')),'CONTINUE'],\n ['multiple iconless span cards',response(p('[[CONTINUE]]'),spanCard('report.pdf'),spanCard('test.csv','CSV')),'CONTINUE'],\n ['two-span mismatch',response(p('[[CONTINUE]]'),spanCard('report.docx','PDF')),null],\n ['two-span ordinary text',response(p('[[CONTINUE]]'),spanCard('Please review this','PDF')),null],\n ['two-span card and trailing prose',response(p('[[CONTINUE]]'),spanCard('report.pdf'),p('Review this.')),null],\n ['two-span card and duplicate marker',response(p('[[CONTINUE]]'),spanCard('report.pdf'),p('[[ALL_DONE]]')),null],\n ['same span with two text labels',response(p('[[CONTINUE]]'),el('div',{},el('span',{},'report.pdf','PDF'))),null],\n ['paragraph with two file-like spans',response(p('[[CONTINUE]]'),el('p',{},el('span',{},'report.pdf'),el('span',{},'PDF'))),null],\n ['literal ellipsis PDF',response(p('[[CONTINUE]]'),el('div',{},el('svg'),el('div',{},'Chapter7_ScheduleC_HomesteadReview_DRA...'),el('div',{},'PDF'))),'CONTINUE'],\n ['shadow-root ellipsis PDF',response(p('[[CONTINUE]]'),shadowCard()),'CONTINUE'],\n ['CSS truncation no icon',response(p('[[CONTINUE]]'),el('div',{},el('div',{class:'font-medium truncate'},'Chapter7_ScheduleC_HomesteadReview_DRA…'),el('div',{},'PDF'))),'CONTINUE'],\n ['truncated name with title',response(p('[[CONTINUE]]'),el('div',{},el('div',{title:'Report long final.pdf'},'Report long…'),el('div',{},'PDF'))),'CONTINUE'],\n ['ordinary ellipsized text',response(p('[[CONTINUE]]'),el('div',{},el('div',{},'Chapter7_ScheduleC_HomesteadReview_DRA…'),el('div',{},'PDF'))),null],\n ['ordinary paragraph with icon',response(p('[[CONTINUE]]'),el('div',{},el('svg'),p('Report.pdf'),p('PDF'))),null],\n ['truncated card followed by prose',response(p('[[CONTINUE]]'),shadowCard(),p('Review this.')),null],\n ['truncated card plus another marker',response(p('[[CONTINUE]]'),shadowCard(),p('[[ALL_DONE]]')),null],\n ['plain marker',response(p('[[CONTINUE]]')),'CONTINUE'],\n ['PDF card after marker',response(p('[[CONTINUE]]'),card()),'CONTINUE'],\n ['two attachments',response(p('[[CONTINUE]]'),card(),explicit()),'CONTINUE'],\n ['sandbox link',response(p('[[CONTINUE]]'),fileLink()),'CONTINUE'],\n ['terminal marker',response(p('[[ALL_DONE]]'),card()),'ALL_DONE'],\n ['timed wait',response(p('[[WAITING: 5m]]'),card()),'WAITING'],\n ['ordinary prose after marker',response(p('[[CONTINUE]]'),p('More work remains.')),null],\n ['ordinary link after marker',response(p('[[CONTINUE]]'),el('a',{href:'https://example.com/report.pdf'},'Read report')),null],\n ['prose after attachment',response(p('[[CONTINUE]]'),card(),p('Review this.')),null],\n ['duplicate markers',response(p('[[CONTINUE]]'),card(),p('[[ALL_DONE]]')),null],\n ['marker inside code',response(el('pre',{},p('[[CONTINUE]]')),card()),null],\n ['attachment only',response(card()),null],\n ['icon with nonfile labels',response(p('[[CONTINUE]]'),el('div',{},el('svg'),el('div',{},'Notice'),el('div',{},'PDF'))),null],\n ['extra prose in file-shaped container',response(p('[[CONTINUE]]'),el('div',{},el('svg'),el('div',{},'report.pdf'),el('div',{},'PDF'),el('div',{},'Review this.'))),null],\n ['milestone before marker',response(p('[[MILESTONE]]'),p('[[CONTINUE]]'),card()),'CONTINUE']\n];\n"+'\nreturn cases.map(([name,node,expected])=>({name,expected,actual:marker(node).status,milestone:marker(node).milestone}));')();
for(const {name,expected,actual} of results)assert.equal(actual,expected,name);
assert.equal(results.at(-1).milestone,true);
console.log(results.length+' marker regressions passed');

const footer=new Function(parser+`
const getComputedStyle=()=>({display:'block',visibility:'visible'});
function e(tag,...children){return {nodeType:1,tagName:tag.toUpperCase(),childNodes:children.map(c=>typeof c==='string'?{nodeType:3,nodeValue:c}:c),shadowRoot:null,matches:s=>s.split(',').includes(tag),hasAttribute:()=>false,getAttribute:()=>null,querySelector:()=>null};}
const p=t=>e('p',t), r=(...nodes)=>marker(e('div',...nodes));
return [
 ...['MEDIUM','HIGH','EXTRA_HIGH','MAX','KEEP'].map(x=>[r(p('[[REASONING: '+x+']]'),p('[[CONTINUE]]')), 'CONTINUE',x,false]),
 [r(p('[[REASONING: HIGH]]'),p('[[MILESTONE]]'),p('[[CONTINUE]]')),'CONTINUE','HIGH',true],
 [r(p('[[REASONING: MEDIUM]]'),p('[[WAITING: 5m]]')),'WAITING','MEDIUM',false],
 [r(p('[[CONTINUE]]')),'CONTINUE',null,false],
 ...['LOW','LIGHT','INSTANT','EXTRA HIGH','ULTRA'].map(x=>[r(p('[[REASONING: '+x+']]'),p('[[CONTINUE]]')),null,null,false]),
 [r(p('[[REASONING: HIGH]]'),p('[[REASONING: MEDIUM]]'),p('[[CONTINUE]]')),null,null,false],
 [r(p('[[REASONING: HIGH]]'),p('prose'),p('[[CONTINUE]]')),null,null,false],
 [r(e('pre',p('[[REASONING: HIGH]]')),p('[[CONTINUE]]')),'CONTINUE',null,false],
 [r(p('[[CONTINUE]]'),p('[[REASONING: HIGH]]')),null,null,false]
];`)();
for(const [actual,status,effort,milestone] of footer){assert.equal(actual.status,status);assert.equal(actual.reasoning??null,effort);assert.equal(actual.milestone,milestone);}
console.log(footer.length+' reasoning footer regressions passed');
const select=new Function(source.slice(source.indexOf('let reasoningDiagnostic=null;'),source.indexOf('function formatCountdown('))+';return reasoningStep;')();
function fixture(current='Medium',levels=['Medium','High'],native=false){
 let open=false,clicks=0,choices=0,change=true,ambiguous=false,missing=false;
 const node=(label,attrs={},click=()=>{})=>({textContent:label,disabled:false,getClientRects:()=>[{}],getAttribute:k=>attrs[k]??null,click,matches:()=>false});
 const control=node(current,{},()=>{open=!open;clicks++;});
 control.getAttribute=k=>k==='data-selected-model'?'gpt-6.3-astra':k==='aria-expanded'?String(open):k==='aria-controls'?'effort-menu':k==='data-selected-reasoning-effort'&&native?current.toLowerCase():k==='id'?'radix-trigger':null;
 control.dispatchEvent=e=>{if(e.type==='pointerdown'){open=true;clicks++;}};
 const menu=node('');menu.querySelectorAll=()=>levels.map(label=>node(label,{},()=>{choices++;if(change){control.textContent=label;current=label;}open=false;}));
 const body={};
 const doc={body,activeElement:body,documentElement:{},defaultView:{PointerEvent:class{constructor(type,opts){this.type=type;Object.assign(this,opts);}}},getElementById:()=>open?menu:null,querySelectorAll:sel=>sel.includes('model-switcher')?[]:sel.startsWith('button')?(missing?[]:ambiguous?[control,control]:native&&!sel.includes('button[data-composer-navigation-target="reasoning"][data-selected-reasoning-effort]')?[]:[control]):open?[menu]:[]};
 return {doc,counts:()=>[clicks,choices].join(','),ambiguous:()=>ambiguous=true,missing:()=>missing=true,noChange:()=>change=false};
}
{
 const f=fixture(),st={};assert.equal(select(f.doc,'HIGH',st,0).done,false);assert.equal(select(f.doc,'HIGH',st,100).done,false);assert.equal(select(f.doc,'HIGH',st,200).ok,true);assert.equal(f.counts(),'1,1');
}
for(const effort of ['MEDIUM','KEEP']){const f=fixture();assert.equal(select(f.doc,effort,{},0).ok,true);assert.equal(f.counts(),'0,0');}
for(const issue of ['ambiguous','missing']){const f=fixture();f[issue]();assert.equal(select(f.doc,'HIGH',{},0).ok,false);assert.equal(f.counts(),'0,0');}
{
 const f=fixture('Medium',['Medium']),st={};select(f.doc,'HIGH',st,0);assert.equal(select(f.doc,'HIGH',st,100).done,false);assert.equal(select(f.doc,'HIGH',st,3100).ok,false);assert.equal(f.counts(),'1,0');
}
{
 const f=fixture(),st={};f.noChange();select(f.doc,'HIGH',st,0);select(f.doc,'HIGH',st,100);assert.equal(select(f.doc,'HIGH',st,3200).ok,false);assert.equal(f.counts(),'1,1');
}
for(const effort of ['INSTANT','LIGHT']){const f=fixture('Medium',['Medium','High','Instant','Extra High']);assert.equal(select(f.doc,effort,{},0).ok,false);assert.equal(f.counts(),'0,0');}
{
 const f=fixture('High'),st={};assert.equal(select(f.doc,'MEDIUM',st,0).done,false);assert.equal(select(f.doc,'MEDIUM',st,100).done,false);assert.equal(select(f.doc,'MEDIUM',st,200).ok,true);assert.equal(f.counts(),'1,1');
}
for(const [current,effort] of [['Medium','HIGH'],['High','MEDIUM']]){
 const f=fixture(current,['Medium','High'],true),st={};assert.equal(select(f.doc,effort,st,0).done,false);assert.equal(select(f.doc,effort,st,100).done,false);assert.equal(select(f.doc,effort,st,200).ok,true);assert.equal(f.counts(),'1,1');
}
{
 const f=fixture('Medium',['Medium','High'],true);assert.equal(select(f.doc,'MEDIUM',{},0).ok,true);assert.equal(f.counts(),'0,0');
}
console.log('13 reasoning selector regressions passed');

const steps=['low','medium','high','xhigh','max'];
function sliderFixture(current='Medium',{change=true,close=true,range='4',wrong=false,duplicate=false,focus=true,model='gpt-6.3-astra',popup='',button=''}={}){
 let open=false,keys=[],selected=current.toLowerCase(),pending;
 const body={},node=(tag,attrs={})=>({tagName:tag,textContent:'',disabled:false,getClientRects:()=>[{}],getAttribute:k=>attrs[k]??null,querySelectorAll:()=>[]});
 const control=node('BUTTON');
 control.getAttribute=k=>k==='aria-expanded'?String(open):k==='data-selected-reasoning-effort'?selected:k==='data-selected-model'?model:k==='aria-controls'?'menu':k==='id'?'trigger':null;
 control.dispatchEvent=()=>{open=true;};
 const menu=node('DIV',{'role':'menu'});menu.isConnected=true;
 const slider=node('SPAN');
 slider.getAttribute=k=>({'role':'slider','aria-orientation':'horizontal','aria-valuemin':'0','aria-valuemax':range,'aria-valuenow':wrong?'0':String(steps.indexOf(selected))}[k]??null);
 const named=text=>Object.assign(node('BUTTON'),{textContent:text});
 const doc={body,documentElement:{},activeElement:body,defaultView:{PointerEvent:class{constructor(type,opts){this.type=type;Object.assign(this,opts);}},KeyboardEvent:class{constructor(type,opts){this.type=type;Object.assign(this,opts);}}},getElementById:()=>open?menu:null,querySelectorAll:sel=>sel.includes('model-switcher')?(button?[named(button)]:[]):sel.startsWith('button')?[control]:open?[menu]:[]};
 slider.focus=()=>{if(focus)doc.activeElement=slider;};
 slider.dispatchEvent=e=>{
   keys.push(e.key);
   if(e.key==='Escape'){if(close){open=false;doc.activeElement=control;}return;}
   pending=steps[steps.indexOf(selected)+(e.key==='ArrowRight'?1:-1)];
   if(change)selected=pending;
 };
 menu.contains=e=>e===slider;menu.querySelectorAll=sel=>sel==='[role="slider"]'?(duplicate?[slider,slider]:[slider]):sel.includes('aria-haspopup')&&popup?[named(popup)]:[];
 return {doc,keys,selected:()=>selected,commit:()=>selected=pending,model:v=>model=v,change:v=>selected=v};
}
const targets=['MEDIUM','HIGH','EXTRA_HIGH','MAX'];
let transitions=0;
for(const [i,current] of steps.entries())for(const [j,effort] of targets.entries()){
 const f=sliderFixture(current),state={};let result;
 for(let now=0;now<4000;now+=350){result=select(f.doc,effort,state,now);if(result.done)break;}
 assert.equal(result.ok,true,current+' to '+effort+' '+result.message);
 const n=j+1-i;
 assert.deepEqual(f.keys,n?[...Array(Math.abs(n)).fill(n>0?'ArrowRight':'ArrowLeft'),'Escape']:[]);
 assert.equal(f.selected(),steps[j+1]);
 if(n)assert.equal(result.focusReturn,f.doc.activeElement);
 transitions++;
}
console.log(transitions+' GPT-6.3 slider combinations passed');
// The live failure displayed GPT-6.3 Astra High while the HUD rejected the
// identity. Exercise the combined trigger, not just a separate model button.
const captionCases=[
 {text:'GPT-6.3 Astra High'},
 {text:'GPT-6.3 Astra • High'},
 {text:'GPT-6.3 AstraHighStandard speed'},
 {text:'GPT-6.3 Astra (Fast) | High'},
 {text:'GPT-6.3AstraHigh'},
 {text:'GPT-6.3 AstraHighHigh'},
 {text:'GPT- 6.3 Astra High'},
 {text:'GPT‑6.3\u00a0Astra\u200bHigh'},
 {text:'GPT-6.3 AstraHighGPT-6.3 AstraHigh'},
 {text:'GPT-6.3 AstraHigh',aria:'Select ChatGPT model, current model: GPT-6.3 Astra'},
 {text:'GPT-6.3 AstraHighSelect ChatGPT model',rendered:'GPT-6.3 Astra High'},
 {text:'GPT-6.3 Astra High',aria:'GPT-6.2 Astra High',reject:true},
 {text:'GPT-6.3 Astra High',model:'gpt-6.3-sol',reject:true},
 {text:'Switch to GPT-6.3 Astra',reject:true},
 {text:'GPT-6.3 Astra Pro High',reject:true},
 {text:'GPT-6.30 Astra High',reject:true},
 {text:'GPT-6.3 Astra HighGPT-6.4 Astra High',reject:true},
 {text:'GPT-6.3 Astra High',button:'GPT-6.4 Astra',reject:true}
];
for(const {text,aria='Select ChatGPT model',rendered,model=null,button='',reject} of captionCases){
 const f=sliderFixture('High',{model,button}),st={};
 const trigger=f.doc.querySelectorAll('button')[0],get=trigger.getAttribute;
 trigger.textContent=text;trigger.innerText=rendered;
 trigger.getAttribute=k=>k==='aria-label'?aria:get(k);
 let r;
 for(let now=0;now<4000;now+=350){r=select(f.doc,'MAX',st,now);if(r.done)break;}
 assert.equal(r.ok,!reject,text+' / '+r.message);
 assert.deepEqual(f.keys,reject?[]:['ArrowRight','ArrowRight','Escape']);
}
console.log(captionCases.length+' combined model and effort captions passed');

{
 const diagnostic=new Function(source.slice(source.indexOf('let reasoningDiagnostic=null;'),source.indexOf('function formatCountdown('))+';return {step:reasoningStep,get:()=>reasoningDiagnostic};')();
 const f=sliderFixture('High',{model:null});
 const control=f.doc.querySelectorAll('button')[0],get=control.getAttribute;
 control.textContent='GPT-6.3 Astra High';
 control.getAttribute=k=>k==='aria-label'?'GPT-6.4 Astra confidential note':get(k);
 assert.equal(diagnostic.step(f.doc,'MAX',{},0).ok,false);
 const info=diagnostic.get();
 assert.equal(info.stage,'wrong-model');
 assert.deepEqual(info.trigger.modelFields,{raw:'pinned',aria:'different'});
 assert.equal(info.trigger.captionShapes.aria,'gpt-6.4 astra ? ?');
 assert.equal(JSON.stringify(info).includes('confidential note'),false);
 console.log('Field-level model diagnostic and text redaction passed');
}
// Reproduce the reported state: High on a single closed reasoning trigger,
// no dedicated model slug, no open menu, and a combined rendered caption.
const buttonCases=[
 ['GPT-6.3 Astra High • Standard','GPT-6.3 Astra',true],
 ['GPT-6.3 AstraHigh (standard speed)','GPT-6.3 Astra',true],
 ['GPT-6.3 AstraHighMore options','GPT-6.3 Astra',true],
 ['GPT-6.3 AstraHigh, GPT-6.2 Astra','GPT-6.3 Astra',false],
 ['GPT-6.3 Astra Pro High','GPT-6.3 Astra',false],
 ['GPT-6.30 Astra High','GPT-6.3 Astra',false],
 ['GPT-6.3 Sol High','GPT-6.3 Astra',false],
 ['Switch to GPT-6.3 Astra','GPT-6.3 Astra',false],
 ['GPT-6.3 AstraHighMore options','GPT-6.4 Astra',false]
];
for(const [text,child,allowed] of buttonCases){
 const f=sliderFixture('High',{model:null}),trigger=f.doc.querySelectorAll('button')[0],state={};
 const get=trigger.getAttribute;
 trigger.getAttribute=k=>k==='aria-label'?'Select ChatGPT model':get(k);
 trigger.innerText=trigger.textContent=text;
 trigger.querySelectorAll=sel=>sel==='[data-model-selection-label]'?[]:[{innerText:child,textContent:child,getClientRects:()=>[{}]}];
 let r;
 for(let t=0;t<4000;t+=350){r=select(f.doc,'MAX',state,t);if(r.done)break;}
 assert.equal(r.ok,allowed,text+' / '+child);
 assert.deepEqual(f.keys,allowed?['ArrowRight','ArrowRight','Escape']:[]);
}
console.log(buttonCases.length+' nested composer caption checks passed');

// Minimal reconstruction of the Firefox trigger. The animated, aria-hidden
// efforts are real text nodes even at opacity zero. They are not slider stops.
function firefoxPicker({slug='gpt-6.3-astra-wm',name='GPT-6.3 Astra',duplicate=false}={}){
 const f=sliderFixture('High',{model:null}),trigger=f.doc.querySelectorAll('button')[0];
 const all='NoneMinimalLightMediumHighExtra HighMaxUltraPersistent';
 const labels={medium:'Medium',high:'High',xhigh:'Extra High',max:'Max'};
 const get=trigger.getAttribute;
 trigger.getAttribute=k=>k==='aria-label'?'Select ChatGPT model':get(k);
 const model={textContent:name,innerText:name,getClientRects:()=>[{}],getAttribute:k=>k==='data-model-selection-label'?slug:null};
 const spans=[model,...Object.values(labels).map(textContent=>({textContent,getClientRects:()=>[{}]}))];
 trigger.querySelectorAll=sel=>sel==='[data-model-selection-label]'?(duplicate?[model,model]:[model]):spans;
 for(const key of ['textContent','innerText'])Object.defineProperty(trigger,key,{get:()=>name+'\u00a0'+labels[f.selected()]+all});
 return {...f,changeSlug:value=>slug=value};
}
let firefoxChecks=0;
for(const [effort,expected] of [['MAX','max'],['EXTRA_HIGH','xhigh'],['MEDIUM','medium'],['HIGH','high']]){
 const f=firefoxPicker(),state={};let r;
 for(let t=0;t<4000;t+=350){r=select(f.doc,effort,state,t);if(r.done)break;}
 assert.equal(r.ok,true,r.message);assert.equal(f.selected(),expected);
 if(effort==='MAX')assert.deepEqual(f.keys,['ArrowRight','ArrowRight','Escape']);
 firefoxChecks++;
}
for(const config of [{slug:'gpt-6.2-astra-wm'},{slug:'gpt-6.3-sol-wm'},{slug:'gpt-6.30-astra-wm'},
 {slug:'gpt-6.3-astra-wm-preview'},{slug:''},{duplicate:true},{name:'GPT-6.4 Astra'}]){
 const f=firefoxPicker(config);
 assert.equal(select(f.doc,'MAX',{},0).ok,false);assert.deepEqual(f.keys,[]);firefoxChecks++;
}
{
 const f=firefoxPicker(),state={};
 select(f.doc,'MAX',state,0);select(f.doc,'MAX',state,350);
 f.changeSlug('gpt-6.4-astra-wm');
 assert.equal(select(f.doc,'MAX',state,700).ok,false);
 assert.deepEqual(f.keys,['ArrowRight']);firefoxChecks++;
}
console.log(firefoxChecks+' Firefox model label and hidden effort checks passed');

let guards=0;
for(const config of [{range:'2'},{range:'3'},{range:'5'},{wrong:true},{duplicate:true},{focus:false},
 {model:'gpt-6.2-astra'},{model:'gpt-6.3-sol'},{model:'gpt-6.30-astra'},{model:null},{model:null,button:'GPT-6.4 Astra'},{button:'GPT-6.2 Astra'},{model:null,popup:'GPT-6.3 Astra Pro'}]){
 const f=sliderFixture('Medium',config),st={};let r=select(f.doc,'HIGH',st,0);if(!r.done)r=select(f.doc,'HIGH',st,100);
 assert.equal(r.ok,false,JSON.stringify(config));assert.equal(f.keys.length,0);guards++;
}
for(const config of [{model:null,popup:'GPT-6.3 Astra'},{model:null,button:'GPT‑6.3 Astra'},{model:'gpt-6.3-astra-wm'}]){
 const f=sliderFixture('Medium',config),st={};let r;
 for(const t of [0,100,200,300])r=select(f.doc,'HIGH',st,t);
 assert.equal(r.ok,true,JSON.stringify(config));guards++;
}
for(const mutate of [f=>f.model('gpt-6.4-astra'),f=>f.doc.activeElement={},f=>f.change('max')]){
 const f=sliderFixture(),st={};select(f.doc,'MAX',st,0);select(f.doc,'MAX',st,100);mutate(f);
 assert.equal(select(f.doc,'MAX',st,200).ok,false);assert.deepEqual(f.keys,['ArrowRight']);guards++;
}
{
 const f=sliderFixture('Medium',{change:false}),st={};select(f.doc,'MAX',st,0);select(f.doc,'MAX',st,100);select(f.doc,'MAX',st,500);
 assert.deepEqual(f.keys,['ArrowRight']);f.commit();select(f.doc,'MAX',st,1000);assert.equal(select(f.doc,'MAX',st,4100).ok,false);assert.deepEqual(f.keys,['ArrowRight','ArrowRight']);guards++;
}
{
 const f=sliderFixture('Medium',{close:false}),st={};select(f.doc,'HIGH',st,0);select(f.doc,'HIGH',st,100);select(f.doc,'HIGH',st,200);assert.equal(select(f.doc,'HIGH',st,3300).ok,false);assert.equal(f.keys.join(','),'ArrowRight,Escape');guards++;
}
{
 const f=sliderFixture('Medium'),st={};assert.equal(select(f.doc,'KEEP',st,0).ok,true);assert.equal(f.keys.length,0);guards++;
}
console.log(guards+' slider and model checks passed');

const draft=new Function(source.slice(source.indexOf('  function prepareDraft('),source.indexOf('  // Arming is user intent'))+';return prepareDraft;')();
function draftFixture({focused='trigger',existing=false,attachment=false,busy=false,focusWorks=true}={}){
 const body={},trigger={},other={},form={querySelector:()=>attachment||busy?{}:null,querySelectorAll:()=>[]};
 const input={isContentEditable:true,textContent:existing?'existing text':'',getClientRects:()=>[{}],closest:()=>form,querySelector:()=>null};
 let writes=0;
 const doc={body,documentElement:{},activeElement:focused==='trigger'?trigger:focused==='other'?other:body,querySelectorAll:()=>[input],execCommand:(cmd,ui,text)=>{writes++;input.textContent=text;}};
 input.focus=()=>{if(focusWorks)doc.activeElement=input;};
 return {doc,trigger,input,writes:()=>writes};
}
{
 const f=draftFixture();assert.equal(draft(f.doc,'continue',f.trigger),'Draft prepared — review and send manually.');assert.equal(f.writes(),1);
}
for(const cfg of [{focused:'other'},{existing:true},{attachment:true},{busy:true},{focusWorks:false}]){
 const f=draftFixture(cfg);draft(f.doc,'continue',f.trigger);assert.equal(f.writes(),0);
}
{
 const f=draftFixture();draft(f.doc,'continue');assert.equal(f.writes(),0);
}
{
 const f=sliderFixture('Medium'),st={};select(f.doc,'HIGH',st,0);select(f.doc,'HIGH',st,100);select(f.doc,'HIGH',st,200);const result=select(f.doc,'HIGH',st,300);assert.equal(result.focusReturn,f.doc.activeElement);
}
{
 const f=sliderFixture('Medium');const result=select(f.doc,'MEDIUM',{},0);assert.equal(result.focusReturn,null);
}
console.log('9 focus restoration regressions passed');

// Exercise the real focus handoff on a shared mock document. The editor
// receives a draft only after the popup closes and the trigger is verified.
let handoffs=0;
for(const [start,target] of [['low','MAX'],['medium','EXTRA_HIGH'],['xhigh','MEDIUM'],['max','HIGH']]){
 for(const existing of [false,true]){
  const {doc}=sliderFixture(start,{model:null,popup:'GPT-6.3 Astra'});
  const editor=draftFixture({existing}),query=doc.querySelectorAll;
  doc.querySelectorAll=sel=>sel.startsWith('[contenteditable')?[editor.input]:query(sel);
  editor.input.focus=()=>doc.activeElement=editor.input;
  doc.execCommand=editor.doc.execCommand;
  const state={};let result;
  for(let t=0;t<4000;t+=350){
   result=select(doc,target,state,t);
   if(result.done)break;
   assert.equal(editor.writes(),0);
  }
  assert.equal(result.ok,true);
  assert.equal(result.focusReturn,doc.activeElement);
  draft(doc,'continue',result.focusReturn);
  assert.equal(editor.writes(),existing?0:1);
  assert.equal(editor.input.textContent,existing?'existing text':'continue');
  handoffs++;
 }
}
console.log(handoffs+' multi-step draft handoffs passed');

const readPrompt=file=>fs.readFileSync(require('node:path').join(__dirname,file),'utf8');
const instructions=readPrompt('custom-instructions.md');
const sharedPrompt=readPrompt('shared-instructions.md');
const reasoningPrompt=readPrompt('reasoning-6.3.md');
assert.equal(instructions,sharedPrompt+'\n'+reasoningPrompt,'Keep the copy-ready file in sync with both prompt sections');
assert.equal((sharedPrompt.match(/^## /gm)||[]).length,4);
assert.deepEqual(reasoningPrompt.match(/^## .+$/gm),['## Adaptive reasoning strength']);
console.log('Complete prompt matches the shared sections and GPT-6.3 reasoning');
const tags=Array.from(instructions.matchAll(/\[\[REASONING: ([A-Z_]+)\]\]/g),m=>m[1]);
assert.deepEqual(tags,[...targets,'KEEP']);
const {parseStatus,parseReasoning}=new Function(parser+';return {parseStatus,parseReasoning};')();
const examples=new Set(instructions.match(/\[\[[^\]\n]+\]\]/g));
const statuses=new Set();
for(const example of examples){
 const status=parseStatus(example);
 if(status)statuses.add(status);
 else assert.ok(example==='[[MILESTONE]]'||parseReasoning(example),'Unsupported instruction marker '+example);
}
assert.deepEqual(statuses,new Set(['CONTINUE','ALL_DONE','QA_REQUIRED','INPUT_REQUIRED','BLOCKED','CONTEXT_LIMIT','WAITING']));
assert.ok(examples.has('[[MILESTONE]]'));
console.log(examples.size+' distinct custom instruction markers validated');
