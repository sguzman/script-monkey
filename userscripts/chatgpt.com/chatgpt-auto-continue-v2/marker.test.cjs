// Run with node marker.test.cjs; no dependencies.
const fs=require('node:fs');
const assert=require('node:assert/strict');
const source=fs.readFileSync(require('node:path').join(__dirname,'chatgpt-auto-continue-usage-guard.user.js'),'utf8');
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
 ...['MEDIUM','HIGH','KEEP'].map(x=>[r(p('[[REASONING: '+x+']]'),p('[[CONTINUE]]')), 'CONTINUE',x,false]),
 [r(p('[[REASONING: HIGH]]'),p('[[MILESTONE]]'),p('[[CONTINUE]]')),'CONTINUE','HIGH',true],
 [r(p('[[REASONING: MEDIUM]]'),p('[[WAITING: 5m]]')),'WAITING','MEDIUM',false],
 [r(p('[[CONTINUE]]')),'CONTINUE',null,false],
 ...['LOW','INSTANT','EXTRA_HIGH'].map(x=>[r(p('[[REASONING: '+x+']]'),p('[[CONTINUE]]')),null,null,false]),
 [r(p('[[REASONING: HIGH]]'),p('[[REASONING: MEDIUM]]'),p('[[CONTINUE]]')),null,null,false],
 [r(p('[[REASONING: HIGH]]'),p('prose'),p('[[CONTINUE]]')),null,null,false],
 [r(e('pre',p('[[REASONING: HIGH]]')),p('[[CONTINUE]]')),'CONTINUE',null,false],
 [r(p('[[CONTINUE]]'),p('[[REASONING: HIGH]]')),null,null,false]
];`)();
for(const [actual,status,effort,milestone] of footer){assert.equal(actual.status,status);assert.equal(actual.reasoning??null,effort);assert.equal(actual.milestone,milestone);}
console.log(footer.length+' reasoning footer regressions passed');

const configurationFooters=new Function(parser+`
const getComputedStyle=()=>({display:'block',visibility:'visible'});
function e(tag,...children){return {nodeType:1,tagName:tag.toUpperCase(),childNodes:children.map(c=>typeof c==='string'?{nodeType:3,nodeValue:c}:c),shadowRoot:null,matches:s=>s.split(',').includes(tag),hasAttribute:()=>false,getAttribute:()=>null,querySelector:()=>null};}
const p=t=>e('p',t), r=(...nodes)=>marker(e('div',...nodes));
const base={model:'GPT-6 Luna',effort:'High'},terra={model:'GPT-6.1 Terra',effort:'Medium'};
return [
 ...ALLOWED_MODELS.flatMap(model=>['Medium','High'].map(effort=>[r(p('[[CONFIG: '+model+' / '+effort+']]'),p('[[CONTINUE]]')),{model,effort},'CONTINUE'])),
 [r(p('[[CONFIG: GPT-6.1 Terra / Medium]]'),p('[[MILESTONE]]'),p('[[WAITING: 5m]]')),terra,'WAITING'],
 [r(p('[[CONTINUE]]')),base,'CONTINUE'],
 [r(p('[[REASONING: HIGH]]'),p('[[CONTINUE]]')),base,'CONTINUE'],
 ...['GPT-6 Terra / Medium','GPT-6.3 Astra / High','GPT-6.1 Terra / Max','GPT-6 Luna / Extra High','Terra / High','GPT-6.2 Sol High','GPT-6.2 Sol / High / Fast'].map(x=>[r(p('[[CONFIG: '+x+']]'),p('[[CONTINUE]]')),base,'CONTINUE']),
 [r(p('[[CONFIG: GPT-6 Luna / Medium]]'),p('[[CONFIG: GPT-6.2 Sol / High]]'),p('[[CONTINUE]]')),base,'CONTINUE'],
 [r(p('[[CONFIG: GPT-6.2 Sol / High]]'),p('ordinary prose'),p('[[CONTINUE]]')),base,'CONTINUE'],
 [r(p('[[REASONING: HIGH]]'),p('[[CONFIG: GPT-6.2 Sol / High]]'),p('[[CONTINUE]]')),base,'CONTINUE'],
 [r(e('pre',p('[[CONFIG: GPT-6.2 Sol / High]]')),p('[[CONTINUE]]')),base,'CONTINUE'],
 [r(p('[[CONFIG: GPT-6.1 Terra / Medium]]'),p('[[QA_REQUIRED]]')),terra,'QA_REQUIRED'],
 [r(p('[[CONTINUE]]'),p('[[CONFIG: GPT-6.2 Sol / High]]')),base,null]
].map(([m,expected,status])=>({actual:nextConfiguration(m),expected,actualStatus:m.status,status}));
`)();
for(const item of configurationFooters){assert.deepEqual(item.actual,item.expected);assert.equal(item.actualStatus,item.status);}
console.log(configurationFooters.length+' exact configuration footer regressions passed');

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
console.log('7 draft safety regressions passed');

