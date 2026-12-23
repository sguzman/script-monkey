// ==UserScript==
// @name         ChatGPT Auto-Continue Usage Guard
// @namespace    https://github.com/sguzman/script-monkey
// @version      0.1.12
// @description  Usage-guarded project continuation: Luna High baseline; speed untouched, automatic one-turn model/effort requests, unsent drafts only.
// @match        https://chatgpt.com/*
// @match        https://www.chatgpt.com/*
// @updateURL    https://raw.githubusercontent.com/sguzman/script-monkey/main/userscripts/chatgpt.com/chatgpt-auto-continue-v2/chatgpt-auto-continue-usage-guard.user.js
// @downloadURL  https://raw.githubusercontent.com/sguzman/script-monkey/main/userscripts/chatgpt.com/chatgpt-auto-continue-v2/chatgpt-auto-continue-usage-guard.user.js
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_notification
// @grant        GM_registerMenuCommand
// @run-at       document-start
// ==/UserScript==

function parseWaitSeconds(line) {
  const m = /^\[\[WAITING: ([1-9]\d{0,4})([smh])\]\]$/.exec(String(line).trim());
  if (!m) return null;
  const seconds = Number(m[1]) * {s:1,m:60,h:3600}[m[2]];
  return seconds <= 86400 ? seconds : null;
}
function parseStatus(line) {
  const m = /^\[\[(CONTINUE|ALL_DONE|QA_REQUIRED|INPUT_REQUIRED|BLOCKED|WAITING|CONTEXT_LIMIT)\]\]$/.exec(String(line).trim());
  return m ? m[1] : parseWaitSeconds(line) !== null ? 'WAITING' : null;
}
function parseReasoning(line) {
  const m = /^\[\[REASONING: (MEDIUM|HIGH|KEEP)\]\]$/.exec(String(line).trim());
  return m ? m[1] : null;
}
function parseConfig(line){
  const m=/^\[\[CONFIG: (GPT-6 Luna|GPT-6\.1 Terra|GPT-6\.2 Sol) \/ (Medium|High)\]\]$/.exec(String(line).trim());
  return m?{model:m[1],effort:m[2]}:null;
}
// CONFIG accepts six automatic pairs. Extra High is available through the manual HUD control.
const BASELINE=Object.freeze({model:'GPT-6 Luna',effort:'High'});
const MANUAL_EXTRA_HIGH=Object.freeze({model:'GPT-6 Luna',effort:'Extra High'});
const ALLOWED_MODELS=Object.freeze(['GPT-6 Luna','GPT-6.1 Terra','GPT-6.2 Sol']);
function validConfig(target){
  return !!target&&ALLOWED_MODELS.includes(target.model)&&(['Medium','High'].includes(target.effort)||sameConfig(target,MANUAL_EXTRA_HIGH));
}
function sameConfig(a,b){return !!a&&!!b&&['model','effort'].every(k=>a[k]===b[k]);}
function nextConfiguration(m){return validConfig(m?.config)?{...m.config}:{...BASELINE};}
const norm=v=>String(v??'').trim().replace(/\s+/g,' ').toLowerCase();
const aliases={
  model:{'gpt-6 luna':['gpt-6 luna','6 luna','gpt-6-luna'],'gpt-6.1 terra':['gpt-6.1 terra','6.1 terra','gpt-6.1-terra'],'gpt-6.2 sol':['gpt-6.2 sol','6.2 sol','gpt-6.2-sol']},
  effort:{medium:['medium'],high:['high'],'extra high':['extra high','extra_high','extra-high','xhigh']}
};
const fieldAttrs={model:['data-selected-model','data-selected-model-slug'],effort:['data-selected-reasoning-effort','data-selected-effort']};
const labels={model:['model','chatgpt model','select chatgpt model'],effort:['reasoning effort','thinking effort','reasoning','thinking']};
const selectors={
  model:'button[data-composer-navigation-target="model"],button[data-selected-model],button[data-selected-model-slug],button[data-testid="model-switcher-dropdown-button"],button[aria-label="Select ChatGPT model"],button[aria-label^="Model:"]',
  effort:'button[data-composer-navigation-target="reasoning"],button[data-selected-reasoning-effort],button[data-selected-effort],button[data-testid="composer-thinking-effort-button"],button[data-testid="thinking-effort-button"],button[data-testid="reasoning-effort-button"],button[aria-label="Reasoning effort"],button[aria-label="Thinking effort"],button[aria-label^="Reasoning effort:"],button[aria-label^="Thinking effort:"]'
};
function visible(e){return !!e?.getClientRects().length&&!e.disabled&&e.getAttribute('aria-disabled')!=='true';}
function fieldMatch(field,value,target){return (aliases[field][norm(target)]||[]).some(a=>norm(value)===a||labels[field].some(l=>norm(value)===l+': '+a));}
function readField(field,control,target){
  const explicit=fieldAttrs[field].map(k=>control.getAttribute(k)).filter(v=>v!==null);
  if(explicit.length)return explicit.every(v=>fieldMatch(field,v,target));
  return [control.getAttribute('aria-label'),control.getAttribute('title'),control.textContent].some(v=>fieldMatch(field,v,target));
}
function findField(doc,field){
  return Array.from(doc.querySelectorAll(selectors[field])).filter(visible).filter(e=>{
    // An older effort trigger also has "Select ChatGPT model" as its aria-label.
    // It is NOT a model control without independent model evidence.
    return field!=='model'||!e.hasAttribute('data-selected-reasoning-effort')||
      fieldAttrs.model.some(k=>e.hasAttribute(k))||e.getAttribute('data-composer-navigation-target')==='model';
  });
}
const SHARED_PICKER='button[data-composer-navigation-target="reasoning"][data-selected-reasoning-effort][aria-label="Select ChatGPT model"][aria-haspopup="menu"]';
function allowedFocus(doc,control,returnFocus){
  const active=doc.activeElement;
  return !active||active===doc.body||active===doc.documentElement||active===control||active===returnFocus||
    active.matches?.('#prompt-textarea,[data-composer-markdown]');
}
let selectorDiagnostic=null;
function captureSelectorDiagnostic(doc,stage){
  try{
    const attrs=['role','type','data-testid','data-state','data-composer-navigation-target','data-selected-model','data-selected-model-slug','data-selected-reasoning-effort','data-selected-effort','aria-expanded','aria-haspopup','aria-valuemin','aria-valuemax','aria-valuenow','aria-valuetext','aria-checked','aria-selected','aria-pressed','aria-current','aria-orientation'];
    const safe=v=>/^(?:gpt[- ]6(?:\.[12])?[- ](?:luna|terra|sol|astra)|6(?:\.[12])? (?:luna|terra|sol|astra)|default|medium|high|low|light|instant|extra high|max|standard|standard speed|fast|fast mode|ultrafast|mode|more|legacy|configure|configuration|settings|select chatgpt model|model|models|more models|other models|all models|legacy models|model settings|reasoning|thinking|reasoning effort|thinking effort|speed|execution speed|[0-9]+(?:\.[0-9]+)?)$/i.test(String(v??'').trim())?String(v).trim():null;
    const describe=e=>{
      const out={tag:e.tagName.toLowerCase()};
      for(const k of attrs){const v=e.getAttribute(k);if(v!==null&&/^[a-z0-9_. -]{1,100}$/i.test(v))out[k]=v;}
      for(const k of ['aria-label','title','data-value']){const v=safe(e.getAttribute(k));if(v)out[k]=v;}
      const t=safe(e.textContent);if(t)out.label=t;
      const nested=Array.from(e.querySelectorAll?.('span,div,label,strong')||[]).slice(0,100).map(n=>safe(n.textContent)).filter(Boolean);
      if(nested.length)out.labels=[...new Set(nested)].slice(0,20);
      return out;
    };
    const nodes=Array.from(new Set([...Object.values(selectors).flatMap(s=>Array.from(doc.querySelectorAll(s))),...Array.from(doc.querySelectorAll('button[aria-haspopup]'))])).filter(visible).slice(0,30);
    const controls=nodes.map(describe);
    const roots=Array.from(doc.querySelectorAll('[role="menu"],[role="listbox"],[role="dialog"]')).filter(visible).slice(0,10).map(e=>({
      root:describe(e),
      controlledBy:nodes.map((n,i)=>n.getAttribute('aria-controls')&&doc.getElementById(n.getAttribute('aria-controls'))===e?i:null).filter(i=>i!==null),
      labelledBy:nodes.map((n,i)=>n.id&&(e.getAttribute('aria-labelledby')||'').split(/\s+/).includes(n.id)?i:null).filter(i=>i!==null),
      children:Array.from(e.querySelectorAll('button,[role],input,label')).filter(visible).slice(0,60).map(describe)
    }));
    selectorDiagnostic={version:'0.1.11',stage,controls,roots};
  }catch{}
}
// Unified picker, observed in the live v0.1.1 capture. The model radio
// check is authoritative; the closed label alone can be the Default mode.
function exactFieldLabel(field,e,target){
  const values=[e.getAttribute('aria-label'),e.getAttribute('title'),e.getAttribute('data-value'),e.textContent,
    ...Array.from(e.querySelectorAll?.('span,div,label,strong')||[]).slice(0,100).map(n=>n.textContent)];
  return values.some(v=>fieldMatch(field,v,target));
}
function sharedTriggerModel(control,target){
  return exactFieldLabel('model',control,target)&&ALLOWED_MODELS.filter(m=>exactFieldLabel('model',control,m)).length===1;
}
function pickerMenus(doc){return Array.from(doc.querySelectorAll('[role="menu"],[role="listbox"]')).filter(visible);}
function ownedPickerMenus(doc,control){
  const id=control.getAttribute('aria-controls'),linked=id?doc.getElementById(id):null;
  return pickerMenus(doc).filter(m=>m===linked||!!control.id&&(m.getAttribute('aria-labelledby')||'').split(/\s+/).includes(control.id));
}
function openPicker(doc,control){
  if(typeof doc.defaultView?.PointerEvent==='function'&&control.hasAttribute('aria-expanded')){
    control.dispatchEvent(new doc.defaultView.PointerEvent('pointerdown',{bubbles:true,cancelable:true,button:0,buttons:1,pointerType:'mouse',isPrimary:true,ctrlKey:false}));
  }else control.click();
}
function sendPickerKey(doc,node,key){
  if(typeof doc.defaultView?.KeyboardEvent!=='function'||!node?.focus||!node?.dispatchEvent)return false;
  node.focus({preventScroll:true});
  if(doc.activeElement!==node)return false;
  node.dispatchEvent(new doc.defaultView.KeyboardEvent('keydown',{key,code:key,bubbles:true,cancelable:true}));
  return true;
}
let sharedReceipt=null;
function sharedVerified(doc,target){
  const controls=Array.from(doc.querySelectorAll(SHARED_PICKER)).filter(visible);
  const control=controls[0];
  return controls.length===1&&sharedReceipt?.control===control&&sameConfig(sharedReceipt.target,target)&&
    control.getAttribute('aria-expanded')==='false'&&sharedTriggerModel(control,target.model)&&readField('effort',control,target.effort)&&!pickerMenus(doc).length;
}
function sharedPickerStep(doc,target,state,now,fail){
  const matches=Array.from(doc.querySelectorAll(SHARED_PICKER)).filter(visible);
  if(matches.length!==1)return fail('Unified model control missing or ambiguous.');
  const control=matches[0],expanded=control.getAttribute('aria-expanded')==='true';
  const u=state.unified??(state.unified={stage:'initial',opens:0,modelClicked:false,effortClicked:false,closeCount:0});
  if(u.stage==='initial')sharedReceipt=null;
  const wait=(message,stage)=>{u.stage=stage;u.deadline=now+3000;return {done:false,message};};
  const waiting=message=>now>=u.deadline?fail(message+' (timed out).'):{done:false,message};
  if(u.stage==='closing'){
    if(!expanded&&!pickerMenus(doc).length){
      if(!sharedTriggerModel(control,target.model)||!readField('effort',control,target.effort)||!u.modelVerified)return fail('Closed picker did not verify the selected configuration.');
      sharedReceipt={control,target:{...target}};
      return {done:true,ok:true,message:target.model+' / '+target.effort+' verified; speed untouched.',focusReturn:doc.activeElement===control?control:null};
    }
    const roots=ownedPickerMenus(doc,control);
    if(roots.length!==1)return now>=u.deadline?fail('Picker closure could not be verified.'):{done:false,message:'Waiting for picker to close…'};
    const root=roots[0];
    if(pickerMenus(doc).some(m=>m!==root))return fail('Unexpected submenu during picker closure.');
    // Recheck the exact radio and effort while waiting. Never focus or
    // send keys to a menu item (it may be a non-focusable row).
    const matching=Array.from(root.querySelectorAll('[role="menuitemradio"]')).filter(visible).filter(e=>exactFieldLabel('model',e,target.model));
    if(matching.length!==1||matching[0].getAttribute('aria-checked')!=='true'||!readField('effort',control,target.effort))return fail('Model or reasoning changed before picker closed.');
    const group=matching[0].closest?.('[role="group"]')||root;
    if(Array.from(group.querySelectorAll('[role="menuitemradio"]')).filter(visible).filter(e=>e.getAttribute('aria-checked')==='true').length!==1)return fail('Model selection became ambiguous before picker closed.');
    if(!u.closeCount){
      u.closeCount=1;
      // Escape is a dismissal action on the verified menu itself. It
      // does not require focus and cannot select a menu item.
      if(typeof doc.defaultView?.KeyboardEvent==='function'&&typeof root.dispatchEvent==='function'){
        root.dispatchEvent(new doc.defaultView.KeyboardEvent('keydown',{key:'Escape',code:'Escape',bubbles:true,cancelable:true}));
        return {done:false,message:'Closing verified picker…'};
      }
      u.deadline=now;
    }
    if(now<u.deadline)return {done:false,message:'Waiting for verified picker to close…'};
    // If native dismissal is refused, allow the user to close it once.
    // No continuation, further selector actions, or ready receipt until
    // the original closed model + effort readback succeeds.
    return {done:false,message:'Model and reasoning selected. Close the picker (Esc) to finish verification. No continuation prepared.'};
  }
  if(!expanded){
    if(u.stage==='opening')return waiting('Waiting for unified picker (open '+u.opens+(state.keyboardOpen?', requested configuration':'')+')');
    if(u.stage==='effort-verifying'&&!readField('effort',control,target.effort))return waiting('Waiting for verified reasoning adjustment');
    if(u.stage==='model-verifying'&&!sharedTriggerModel(control,target.model))return waiting('Waiting for verified model label');
    if(!['initial','model-verifying','effort-verifying'].includes(u.stage))return fail('Unified picker closed unexpectedly.');
    if(pickerMenus(doc).length||!allowedFocus(doc,control,state.focusReturn)&&doc.activeElement!==u.lastAction)return fail('Another menu or control is active.');
    if(u.opens>=4)return fail('Unified picker reopen limit reached.');
    u.opens++;u.control=control;
    // Requested configurations and reopen paths use the native menu-button keyboard action.
    // The first ordinary baseline opening retains the live-proven pointer path.
    if(state.keyboardOpen||u.opens>1){
      if(!sendPickerKey(doc,control,'Enter'))return fail('Could not focus unified picker for opening.');
    }else{
      openPicker(doc,control);
    }
    return wait('Opening unified model picker…','opening');
  }
  if(u.control&&u.control!==control&&u.stage!=='model-verifying')return fail('Unified picker trigger changed.');
  if(!u.control)u.control=control;
  const roots=ownedPickerMenus(doc,control);
  if(roots.length!==1){
    if(u.stage==='opening')return waiting('Waiting for owned unified menu');
    return fail('Unified menu ownership not verified.');
  }
  const root=roots[0],rows=Array.from(root.querySelectorAll('[role="menuitemradio"]')).filter(visible);
  const modelRows=rows.filter(e=>exactFieldLabel('model',e,target.model));
  if(modelRows.length!==1)return fail('Explicit model radio option missing or ambiguous: '+target.model+'.');
  const modelRow=modelRows[0];
  // The observed menu has one model radio group, including Default. Never
  // treat the trigger's rendered model name as proof of fixed selection.
  const group=modelRow.closest?.('[role="group"]')||root;
  const radios=Array.from(group.querySelectorAll('[role="menuitemradio"]')).filter(visible);
  const checked=radios.filter(e=>e.getAttribute('aria-checked')==='true');
  const fixed=checked.length===1&&checked[0]===modelRow;
  if(!fixed){
    if(u.modelClicked)return waiting('Waiting for explicit model radio confirmation');
    if(checked.length!==1||modelRow.getAttribute('aria-checked')!=='false'||pickerMenus(doc).length!==1)return fail('Model radio selection state ambiguous.');
    u.modelClicked=true;u.lastAction=modelRow;modelRow.click();
    return wait('Selecting explicit '+target.model+'…','model-verifying');
  }
  u.modelVerified=true;u.control=control;
  const effort=norm(control.getAttribute('data-selected-reasoning-effort'));
  if(!readField('effort',control,target.effort)){
    const sliders=Array.from(root.querySelectorAll('[role="slider"]')).filter(visible);
    if(sliders.length!==1||pickerMenus(doc).length!==1)return fail('Reasoning slider missing or ambiguous.');
    const slider=sliders[0],lo=Number(slider.getAttribute('aria-valuemin')),hi=Number(slider.getAttribute('aria-valuemax')),v=Number(slider.getAttribute('aria-valuenow'));
    if(slider.getAttribute('aria-orientation')!=='horizontal'||['aria-valuemin','aria-valuemax','aria-valuenow'].some(k=>slider.getAttribute(k)===null)||![lo,hi,v].every(Number.isInteger)||lo>=hi||v<lo||v>hi)return fail('Native reasoning slider evidence is invalid.');
    if(u.effortClicked){
      if(effort===u.previousEffort||v===u.previousValue)return waiting('Waiting for reasoning adjustment');
      if(Math.sign(v-u.previousValue)!==u.directionSign)return fail('Unexpected reasoning slider direction.');
      u.effortClicked=false;
    }
    // Max is the right endpoint. Read the selected effort after each key
    // before advancing again. The UI may use extra_high or xhigh for Extra High.
    const order=['low','medium','high','extra high','max'];
    const canonical=x=>({'light':'low','extra_high':'extra high','extra-high':'extra high','xhigh':'extra high'}[x]||x);
    const current=order.indexOf(canonical(effort)),desired=order.indexOf(target.effort.toLowerCase());
    const direction=target.effort==='Max'?'ArrowRight':current<0||desired<0||current===desired?null:current<desired?'ArrowRight':'ArrowLeft';
    if(!direction||(direction==='ArrowRight'&&v===hi)||(direction==='ArrowLeft'&&v===lo))return fail('Requested reasoning level could not be verified at slider position '+v+'.');
    u.effortClicked=true;u.previousEffort=effort;u.previousValue=v;u.directionSign=direction==='ArrowRight'?1:-1;u.lastAction=slider;
    if(!sendPickerKey(doc,slider,direction))return fail('Reasoning slider focus or keyboard event unavailable.');
    return wait('Verifying exact '+target.effort+' reasoning…','effort-verifying');
  }
  // Model and effort are verified. Never navigate a submenu or interact
  // with speed controls. The user's speed setting is left untouched.
  u.stage='closing';u.deadline=now+3000;u.closeCount=0;
  return {done:false,message:'Model and reasoning verified; closing picker…'};
}
function configVerified(doc,target){
  try{return validConfig(target)&&(sharedVerified(doc,target)||['model','effort'].every(field=>{
    const controls=findField(doc,field);return controls.length===1&&controls[0].getAttribute('aria-expanded')!=='true'&&readField(field,controls[0],target[field]);
  })&&!Array.from(doc.querySelectorAll('[role="menu"],[role="listbox"]')).some(visible));}catch{return false;}
}
// A bounded, one-action-at-a-time adapter. No keyboard slider guessing,
// fallback to Default, unscoped clicks or inferred speed.
function configurationStep(doc,target,state,now){
  const fail=message=>{captureSelectorDiagnostic(doc,message);return {done:true,ok:false,message:message+' Copy selector diagnostic; no continuation prepared.'};};
  if(!validConfig(target))return fail('Configuration prohibited.');
  if(!state.target)state.target={...target};
  if(!sameConfig(state.target,target))return fail('Configuration changed during selection.');
  try{
    const fields=['model','effort'];
    if(state.index===undefined)state.index=0;
    if(state.index===fields.length)return configVerified(doc,target)?{done:true,ok:true,message:target.model+' / '+target.effort+' verified; speed untouched.',focusReturn:state.focusReturn}:fail('Final configuration not verified.');
    const field=fields[state.index],value=target[field],controls=findField(doc,field);
    if(field==='model'&&(controls.length===0||state.unified))return sharedPickerStep(doc,target,state,now,fail);
    if(controls.length!==1)return fail(field+' control missing or ambiguous.');
    const control=controls[0],selected=readField(field,control,value),expanded=control.getAttribute('aria-expanded')==='true';
    const menus=()=>Array.from(doc.querySelectorAll('[role="menu"],[role="listbox"]')).filter(visible);
    if(selected&&!expanded&&!menus().length){
      if(state.stage&&doc.activeElement===control)state.focusReturn=control;
      state.index++;state.stage=null;state.control=null;
      return {done:false,message:'Verified '+field+': '+value+'.'};
    }
    if(!state.stage){
      if(expanded||menus().length||!allowedFocus(doc,control,state.focusReturn))return fail('Another menu or control is active.');
      if(!['menu','listbox','true'].includes(control.getAttribute('aria-haspopup')))return fail(field+' is not an identified native menu trigger.');
      state.control=control;state.stage='opening';state.deadline=now+3000;
      if(typeof doc.defaultView?.PointerEvent==='function'&&control.hasAttribute('aria-expanded')){
        control.dispatchEvent(new doc.defaultView.PointerEvent('pointerdown',{bubbles:true,cancelable:true,button:0,buttons:1,pointerType:'mouse',isPrimary:true,ctrlKey:false}));
      }else control.click();
      return {done:false,message:'Opening '+field+' selector…'};
    }
    // Never follow a replaced trigger into a different selection surface.
    if(control!==state.control)return fail(field+' trigger changed.');
    captureSelectorDiagnostic(doc,field+' '+state.stage);
    if(now>=state.deadline)return fail(field+' could not be verified.');
    if(state.stage==='opening'){
      if(!expanded)return {done:false,message:'Waiting for '+field+' menu…'};
      const id=control.getAttribute('aria-controls'),linked=id?doc.getElementById(id):null;
      const list=linked&&visible(linked)?[linked]:menus().filter(e=>{
        const owner=e.getAttribute('aria-labelledby');return !!owner&&!!control.id&&owner.split(/\s+/).includes(control.id);
      });
      if(list.length!==1)return fail(field+' menu ownership not verified.');
      if(list[0].querySelector('[role="slider"],input[type="range"]'))return fail(field+' exposes an unlabeled slider; exact option selection required.');
      const options=Array.from(list[0].querySelectorAll('[role="menuitemradio"],[role="menuitem"],[role="option"]')).filter(visible);
      const matches=options.filter(e=>[e.getAttribute('aria-label'),e.getAttribute('title'),e.textContent].some(v=>fieldMatch(field,v,value)));
      if(matches.length!==1)return fail(field+' option missing or ambiguous: '+value+'.');
      state.stage='verifying';state.deadline=now+3000;
      if(matches[0].getAttribute('aria-checked')==='true'||matches[0].getAttribute('aria-selected')==='true')return fail(field+' option conflicts with trigger selection.');
      matches[0].click();
      return {done:false,message:'Verifying '+field+': '+value+'…'};
    }
    return {done:false,message:'Verifying '+field+'…'};
  }catch{return fail('Native selector unavailable.');}
}
// Configuration selection does not require an empty editor. Never modify
// an existing draft or attachment; draft insertion has its own strict checks.
function selectorComposerReady(doc){
  try{
    const editors=Array.from(doc.querySelectorAll('[contenteditable="true"][data-composer-markdown],#prompt-textarea[contenteditable="true"],[data-testid="prompt-textarea"][contenteditable="true"],[contenteditable="true"][role="textbox"]')).filter(e=>e.isContentEditable&&e.getClientRects().length&&e.closest('form'));
    if(editors.length!==1)return false;
    const e=editors[0],form=e.closest('form');
    return !form.querySelector('[data-testid*="upload-progress"],[aria-busy="true"]')&&form.getAttribute?.('aria-busy')!=='true';
  }catch{return false;}
}
function safeSelectionPhase(s){return ['idle','historical','finished'].includes(s);}

function formatCountdown(seconds) {
  const minutes = Math.floor(seconds/60);
  const tail = String(seconds%60).padStart(2,'0');
  return minutes < 60 ? minutes+':'+tail : Math.floor(minutes/60)+':'+String(minutes%60).padStart(2,'0')+':'+tail;
}
function waitDelay(line, defaultMinutes) {
  const seconds = parseWaitSeconds(line);
  return {seconds:seconds ?? defaultMinutes*60, source:seconds === null ? 'default' : 'agent'};
}
function signalState(phase, confidence, reason, title) {
  const prefixes = {idle:"⚪",submitted:"📤",generating:"⏳",verifying:"🔎",finished:null,interrupted:"🔌",failed:"⚠️",limit:"🛑",unknown:"❔"};
  if (!Object.prototype.hasOwnProperty.call(prefixes,phase)) return "unavailable";
  if (["interrupted","failed","limit","unknown"].includes(phase)) return phase;
  if (phase === "finished") {
    if (confidence !== "inferred") return "unavailable";
    if (!/^(✅|🔔)\s/u.test(title)) return "mismatch";
    return /^restored-/.test(reason || "") ? "historical" : phase;
  }
  if (!title.startsWith(prefixes[phase]+" ")) return "mismatch";
  if (phase !== "verifying" && confidence !== "observed") return "unavailable";
  return phase;
}

(() => {
  'use strict';
  if (window.top !== window.self) return;
  // Register before the site's global type-to-chat keyboard listeners.
  // A closed shadow root retargets events to its host, so the page may
  // mistake a focused settings input for a non-editable element.
  let keyboardHost=null, restoreHud=null, inspectLatest=null;
  const keyboardTypes=['keydown','keypress','keyup'];
  const guardKeyboard=e=>{
      if(keyboardHost&&e.composedPath().includes(keyboardHost)){
        // Do not preventDefault: native typing, selection, number arrows,
        // Tab navigation and keyboard activation must still work.
        e.stopImmediatePropagation();
      }
  };
  for(const type of keyboardTypes)window.addEventListener(type,guardKeyboard,true);
  function init(){
  if(!document.body||restoreHud||document.getElementById('chatgpt-auto-continue-v2')||document.getElementById('chatgpt-auto-continue-v1'))return;
  const EVENTS = {
    iteration: ['Iteration completed', false, false],
    ready: ['Manual action ready', true, false],
    milestone: ['Milestone reached', true, false],
    ALL_DONE: ['Project completed', true, true],
    QA_REQUIRED: ['QA required', true, true],
    INPUT_REQUIRED: ['Human input required', true, true],
    BLOCKED: ['Project blocked', true, true],
    WAITING: ['Waiting for dependency', true, false],
    CONTEXT_LIMIT: ['Context handoff required', true, true],
    interrupted: ['Connection interrupted', true, true],
    failed: ['Response failed', true, true],
    limit: ['Conversation limit', true, true],
    invalid: ['Uncertain state / invalid marker', true, true],
    selector: ['Model selection paused', true, false],
    budget: ['Manual follow-up limit reached', true, true],
    stopped: ['Manually stopped', false, false],
  };
  const legacyPrompt = "Continue executing the approved campaign of work. Identify the next unfinished task from the current conversation, roadmap, and persisted project state. Use the available tools and perform actual work now. Complete a meaningful batch, verify the results, and persist progress in the designated storage. Do not substitute planning, status reporting, or promises for execution. Investigate potential blockers before declaring them. Stop only when the approved scope is complete, human intervention is genuinely required, or an external dependency prevents further useful work. Follow the established status-marker protocol.";
  const defaultPrompt = "continue";
  const defaults = {max:30, delay:3, waitMinutes:3, prepareDraft:true, alerts:Object.fromEntries(Object.entries(EVENTS).map(([k,v])=>[k,[v[1],v[2]]]))};
  function load() {
    let old;
    try { old=GM_getValue('auto-continue-settings-v2', {}); } catch { old={}; }
    const bounded=(v,fallback,min,max)=>Number.isInteger(Number(v)) && Number(v)>=min && Number(v)<=max ? Number(v):fallback;
    return {max:bounded(old?.max,30,1,100),delay:bounded(old?.delay,3,1,60),waitMinutes:bounded(old?.waitMinutes,3,1,60),prepareDraft:old?.prepareDraft!==false,continuePrompt:typeof old?.continuePrompt==='string'&&old.continuePrompt.trim()&&old.continuePrompt.trim()!==legacyPrompt?old.continuePrompt.trim():defaultPrompt,
      alerts:Object.fromEntries(Object.entries(defaults.alerts).map(([k,v])=>[k,
        Array.isArray(old?.alerts?.[k]) ? [old.alerts[k][0]===true,old.alerts[k][1]===true]:v.slice()]))};
  }
  let cfg=load(), run=null, acquiring=false, audio=null, pending=false, killed=false;
  const armKey='chatgpt-auto-continue-armed-route-v2';
  let armedRoute=null, nextLockAttempt=0, explicitStart=false;
  try{armedRoute=sessionStorage.getItem(armKey)||null;}catch{}
  function setArmedRoute(value){armedRoute=value;try{if(value)sessionStorage.setItem(armKey,value);else sessionStorage.removeItem(armKey);}catch{}}
  const host=document.createElement('div');
  host.id='chatgpt-auto-continue-v2';
  if(document.getElementById(host.id)) return;
  const shadow=host.attachShadow({mode:'closed'});
  shadow.innerHTML='<style>:host{all:initial;position:fixed;right:12px;bottom:96px;z-index:2147483000;color-scheme:light dark;font:13px system-ui;color:CanvasText}section{background:Canvas;border:1px solid GrayText;border-radius:10px;padding:8px;max-width:min(330px,85vw);box-shadow:0 2px 12px #0003}button,input,textarea,select{font:inherit;color:inherit;background:Canvas;border:1px solid GrayText;border-radius:5px;padding:5px}button{cursor:pointer}button:disabled{cursor:default;opacity:.5}header{display:flex;gap:6px;align-items:center}strong{flex:1;cursor:grab;touch-action:none;user-select:none;white-space:nowrap}strong:active{cursor:grabbing}section.minimized #start,section.minimized #stop,section.minimized #toggle,section.minimized #status,section.minimized #settings,section.minimized #policy{display:none}#status{margin-top:6px;overflow-wrap:anywhere;max-width:320px}#settings{max-height:50vh;overflow:auto;margin-top:8px}label{display:flex;justify-content:space-between;gap:8px;margin:5px 0}input[type=number]{width:55px}table{border-collapse:collapse;width:100%;font-size:12px}td,th{padding:3px;text-align:left}td:not(:first-child),th:not(:first-child){text-align:center}small{display:block;margin-top:6px;opacity:.8}</style><section><header><strong id="drag" title="Drag to move HUD">Usage Guard v0.1.12</strong><button id="start">Arm</button><button id="stop" disabled>Stop</button><button id="toggle" aria-label="Settings">⚙</button><button id="minimize" title="Minimize HUD" aria-label="Minimize HUD" aria-expanded="true">−</button><button id="kill" title="Stop script and remove HUD; restore via Tampermonkey menu" aria-label="Kill script">×</button></header><div id="status" role="status" aria-live="polite">Idle</div><div id="policy" style="margin-top:6px"><small>Default: Luna · High · Speed unchanged</small><button id="baseline">Set baseline</button><button id="extraHigh">Extra High for next turn</button><small>Next-turn model and reasoning selected automatically from CONFIG.</small></div><div id="settings" hidden><label>Max manual follow-ups <input id="max" type="number" min="1" max="100"></label><label>Delay (seconds) <input id="delay" type="number" min="1" max="60"></label><label>Default wait (minutes) <input id="waitMinutes" type="number" min="1" max="60"></label><label>Prepare unsent continue draft <input id="prepareDraft" type="checkbox"></label><label for="continuePrompt">Continuation prompt</label><textarea id="continuePrompt" rows="7" style="box-sizing:border-box;width:100%;resize:vertical"></textarea><button id="resetPrompt">Reset prompt</button><table><thead><tr><th>Event</th><th>Desktop</th><th>Sound</th></tr></thead><tbody id="events"></tbody></table><small>Manual submission only. Draft preparation never overwrites existing content. Settings apply to the next run.</small></div></section>';
  const el=id=>shadow.getElementById(id);
  document.body.append(host);
  keyboardHost=host;
  // HUD placement is per browser tab, independent of run settings.
  const hudKey='chatgpt-auto-continue-hud-v2';
  let hud={};
  try{hud=JSON.parse(sessionStorage.getItem(hudKey)||'{}')||{};}catch{}
  function saveHud(){try{sessionStorage.setItem(hudKey,JSON.stringify(hud));}catch{}}
  function moveHud(x,y){
    const rect=host.getBoundingClientRect();
    const left=Math.max(0,Math.min(x,Math.max(0,window.innerWidth-rect.width)));
    const top=Math.max(0,Math.min(y,Math.max(0,window.innerHeight-rect.height)));
    Object.assign(host.style,{left:left+'px',top:top+'px',right:'auto',bottom:'auto'});
    hud.x=left;hud.y=top;
  }
  function clampHud(){
    const rect=host.getBoundingClientRect();
    moveHud(rect.left,rect.top);saveHud();
  }
  function setMinimized(value){
    hud.minimized=value;
    shadow.querySelector('section').classList.toggle('minimized',value);
    const button=el('minimize');
    button.textContent=value?'+':'−';
    button.title=value?'Restore HUD':'Minimize HUD';
    button.setAttribute('aria-label',button.title);
    button.setAttribute('aria-expanded',String(!value));
    clampHud();
  }
  if(Number.isFinite(hud.x)&&Number.isFinite(hud.y))moveHud(hud.x,hud.y);
  setMinimized(hud.minimized===true);
  restoreHud=()=>setMinimized(false);
  el('minimize').addEventListener('click',()=>setMinimized(!hud.minimized));
  el('kill').addEventListener('click',shutdown);
  const handle=el('drag');
  let drag=null;
  handle.addEventListener('pointerdown',e=>{
    if(e.button!==0||drag)return;
    const rect=host.getBoundingClientRect();
    drag={id:e.pointerId,dx:e.clientX-rect.left,dy:e.clientY-rect.top};
    handle.setPointerCapture(e.pointerId);
    e.preventDefault();
  });
  handle.addEventListener('pointermove',e=>{
    if(drag?.id===e.pointerId)moveHud(e.clientX-drag.dx,e.clientY-drag.dy);
  });
  const endDrag=e=>{if(drag?.id===e.pointerId){drag=null;saveHud();}};
  for(const type of ['pointerup','pointercancel','lostpointercapture'])handle.addEventListener(type,endDrag);
  window.addEventListener('resize',clampHud);
  const render=(msg)=>{el('status').textContent=msg;el('start').disabled=!!armedRoute||acquiring;el('stop').disabled=!armedRoute&&!acquiring;};
  const save=()=>{try{GM_setValue('auto-continue-settings-v2',cfg);}catch{render('Settings could not be saved; current tab only.');}};
  for(const key of ['max','delay','waitMinutes']){
    const input=el(key);input.value=cfg[key];
    input.addEventListener('change',()=>{
      const n=Number(input.value), lo=1,hi=key==='max'?100:60;
      if(Number.isInteger(n)&&n>=lo&&n<=hi){cfg[key]=n;save();}
      input.value=cfg[key];
    });
  }
  el('continuePrompt').value=cfg.continuePrompt;
  el('continuePrompt').addEventListener('change',()=>{cfg.continuePrompt=el('continuePrompt').value.trim()||defaultPrompt;el('continuePrompt').value=cfg.continuePrompt;save();});
  el('resetPrompt').addEventListener('click',()=>{cfg.continuePrompt=defaultPrompt;el('continuePrompt').value=defaultPrompt;save();});
  el('prepareDraft').checked=cfg.prepareDraft;
  el('prepareDraft').addEventListener('change',()=>{cfg.prepareDraft=el('prepareDraft').checked;save();});
  for(const [key,[name]] of Object.entries(EVENTS)){
    const tr=document.createElement('tr'), td=document.createElement('td');td.textContent=name;tr.append(td);
    for(let i=0;i<2;i++){
      const cell=document.createElement('td'),box=document.createElement('input');box.type='checkbox';box.checked=cfg.alerts[key][i];
      box.setAttribute('aria-label',name+(i===0?' desktop':' sound'));
      box.addEventListener('change',()=>{cfg.alerts[key][i]=box.checked;save();});cell.append(box);tr.append(cell);
    }
    el('events').append(tr);
  }
  el('toggle').addEventListener('click',()=>{el('settings').hidden=!el('settings').hidden;clampHud();});
  function notify(event,detail,settings){
    const flags=settings.alerts[event];if(!flags)return;
    if(flags[0])try{GM_notification({title:'Usage Guard: '+EVENTS[event][0],text:detail,timeout:8000});}catch{/* visible panel remains */}
    if(flags[1]&&audio?.state==='running')try{
      const o=audio.createOscillator(),g=audio.createGain(),now=audio.currentTime;
      o.frequency.value=event==='ALL_DONE'?660:440;g.gain.setValueAtTime(.045,now);g.gain.exponentialRampToValueAtTime(.001,now+.22);
      o.connect(g);g.connect(audio.destination);o.start(now);o.stop(now+.23);
    }catch{/* browser audio is best effort */}
  }
  function route(){
    const m=/\/c\/([a-z0-9-]+)\/?$/i.exec(location.pathname);
    return m?location.origin+location.pathname.replace(/\/$/,''):null;
  }
  function phase(){
    const d=document.documentElement.dataset;
    return signalState(d.chatSignalsState,d.chatSignalsConfidence,d.chatSignalsReason,document.title);
  }
  function resolveResponseBody(u,a,follows,shared,turnSelector){
    if(!u.marker||!a.marker||!a.wrapper)return null;
    const bodies=[...(a.wrapper.matches('[data-response-body]')?[a.wrapper]:[]),
      ...a.wrapper.querySelectorAll('[data-response-body]')];
    const eligible=bodies.filter(b=>
      b.closest(turnSelector)===a.wrapper.closest(turnSelector)&&
      follows(u.marker,b)&&
      !b.querySelector('[data-message-author-role="user"],[data-turn="user"],[data-conversation-role="user"]')&&
      (b.contains(a.marker)||a.marker.contains(b)||follows(a.marker,b)||b.querySelector('[data-dil-response]')));
    // Refuse to fall back to the role anchor if a modern body exists
    // but its ownership is ambiguous.
    if(bodies.length)return eligible.at(-1)||null;
    return shared?a.marker:a.wrapper;
  }
  function turns(){
    const main=document.querySelector('main');
    const turnSelector='[data-testid^="conversation-turn"],[data-turn-key]';
    const roleSelector=role=>'[data-message-author-role="'+role+'"],[data-turn="'+role+'"],[data-conversation-role="'+role+'"]'+(role==='assistant'?', [data-chatgpt-agent-turn-start]':'');
    function latest(role){
      const markers=Array.from(main?.querySelectorAll(roleSelector(role))||[]);
      const marker=markers.at(-1)||null;
      const wrapper=marker?.closest(turnSelector)||marker?.closest('article')||marker;
      const explicit=marker?.closest('[data-message-author-role="'+role+'"]')||marker;
      const id=explicit?.getAttribute('data-message-id')||marker?.getAttribute('data-message-id')||
        wrapper?.getAttribute('data-message-id')||wrapper?.getAttribute('data-turn-key')||
        wrapper?.getAttribute('data-testid')||null;
      return {marker:explicit,wrapper,id:wrapper&&id?role+':'+id:null};
    }
    const u=latest('user'),a=latest('assistant');
    // A conversation-turn wrapper may contain both roles. Compare their
    // actual role markers rather than collapsing both into that wrapper.
    const follows=(first,second)=>!!(first&&second&&first!==second&&
      !first.contains(second)&&!second.contains(first)&&
      (first.compareDocumentPosition(second)&Node.DOCUMENT_POSITION_FOLLOWING)&&
      !(first.compareDocumentPosition(second)&Node.DOCUMENT_POSITION_DISCONNECTED));
    const after=follows(u.marker,a.marker);
    const shared=!!(u.wrapper&&a.wrapper&&
      (u.wrapper===a.wrapper||u.wrapper.contains(a.wrapper)||a.wrapper.contains(u.wrapper)));
    // Current renderer places the response body beside the role anchor,
    // inside the same turn-key wrapper. Resolve that body structurally.
    const assistant=resolveResponseBody(u,a,follows,shared,turnSelector);
    return {user:u.marker,assistant,uid:u.id,aid:a.id,after,
      ordering:!u.marker||!a.marker?'role missing':shared?'shared wrapper':'separate wrappers'};
  }
  inspectLatest=()=>{
    let tail=[];
    const t=turns();
    const result=marker(t.assistant,details=>{tail=details;});
    return JSON.stringify({version:'0.1.11',status:result.status,config:result.config,configIssue:result.configIssue,reasoning:result.reasoning,reason:result.reason,tail},null,2);
  };
  function freshPair(t,r){
    return !!(t.uid&&t.aid&&t.after&&t.uid!==r.priorUser&&t.aid!==r.priorAssistant);
  }
  function terminalEvidence(r,reason){
    return reason==='fresh-assistant-terminal-action'||
      (reason==='finished-viewed'&&(r.sawGeneration||r.sawSubmission));
  }
  function renderedChildren(node){
    const assigned=node.nodeType===1&&node.tagName==='SLOT'?node.assignedNodes({flatten:true}):[];
    return assigned.length?assigned:node.shadowRoot?node.shadowRoot.childNodes:node.childNodes;
  }
  function isAttachmentCard(node){
    // Known file widgets and actual local file-download links are not prose.
    if(node.matches('[data-testid="file-card"],[data-testid="attachment-card"],[data-testid="file-attachment"],[data-testid="file-download-card"],[data-d-component="file"],[data-d-component="file-card"],[data-d-component="file-attachment"],[data-d-component="file-download"]'))return true;
    if(node.tagName==='A'){
      const href=node.getAttribute('href')||'';
      if(/^sandbox:\/mnt\/data\//i.test(href)||
        /^(?:https:\/\/(?:www\.)?chatgpt\.com)?\/backend-api\/(?:estuary\/content|files\/[^/?#]+\/(?:content|download))(?:[/?#]|$)/i.test(href))return true;
    }
    if(!['DIV','A','SPAN'].includes(node.tagName)&&!node.shadowRoot)return false;
    // Inspect rendered descendants, including open shadow roots and slots.
    // Require a two-label file widget, not an arbitrary suffix of response text.
    const labels=[], labelNodes=[], names=[];
    let icon=false,truncation=false,nonCard=false;
    function collect(n,parent=null){
      if(nonCard)return;
      if(n.nodeType===3){
        const t=(n.nodeValue||'').trim();
        if(t){labels.push(t);labelNodes.push(parent);}
        if(labels.length>2||t.includes('[['))nonCard=true;
        return;
      }
      if(n.nodeType!==1&&n.nodeType!==11)return;
      if(n.nodeType===1){
        if(n.matches('svg,img')){icon=true;return;}
        if(n.matches('[hidden],[aria-hidden="true"],script,style,template'))return;
        if(n.matches('p,pre,code,blockquote,li,ul,ol,table,h1,h2,h3,h4,h5,h6')){nonCard=true;return;}
        const cls=n.getAttribute('class')||'';
        if(/(?:^|\s)(?:truncate|text-ellipsis|overflow-ellipsis|line-clamp-1)(?:\s|$)/.test(cls))truncation=true;
        for(const key of ['title','download','aria-label']){
          const value=n.getAttribute(key);
          if(value)names.push(value.trim());
        }
      }
      for(const child of renderedChildren(n))collect(child,n.nodeType===1?n:parent);
    }
    collect(node);
    if(nonCard||labels.length!==2)return false;
    const filename=labels[0],type=labels[1].toUpperCase();
    const types={PDF:['PDF'],DOC:['DOC','WORD'],DOCX:['DOCX','WORD'],XLS:['XLS','EXCEL'],XLSX:['XLSX','EXCEL'],PPT:['PPT','POWERPOINT'],PPTX:['PPTX','POWERPOINT'],TXT:['TXT','TEXT'],CSV:['CSV'],ZIP:['ZIP'],PNG:['PNG','IMAGE'],JPG:['JPG','JPEG','IMAGE'],JPEG:['JPG','JPEG','IMAGE'],WEBP:['WEBP','IMAGE'],GIF:['GIF','IMAGE'],JSON:['JSON'],MD:['MD','MARKDOWN']};
    const matchesType=value=>{
      const ext=/\.([a-z0-9]{1,8})$/i.exec(value)?.[1]?.toUpperCase();
      return !!(ext&&Object.prototype.hasOwnProperty.call(types,ext)&&types[ext].includes(type));
    };
    if(!Object.values(types).some(values=>values.includes(type)))return false;
    const shortened=/(?:\.{3}|…)$/u.test(filename);
    const stem=filename.replace(/(?:\.{3}|…)$/u,'');
    const plausible=stem.length>=8&&/[_-]/.test(stem)&&/^[\p{L}\p{N}_. ()-]+$/u.test(stem);
    const fullName=names.some(value=>matchesType(value)&&(value===filename||(shortened&&value.startsWith(stem))));
    // CSS-truncated or literally ellipsized labels are accepted only with
    // separate widget evidence, and a file-like stem or matching full name.
    // Live file cards can expose two sibling label spans without a discoverable
    // icon or truncation class (the icon may be CSS-rendered). The matching
    // filename/type pair is sufficient only in this narrow non-prose shape.
    const spanPair=node.tagName==='DIV'&&labelNodes.length===2&&
      labelNodes[0]!==labelNodes[1]&&labelNodes.every(n=>n?.tagName==='SPAN');
    return (icon||truncation||fullName||spanPair)&&
      (matchesType(filename)||fullName||(shortened&&plausible&&(icon||truncation||spanPair)));
  }
  // Match the actual attachment label subtree seen in the live renderer:
  // flex span -> two truncate spans, the first carrying the full filename
  // and a title, the second containing a nested span for the file type.
  // Use only already-visible text runs, not a separate traversal that can
  // accidentally count hidden descendants or controls.
  function isRenderedFileTail(tail,parts,paths){
    const has=(node,cls)=>(node?.getAttribute('class')||'').split(/\s+/).includes(cls);
    const span=(node,cls)=>node?.tagName==='SPAN'&&(!cls||has(node,cls));
    const types={PDF:['PDF'],DOC:['DOC','WORD'],DOCX:['DOCX','WORD'],XLS:['XLS','EXCEL'],XLSX:['XLSX','EXCEL'],PPT:['PPT','POWERPOINT'],PPTX:['PPTX','POWERPOINT'],TXT:['TXT','TEXT'],CSV:['CSV'],ZIP:['ZIP'],PNG:['PNG','IMAGE'],JPG:['JPG','JPEG','IMAGE'],JPEG:['JPG','JPEG','IMAGE'],WEBP:['WEBP','IMAGE'],GIF:['GIF','IMAGE'],JSON:['JSON'],MD:['MD','MARKDOWN']};
    if(!tail.length||tail.length%2)return false;
    for(let i=0;i<tail.length;i+=2){
      const a=tail[i],b=tail[i+1],ap=a.path,bp=b.path;
      const name=ap.at(-1),type=bp.at(-2),group=ap.at(-2);
      if(!span(name,'truncate')||!name.hasAttribute('title')||
        !span(type,'truncate')||type.hasAttribute('title')||
        !span(bp.at(-1))||!span(group,'flex')||bp.at(-3)!==group||
        name===type||!span(ap.at(-3),'items-center')||bp.at(-4)!==ap.at(-3)||
        !ap.slice(0,-3).some(n=>n.tagName==='DIV'&&has(n,'flex')&&has(n,'overflow-hidden')))return false;
      const filename=a.value.trim(),ext=/\.([a-z0-9]{1,8})$/i.exec(filename)?.[1]?.toUpperCase();
      if(!ext||!Object.prototype.hasOwnProperty.call(types,ext)||!types[ext].includes(b.value.trim().toUpperCase())||filename.includes('[['))return false;
      // Ensure the common group contains exactly these two visible runs.
      const members=parts.flatMap((value,index)=>value.trim()&&paths[index].includes(group)?[index]:[]);
      if(members.length!==2||members[0]!==a.index||members[1]!==b.index)return false;
    }
    return true;
  }
  function marker(assistant,inspect=null){
    const invalid=reason=>({status:null,milestone:false,reason});
    if(!assistant)return invalid('response body not resolved');
    // Inspect only the resolved current assistant body, including text
    // rendered beside an empty response root or inside an open shadow root.
    // Never infer a marker from the whole conversation or a clipboard export.
    const parts=[], origins=[], paths=[], candidates=[];
    const excluded='pre,code,blockquote,li,ul,ol,table,button,[role="button"],[contenteditable="true"],a,strong,b,em,i,del,s,mark,h1,h2,h3,h4,h5,h6';
    const ignored='button,[role="button"],input,textarea,select,script,style,template,svg,[hidden],[aria-hidden="true"]';
    function plain(el){
      // A marker block may contain neutral inline text runs, but not
      // formatting, links, line breaks, or other nested content blocks.
      return Array.from(el.childNodes).every(n=>
        n.nodeType===3||n.nodeType===8||
        (n.nodeType===1&&n.tagName==='SPAN'&&!n.matches(excluded)&&
          !n.hasAttribute('role')&&
          (!n.hasAttribute('data-d-component')||n.getAttribute('data-d-component')==='text')&&plain(n)));
    }
    function walk(node,blocked=false,parent=null,ancestors=[]){
      if(node.nodeType===3){parts.push(node.nodeValue||'');origins.push(parent);paths.push(ancestors);return;}
      if(node.nodeType!==1&&node.nodeType!==11)return;
      const element=node.nodeType===1;
      let display='';
      if(element){
        if(node.matches(ignored)||isAttachmentCard(node))return;
        const style=getComputedStyle(node);
        display=style.display;
        if(display==='none'||style.visibility==='hidden'||style.visibility==='collapse')return;
        blocked=blocked||node.matches(excluded);
      }
      const start=parts.length;
      // Shadow hosts may have no light-DOM children. Traverse the rendered
      // tree, not both copies. Follow assigned slot nodes where available.
      for(const child of renderedChildren(node))walk(child,blocked,element?node:parent,element?[...ancestors,node]:ancestors);
      const end=parts.length;
      const block=element&&(node.tagName==='P'||node.tagName==='DIV'||
        (node.tagName==='SPAN'&&['block','flow-root'].includes(display)));
      if(!blocked&&block&&end>start&&!node.shadowRoot&&plain(node)){
        const value=parts.slice(start,end).join('').trim();
        const status=parseStatus(value);
        const reasoning=parseReasoning(value),config=parseConfig(value);
        if(status||reasoning||config||/^\[\[(?:REASONING|CONFIG)\b/.test(value)||value==='[[MILESTONE]]')candidates.push({start,end,status,reasoning,config,raw:value});
      }
    }
    walk(assistant);
    const detail='text runs '+parts.length+', marker blocks '+candidates.length;
    const statuses=candidates.filter(c=>c.status);
    // Nested neutral wrappers may describe the same text range, not two
    // separate markers. Distinct ranges remain ambiguous and fail closed.
    const unique=Array.from(new Map(statuses.map(c=>[c.start+':'+c.end,c])).values());
    if(unique.length>1)return invalid('multiple terminal markers; '+detail);
    const last=unique[0];
    if(!last)return invalid('no standalone status block; '+detail);
    if(parts.slice(last.end).join('').trim()){
      // Show only structure, never document names or response text.
      const tail=parts.slice(last.end).map((value,i)=>({value,node:origins[last.end+i],path:paths[last.end+i],index:last.end+i})).filter(x=>x.value.trim());
      if(!isRenderedFileTail(tail,parts,paths)){
      if(inspect)inspect(tail.slice(0,12).map(({value,path})=>({length:value.trim().length,extension:/\.([a-z0-9]{1,8})$/i.exec(value.trim())?.[1]||null,ellipsis:/(?:\.{3}|…)$/.test(value.trim()),typeLabel:/^(PDF|DOCX?|XLSX?|PPTX?|TXT|CSV|ZIP|PNG|JPEG|JPG|WEBP|GIF|JSON|MD|TEXT|WORD|EXCEL|POWERPOINT|IMAGE)$/i.test(value.trim()),path:path.slice(-8).map(n=>({tag:n.tagName.toLowerCase(),role:n.getAttribute('role'),testId:n.getAttribute('data-testid')?.replace(/[0-9a-f]{8,}/gi,'#')||null,component:n.getAttribute('data-d-component'),classes:(n.getAttribute('class')||'').split(/\s+/).filter(c=>/^(?:truncate|text-ellipsis|overflow-hidden|flex|inline-flex|grid|block|items-center|cursor-pointer|line-clamp-1|whitespace-nowrap)$/.test(c)),hasTitle:n.hasAttribute('title'),hasHref:n.hasAttribute('href')}))})));
      const signature=tail.slice(0,6).map(({node})=>{
        if(!node)return '?';
        const kind=node.getAttribute('data-d-component')||node.getAttribute('data-testid')||'';
        const safe=/^[a-z][a-z-]{0,39}$/i.test(kind)?':'+kind:'';
        return node.tagName.toLowerCase()+safe;
      }).join(',');
      return invalid('status block is not final; '+detail+'; trailing runs '+tail.length+' ['+signature+']');
      }
    }
    const milestone=candidates.some(c=>c.raw==='[[MILESTONE]]'&&c.end<=last.start&&
      !parts.slice(c.end,last.start).join('').trim());
    const tags=Array.from(new Map(candidates.filter(c=>/^\[\[REASONING\b/.test(c.raw)).map(c=>[c.start+':'+c.end,c])).values());
    const configTags=Array.from(new Map(candidates.filter(c=>/^\[\[CONFIG\b/.test(c.raw)).map(c=>[c.start+':'+c.end,c])).values());
    let reasoning=null,config=null,configIssue=null;
    if(tags.length&&!configTags.length){
      const tag=tags[0];
      if(tags.length!==1||!tag.reasoning||tag.end>last.start)return invalid('invalid or conflicting reasoning tag; '+detail);
      const gap=parts.slice(tag.end,last.start).join('').trim();
      if(gap&&!(milestone&&gap==='[[MILESTONE]]'))return invalid('reasoning tag not in footer; '+detail);
      reasoning=tag.reasoning;
    }
    if(configTags.length){
      const tag=configTags[0];
      const gap=tag.end<=last.start?parts.slice(tag.end,last.start).join('').trim():'invalid';
      if(configTags.length===1&&!tags.length&&tag.config&&tag.end<=last.start&&(!gap||(milestone&&gap==='[[MILESTONE]]')))config=tag.config;
      else configIssue='unrecognized or conflicting CONFIG; using baseline';
    }
    // Old reasoning-only footers are retained for compatibility, but never
    // select a nonbaseline configuration without a complete model/effort pair.
    return {status:last.status,raw:last.raw,milestone,reasoning,config,configIssue,reason:'recognized'};
  }
  // This is the sole composer-write path. It inserts a literal draft once,
  // never triggers a send control, form submission, or keyboard event.
  function prepareDraft(doc,prompt,focusReturn=null){
    try{
      const selector='[contenteditable="true"][data-composer-markdown],#prompt-textarea[contenteditable="true"],[data-testid="prompt-textarea"][contenteditable="true"],[contenteditable="true"][role="textbox"]';
      const editors=Array.from(doc.querySelectorAll(selector)).filter(e=>e.isContentEditable&&e.getClientRects().length&&e.closest('form'));
      if(editors.length!==1)return 'Composer unavailable; type manually.';
      const input=editors[0],form=input.closest('form');
      if(input.textContent.trim()||input.querySelector('img,[contenteditable="false"]'))return 'Existing draft preserved.';
      if(form.querySelector('[data-testid*="attachment-preview"],[data-testid*="attachment-chip"],[data-testid*="file-preview"],[data-testid*="upload-progress"],[data-composer-attachment],[aria-busy="true"]')||
         Array.from(form.querySelectorAll('input[type="file"]')).some(e=>e.files?.length))return 'Attachment or busy composer preserved.';
      const active=doc.activeElement;
      if(active&&active!==doc.body&&active!==doc.documentElement&&active!==input&&active!==focusReturn)return 'Other control focused; type manually.';
      input.focus({preventScroll:true});
      if(doc.activeElement!==input)return 'Could not focus composer; type manually.';
      if(input.textContent.trim()||input.querySelector('img,[contenteditable="false"]'))return 'Existing draft preserved.';
      doc.execCommand('insertText',false,prompt);
      return input.textContent.trim()===prompt?'Draft prepared — review and send manually.':'Draft insertion unconfirmed; review composer.';
    }catch{return 'Draft preparation unavailable; review composer.';}
  }
  // Arming is user intent; a run is only the current route's lock and observation state.
  function detach(){
    const r=run;run=null;acquiring=false;requestToken++;
    r?.release?.();
  }
  function stop(){
    const r=run;setArmedRoute(null);explicitStart=false;detach();
    if(r)notify('stopped','Usage Guard stopped.',r.settings);
    render(debtRoute?'Stopped — baseline restoration pending. Re-arm the original conversation to restore.':'Manually stopped: Usage Guard stopped.');
  }
  function hold(r,event,detail){
    const key=event+': '+detail;
    if(r.holdKey!==key){if(r.holdEvent!==event)notify(event,detail,r.settings);r.holdEvent=event;r.holdKey=key;render('Armed — '+(EVENTS[event]?.[0]||event)+': '+detail);}
  }
  function pause(r,event,detail,t,requiresBaseline=false){
    // Never reuse the response that triggered a pause. A new manual user
    // turn is required, even when the old terminal marker remains visible.
    r.step='paused';r.priorUser=t?.uid||r.activeUser||r.priorUser;
    r.priorAssistant=t?.aid||r.completion?.aid||r.priorAssistant;
    r.activeUser=null;r.acceptExistingAssistant=false;
    r.sawGeneration=false;r.sawSubmission=false;r.freshnessSince=0;
    r.completion=null;r.until=0;r.markerRetryAt=0;r.expectedMarker=null;r.expectedMarkerRaw=null;r.expectedConfig=null;r.selectionAttempt=null;r.nextSelection=null;
    r.waitSource=null;r.lastCountdown=null;r.mismatchAt=0;r.deadline=Infinity;
    r.pauseEvent=event;r.pauseDetail=detail+(requiresBaseline?'':' Monitoring resumes on a new manual turn.');
    hold(r,event,r.pauseDetail);
  }
  // One-turn restoration obligation survives reloads; a request never does.
  const debtKey='chatgpt-auto-continue-v2-restore-route';
  let debtRoute=null;
  try{debtRoute=sessionStorage.getItem(debtKey)||null;}catch{}
  function setDebt(value){
    try{
      if(value)sessionStorage.setItem(debtKey,value);else sessionStorage.removeItem(debtKey);
      debtRoute=sessionStorage.getItem(debtKey)||null;
      return debtRoute===value;
    }catch{return false;}
  }
  function startConfig(r,target,kind,t,userInitiated=false){
    if(!validConfig(target))return false;
    r.policyJob={target:{...target},kind,uid:t.uid,aid:t.aid,attempt:{...(userInitiated?{focusReturn:host}:{})}};
    r.policyBlocked=false;
    return true;
  }
  function beginNextSelection(r,target,t){
    if(!validConfig(target))return false;
    if(sameConfig(target,BASELINE))return true;
    // Persist restoration before selecting any nonbaseline configuration.
    if(debtRoute&&debtRoute!==r.route||!setDebt(r.route))return false;
    r.override={phase:'selecting',target:{...target},beforeUid:t.uid,beforeAid:t.aid};
    return true;
  }
  function finishNextSelection(r,target,t){
    if(sameConfig(target,BASELINE)){
      r.override=null;
      return debtRoute!==r.route||setDebt(null);
    }
    if(!r.override||r.override.phase!=='selecting'||!sameConfig(r.override.target,target)||r.override.beforeUid!==t.uid||r.override.beforeAid!==t.aid)return false;
    r.override.phase='awaiting';
    return true;
  }
  function blockPolicy(r,message){
    r.policyJob=null;r.policyBlocked=true;r.override=null;
    pause(r,'selector',message+' Close any open picker. Set baseline retries now; a new completed turn also retries.',turns(),true);
  }
  function runPolicy(r,s,t,now){
    // No action while the app reports a non-idle or uncertain state.
    if(['awaiting','selecting'].includes(r.override?.phase)&&t.uid&&t.uid!==r.override.beforeUid){
      r.override.phase='inFlight';r.override.uid=t.uid;
    }
    if(r.override?.phase==='inFlight'&&((s==='finished'&&t.after&&t.aid&&t.aid!==r.override.beforeAid)||(s==='idle'&&document.documentElement.dataset.chatSignalsReason==='manual-cancel'))){
      // Restore immediately on completion/cancellation, even on terminal markers.
      r.override=null;r.initialPending=false;
      startConfig(r,BASELINE,'restore',t);
    }
    if(r.policyJob){
      const job=r.policyJob;
      if(!safeSelectionPhase(s))return true;
      if(t.uid!==job.uid||t.aid!==job.aid){
        if(job.attempt.target){blockPolicy(r,'Turn changed during selector transaction.');return true;}
        // A baseline job that has not touched the picker can follow the new turn.
        job.uid=t.uid;job.aid=t.aid;
      }
      if(!selectorComposerReady(document)){render('Armed — waiting for composer to become available. Draft and attachments preserved.');return true;}
      const result=configurationStep(document,job.target,job.attempt,now);
      if(!result.done){render(result.message);return true;}
      if(!result.ok){blockPolicy(r,result.message);return true;}
      if(job.kind==='manual-next'){
        if(!finishNextSelection(r,job.target,t)){blockPolicy(r,'Could not verify manual next-turn restoration record.');return true;}
        r.policyJob=null;r.initialPending=false;
        render('Extra High verified for the next turn. Luna High will be restored after it.');
        return true;
      }
      r.policyJob=null;
      r.initialPending=false;
      r.override=null;
      if(debtRoute===r.route&&!setDebt(null)){blockPolicy(r,'Baseline verified, but restore record could not be cleared.');return true;}
      render('Baseline ready — '+result.message+' Manually send the next message, or wait for continuation.');
      return true;
    }
    if(r.policyBlocked){
      // Do not retry a failed transaction on the same response. A new
      // reliably completed manual turn gets one independent attempt.
      if(r.priorUser&&t.uid&&t.uid!==r.priorUser){
        if(s==='submitted')r.sawSubmission=true;
        if(s==='generating')r.sawGeneration=true;
        if(s==='finished'&&freshPair(t,r)&&terminalEvidence(r,document.documentElement.dataset.chatSignalsReason)){
          r.policyBlocked=false;r.initialPending=true;
        }else return true;
      }else return true;
    }
    if(!r.override&&(r.initialPending||debtRoute===r.route)&&safeSelectionPhase(s)){
      startConfig(r,BASELINE,debtRoute===r.route?'restore':'initial',t,r.initialPending&&r.startedHere);
      return true;
    }
    return false;
  }
  function manualBaseline(){
    const r=run,s=phase(),t=turns();
    if(!r||route()!==r.route||!safeSelectionPhase(s)||!t.uid||r.policyJob||
      !['armed','paused','ready','settling','delay'].includes(r.step)){
      render('Baseline unavailable: arm this conversation and wait for a completed turn.');return;
    }
    if(r.override||['settling','delay'].includes(r.step))pause(r,'stopped','Next-turn request cancelled.',t);
    r.override=null;
    startConfig(r,BASELINE,'restore',t,true);schedule();
  }
  el('baseline').addEventListener('click',manualBaseline);
  function manualExtraHigh(){
    const r=run,s=phase(),t=turns();
    if(!r||route()!==r.route||!safeSelectionPhase(s)||!t.uid||r.policyJob||r.policyBlocked||r.override||debtRoute||
      !['armed','paused','ready'].includes(r.step)){
      render('Extra High unavailable: wait for an idle armed conversation with baseline restored.');return;
    }
    pause(r,'stopped','Manual Extra High requested for one turn.',t);
    if(!beginNextSelection(r,MANUAL_EXTRA_HIGH,t)){blockPolicy(r,'Could not record Extra High restoration obligation.');return;}
    startConfig(r,MANUAL_EXTRA_HIGH,'manual-next',t,true);
    r.policyJob.attempt.keyboardOpen=true;
    schedule();
  }
  el('extraHigh').addEventListener('click',manualExtraHigh);

  function begin(lockRoute,release){
    if(route()!==lockRoute||armedRoute!==lockRoute){release();acquiring=false;return;}
    const t=turns(),s=phase(),d=document.documentElement.dataset;
    const restored=/^restored-/.test(d.chatSignalsReason||'');
    const active=explicitStart&&!restored&&['generating','submitted','verifying'].includes(s);
    const startedHere=explicitStart;explicitStart=false;
    // On reload or returning to the route, treat the visible turn as
    // history. No reminder/draft may be produced from it.
    run={route:lockRoute,release,startedHere,initialPending:true,policyJob:null,policyBlocked:false,override:null,settings:JSON.parse(JSON.stringify(cfg)),count:0,
      step:active?'active':'armed',
      sawGeneration:active&&s==='generating',sawSubmission:active&&s==='submitted',priorUser:t.uid,priorAssistant:t.aid,
      activeUser:active&&['generating','verifying'].includes(s)?t.uid:null,
      acceptExistingAssistant:active&&['generating','verifying'].includes(s)&&t.after,deadline:Infinity,
      completion:null,until:0,mismatchAt:0,expectedMarker:null,expectedMarkerRaw:null,waitSource:null,lastCountdown:null,holdKey:null};
    acquiring=false;render(active?'Watching current response.':'Armed — manually send the next message.');
    schedule();
  }
  let requestToken=0;
  function acquire(){
    if(killed||run||acquiring||!armedRoute||route()!==armedRoute||Date.now()<nextLockAttempt)return;
    nextLockAttempt=Date.now()+5000;
    if(!navigator.locks?.request){render('Armed — Web Locks unavailable; monitoring suspended.');return;}
    const r=armedRoute;
    acquiring=true;render('Armed — acquiring conversation lock…');
    const token=++requestToken;
    navigator.locks.request('chatgpt-auto-continue:'+r,{ifAvailable:true},async lock=>{
      if(token!==requestToken)return;
      if(!lock){acquiring=false;render('Armed — another tab holds this conversation lock; waiting.');return;}
      await new Promise(resolve=>{
        try{begin(r,resolve);}catch{acquiring=false;run=null;resolve();render('Armed — unable to initialize monitoring; retrying.');}
      });
    }).catch(()=>{if(token===requestToken){detach();render('Armed — conversation lock failed; retrying.');}});
  }
  el('start').addEventListener('click',()=>{
    if(killed||armedRoute||acquiring)return;
    const r=route();
    if(!r){render('Open an existing conversation first.');return;}
    if(debtRoute&&debtRoute!==r){render('An override has an unresolved baseline restore in another conversation. Return there and arm first.');return;}
    try{audio??=new AudioContext();audio.resume().catch(()=>{});}catch{/* audio optional */}
    setArmedRoute(r);explicitStart=true;nextLockAttempt=0;acquire();
  });
  el('stop').addEventListener('click',stop);
  function act(){
    if(!armedRoute)return;
    if(route()!==armedRoute){
      if(run||acquiring)detach();
      explicitStart=false;render('Armed — monitoring suspended outside the armed conversation.');return;
    }
    if(!run){acquire();return;}
    const r=run;
    const now=Date.now();
    const s=phase();
    if(['interrupted','failed','limit','unknown'].includes(s)){
      hold(r,s==='unknown'?'invalid':s,'Chat Signals reported '+s+'. Waiting for a reliable state.');return;
    }
    if(['unavailable','mismatch'].includes(s)){
      r.mismatchAt ||= now;
      if(now-r.mismatchAt>4000)hold(r,'invalid','Signals attributes/title missing, stale or inconsistent; waiting for recovery.');
      return;
    }
    r.mismatchAt=0;
    const t=turns();
    if(runPolicy(r,s,t,now))return;
    const reason=document.documentElement.dataset.chatSignalsReason;
    if(s==='idle'&&reason==='manual-cancel'&&!['armed','paused'].includes(r.step)){pause(r,'stopped','Response manually cancelled.',t);return;}
    // A fresh manual turn can arrive before a countdown ends, after QA,
    // or while an old response is stuck. Drop stale completion state.
    if(['active','settling','delay'].includes(r.step)&&r.activeUser&&t.uid&&t.uid!==r.activeUser){
      const previousUser=r.activeUser,previousAssistant=r.completion?.aid||r.priorAssistant;
      r.step='paused';r.priorUser=previousUser;r.priorAssistant=previousAssistant;
      r.activeUser=null;r.acceptExistingAssistant=false;r.sawGeneration=false;r.sawSubmission=false;
      r.completion=null;r.expectedMarker=null;r.expectedMarkerRaw=null;r.expectedConfig=null;r.selectionAttempt=null;r.nextSelection=null;r.freshnessSince=0;r.markerRetryAt=0;
    }
    if(r.step==='active'||(['armed','paused','ready'].includes(r.step)&&t.uid&&r.priorUser&&t.uid!==r.priorUser)){
      if(s==='submitted')r.sawSubmission=true;
      if(s==='generating')r.sawGeneration=true;
    }
    if(s==='historical'||/^restored-/.test(reason||'')){
      if(!['armed','paused','ready'].includes(r.step))pause(r,'invalid','Historical Signals state cannot establish a fresh completion.',t);
      return;
    }
    if(['armed','paused','ready'].includes(r.step)){
      // Do not interpret the first visible historical turn after reload as new.
      if(!r.priorUser){if(t.uid){r.priorUser=t.uid;r.priorAssistant=t.aid;}return;}
      if(t.uid&&t.uid!==r.priorUser&&(['submitted','generating','verifying'].includes(s)||
         (s==='finished'&&freshPair(t,r)&&terminalEvidence(r,reason)))){
        if(r.step==='ready')r.count++;
        if(r.step==='paused'&&r.count>=r.settings.max)r.count=0;
        r.holdKey=null;r.holdEvent=null;r.pauseEvent=null;r.pauseDetail=null;
        r.step='active';r.deadline=Infinity;
        r.activeUser=t.uid;
        render('Watching fresh response — '+r.count+'/'+r.settings.max+' manual follow-ups.');
      }else{
        if(r.step==='paused'&&r.pauseDetail&&r.holdKey!==r.pauseEvent+': '+r.pauseDetail){r.holdEvent=r.pauseEvent;r.holdKey=r.pauseEvent+': '+r.pauseDetail;render('Armed — '+(EVENTS[r.pauseEvent]?.[0]||r.pauseEvent)+': '+r.pauseDetail);}
        return;
      }
    }
    if(r.step==='active'){
      if(!r.activeUser&&t.uid&&t.uid!==r.priorUser)r.activeUser=t.uid;
      if(r.activeUser&&t.uid&&t.uid!==r.activeUser){pause(r,'invalid','Unexpected user turn.',t);return;}
      if(s!=='finished')return;
      const problems=[];
      if(!terminalEvidence(r,reason))problems.push('no fresh Signals terminal evidence');
      if(!r.activeUser||t.uid!==r.activeUser)problems.push('user turn not matched');
      if(!t.aid)problems.push('assistant identifier missing');
      if(!t.after)problems.push('assistant not after user ('+t.ordering+')');
      if(!r.acceptExistingAssistant&&t.aid===r.priorAssistant)problems.push('assistant identifier unchanged');
      if(problems.length){
        r.freshnessSince ||= now;
        if(now-r.freshnessSince<2500)return;
        hold(r,'invalid',problems.join('; ')+'. Waiting for fresh evidence.');return;
      }
      r.holdKey=null;r.holdEvent=null;r.completion={uid:t.uid,aid:t.aid};r.step='settling';r.selectionAttempt=null;r.nextSelection=null;r.missingFooterBaseline=false;r.until=now+1000;
      return;
    }
    if(r.step==='settling'||r.step==='delay'){
      if(s!=='finished'||t.uid!==r.completion.uid||t.aid!==r.completion.aid||!t.after){
        hold(r,'invalid','Completed reply changed before the reminder; waiting for matching evidence.');return;
      }
      if(now<r.until){
        if(r.step==='delay'){
          const seconds=Math.ceil((r.until-now)/1000);
          if(seconds!==r.lastCountdown){
            r.lastCountdown=seconds;
            const label=r.expectedMarker==='WAITING'?'Waiting — manual check in ':'Manual follow-up in ';
            const source=r.expectedMarker==='WAITING'?' ('+r.waitSource+')':'';
            render(label+formatCountdown(seconds)+source+' — '+r.expectedConfig?.model+' / '+r.expectedConfig?.effort+' — '+r.count+'/'+r.settings.max+' manual follow-ups.');
          }
        }
        return;
      }
      if(now<(r.markerRetryAt||0))return;
      r.markerRetryAt=0;
      const m=marker(t.assistant);
      if(!m.status){
        if(r.selectionAttempt||r.step==='delay'){
          r.override=null;pause(r,'invalid','Project footer disappeared during next-turn selection; request cancelled.',t);
          if(debtRoute===r.route||!configVerified(document,BASELINE))startConfig(r,BASELINE,'restore',t);
          return;
        }
        // Model policy applies to EVERY fresh completed turn, even
        // ordinary chats without a project status. Only draft preparation
        // depends on the footer. Do not keep reopening the picker for
        // this same response if the user later changes model manually.
        if(!r.missingFooterBaseline){
          r.missingFooterBaseline=true;
          if(debtRoute===r.route||!configVerified(document,BASELINE)){
            startConfig(r,BASELINE,'restore',t);
            return;
          }
        }
        if(String(m.reason).startsWith('no standalone status block')){
          render((configVerified(document,BASELINE)?'Baseline ready — ':'Armed — ')+'no project status; no continuation prepared.');
        }else hold(r,'invalid','Marker: '+m.reason+'. No continuation prepared.');
        r.markerRetryAt=now+2000;return;
      }
      const target=nextConfiguration(m);
      if(r.step==='settling'){
        if(!r.selectionAttempt){
          r.expectedMarker=m.status;r.expectedMarkerRaw=m.raw;r.expectedConfig={...target};
          r.selectionAttempt={keyboardOpen:!sameConfig(target,BASELINE)};
          if(!beginNextSelection(r,target,t)){blockPolicy(r,'Could not record next-turn restoration obligation.');return;}
        }
        if(m.status!==r.expectedMarker||m.raw!==r.expectedMarkerRaw||!sameConfig(target,r.expectedConfig)){
          blockPolicy(r,'Project footer changed during model selection.');return;
        }
        if(!selectorComposerReady(document)){render('Armed — waiting for composer before next-turn selection. Draft and attachments preserved.');return;}
        const selection=configVerified(document,target)
          ?{done:true,ok:true,message:target.model+' / '+target.effort+' verified; speed untouched.',focusReturn:sharedReceipt&&document.activeElement===sharedReceipt.control?sharedReceipt.control:null}
          :configurationStep(document,target,r.selectionAttempt,now);
        if(!selection.done){render(selection.message);return;}
        if(!selection.ok){blockPolicy(r,selection.message);return;}
        if(!finishNextSelection(r,target,t)){blockPolicy(r,'Next-turn selection or restoration record could not be verified.');return;}
        r.nextSelection=selection;
        if(m.milestone)notify('milestone','Milestone reported by the assistant.',r.settings);
        const selected='Next turn: '+target.model+' / '+target.effort+'.';
        if(!['CONTINUE','WAITING'].includes(m.status)){pause(r,m.status,'Assistant reported '+m.status+'. '+selected,t);return;}
        if(r.count>=r.settings.max){pause(r,'budget','Manual follow-up budget exhausted. '+selected+' A new manual turn starts a fresh budget.',t);return;}
        r.lastCountdown=null;r.step='delay';
        if(m.status==='WAITING'){
          const wait=waitDelay(m.raw,r.settings.waitMinutes);
          r.waitSource=wait.source;
          r.until=now+wait.seconds*1000;
          r.deadline=Math.max(r.deadline,r.until+60000);
          notify('WAITING','Suggested manual check in '+formatCountdown(wait.seconds)+' ('+wait.source+').',r.settings);
          render('Waiting — manual check in '+formatCountdown(wait.seconds)+' ('+wait.source+'). '+selected);
        }else{
          notify('iteration','Response finished.',r.settings);
          r.until=now+r.settings.delay*1000;
          render('Manual follow-up in '+formatCountdown(r.settings.delay)+'. '+selected);
        }
        return;
      }
      if(m.status!==r.expectedMarker||m.raw!==r.expectedMarkerRaw||!sameConfig(target,r.expectedConfig)){
        // An edited footer must not leave a stale automatic override active.
        r.override=null;pause(r,['CONTINUE','WAITING'].includes(m.status)?'invalid':m.status,'Project footer changed during delay; next-turn configuration cancelled.',t);
        if(debtRoute===r.route)startConfig(r,BASELINE,'restore',t);
        return;
      }
      if(!configVerified(document,target)){
        blockPolicy(r,'Next-turn configuration changed before continuation; select baseline to recover.');return;
      }
      if(!selectorComposerReady(document)){render('Armed — waiting for composer. Draft and attachments preserved.');return;}
      const reasoning=r.nextSelection;
      if(!reasoning?.ok){blockPolicy(r,'No verified next-turn selection.');return;}
      // A completed countdown may prepare a draft, never submit it.
      r.holdKey=null;r.holdEvent=null;r.step='ready';r.priorUser=t.uid;r.priorAssistant=t.aid;
      r.activeUser=null;r.acceptExistingAssistant=false;
      r.sawGeneration=false;r.sawSubmission=false;r.freshnessSince=0;
      r.deadline=Infinity;
      const detail=[reasoning.message,reasoning.ok&&r.settings.prepareDraft?prepareDraft(document,r.settings.continuePrompt,reasoning.focusReturn):'Enter/send the continuation prompt manually.'].filter(Boolean).join(' ');
      render('Ready — '+detail+' '+r.count+'/'+r.settings.max+' manual follow-ups.');
      notify('ready','Countdown finished. '+detail,r.settings);
    }
  }
  function schedule(){
    if(killed||!armedRoute||pending)return;
    pending=true;queueMicrotask(()=>{pending=false;if(killed)return;try{act();}catch{if(run)hold(run,'invalid','Unexpected observer error; waiting for recovery.');else render('Armed — observer error; waiting for recovery.');}});
  }
  const observer=new MutationObserver(schedule);
  observer.observe(document.documentElement,{attributes:true,attributeFilter:['data-chat-signals-state','data-chat-signals-confidence','data-chat-signals-reason']});
  if(document.head)observer.observe(document.head,{childList:true,characterData:true,subtree:true});
  // A timer handles stable completion, delays, deadlines and SPA navigation;
  // throttling/suspension can delay a reminder.
  const timer=setInterval(schedule,350);
  function shutdown(event){
    if(killed)return;
    killed=true;
    // Page teardown releases resources, but only an explicit Kill clears intent.
    if(event?.type!=='pagehide')setArmedRoute(null);
    detach();
    observer.disconnect();clearInterval(timer);
    window.removeEventListener('resize',clampHud);
    window.removeEventListener('pagehide',shutdown);
    // Keep the early keyboard guard registered but inert with no HUD.
    // Re-registering after page scripts would lose listener priority.
    keyboardHost=null;restoreHud=null;inspectLatest=null;
    if(audio){try{audio.close().catch(()=>{});}catch{}audio=null;}
    host.remove();
  }
  window.addEventListener('pagehide',shutdown,{once:true});
  if(armedRoute){render('Armed — restoring monitoring.');schedule();}
  }
  // One menu command per page, independent of the HUD lifecycle.
  GM_registerMenuCommand('Restore Usage Guard HUD',()=>{
    if(!document.body)return;
    if(!restoreHud)init();
    restoreHud?.();
  });
  GM_registerMenuCommand('Copy model/effort diagnostic',()=>{
    const lastFailure=selectorDiagnostic;captureSelectorDiagnostic(document,'manual snapshot');
    if(!selectorDiagnostic&&!lastFailure){window.alert('No selector diagnostic captured.');return;}
    window.prompt('Copy this bounded selector diagnostic (no conversation text):',JSON.stringify({lastFailure,current:selectorDiagnostic},null,2));
    selectorDiagnostic=lastFailure||selectorDiagnostic;
  });
  GM_registerMenuCommand('Inspect latest response marker',()=>{
    if(!inspectLatest&&document.body)init();
    if(inspectLatest)window.prompt('Copy marker diagnostic (no response text or filenames):',inspectLatest());
  });
  // A cached page was torn down on pagehide; rebuild its HUD from stored intent.
  window.addEventListener('pageshow',event=>{if(event.persisted&&!restoreHud&&document.body)init();});
  // Only the keyboard guard needs document-start; initialize the panel
  // and the existing observers after the DOM is available.
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});
  else init();
})();

