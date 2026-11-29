import {stages,stageOf,weekOf,attributes,actionTypes} from './data.js';
import {emptySupport,validateSupport,checkAnyPosition,checkPosition,historyWeeks,weeksFor} from './progress.js';
export const MAX_BACKUP_BYTES=2*1024*1024;
// Bound untrusted JSON before parsing and before rendering. Legacy fields remain intact.
export function parseBackup(raw){
 if(typeof raw!=='string'||raw.length>MAX_BACKUP_BYTES||new TextEncoder().encode(raw).length>MAX_BACKUP_BYTES)throw new Error('バックアップは2MB以内にしてください');
 const state=JSON.parse(raw);let nodes=0;
 function inspect(value,depth=0){
  if(++nodes>100000||depth>30)throw new Error('バックアップの構造が大きすぎます');
  if(typeof value==='string'&&value.length>10000)throw new Error('バックアップの文字列が長すぎます');
  if(value&&typeof value==='object')for(const [key,item] of Object.entries(value)){
   if(['__proto__','prototype','constructor'].includes(key))throw new Error('バックアップに使用できない項目があります');
   inspect(item,depth+1);
  }
 }
 inspect(state);
 if(!Array.isArray(state?.runs)||state.runs.length>100)throw new Error('周回数は100以内にしてください');
 for(const run of state.runs){
  for(const plan of Object.values(run.plans??{})){
   if(!plan||typeof plan!=='object'||Array.isArray(plan)||!Array.isArray(plan.actions)||plan.actions.length>200)throw new Error('予定形式が不正です');
   if(plan.origin!==undefined&&typeof plan.origin!=='string')throw new Error('予定の作成元が不正です');
   if(plan.note!==undefined&&typeof plan.note!=='string')throw new Error('予定メモが不正です');
  }
  for(const list of [...Object.values(run.records??{}),...Object.values(run.plans??{}).map(p=>p.actions)]){
   if(!Array.isArray(list)||list.length>200)throw new Error('1週の行動は200件以内にしてください');
   for(const a of list)if(a?.note!==undefined&&(typeof a.note!=='string'||a.note.length>500))throw new Error('行動メモは500文字以内にしてください');
  }
 }
 return migrateState(state);
}
export const STORAGE_KEY='igra-schedule-v1';
export const MIGRATION_BACKUP_KEY='igra-schedule-v1-before-support-v2';
export const PLANNER_BACKUP_KEY='igra-schedule-before-planner-v3';
const uid=()=>globalThis.crypto?.randomUUID?.()||`${Date.now()}-${Math.random().toString(36).slice(2)}`;
export function newRun(number){return {id:uid(),name:`${number}周目`,createdAt:new Date().toISOString(),position:{stage:'gp3',remaining:17},records:{},plans:{},support:emptySupport()};}
export function initialState(){const run=newRun(1);return {version:3,activeRun:run.id,runs:[run]};}
export function activeRun(state){return state.runs.find(r=>r.id===state.activeRun);}
export function recordKey(stage,remaining){checkAnyPosition(stage,remaining);return `${stage}:${remaining}`;}
export function recordsAt(run,stage,remaining){return run.records[recordKey(stage,remaining)]||[];}
export function validateAction(type,attribute){if(!Object.hasOwn(actionTypes,type)||!(attributes[type].includes(attribute)||(['work','lesson'].includes(type)&&attribute==='')))throw new Error('行動・属性の組み合わせが不正です');}
export function appendAction(run,stage,remaining,type,attribute){validateAction(type,attribute);const key=recordKey(stage,remaining);const item={id:uid(),type,attribute};run.records[key]=[...(run.records[key]||[]),item];return item;}
export function editAction(run,stage,remaining,id,type,attribute){validateAction(type,attribute);const item=recordsAt(run,stage,remaining).find(a=>a.id===id);if(!item)throw new Error('記録がありません');Object.assign(item,{type,attribute});}
export function deleteAction(run,stage,remaining,id){const key=recordKey(stage,remaining);const list=recordsAt(run,stage,remaining).filter(a=>a.id!==id);if(list.length)run.records[key]=list;else delete run.records[key];}
export function moveAction(run,stage,remaining,id,delta){const list=recordsAt(run,stage,remaining);const from=list.findIndex(a=>a.id===id);const to=from+delta;if(from<0||to<0||to>=list.length)return;[list[from],list[to]]=[list[to],list[from]];}
export function setPosition(run,stage,remaining){checkPosition(run,stage,remaining);run.position={stage,remaining};}
export function addRun(state){const run=newRun(state.runs.length+1);state.runs.push(run);state.activeRun=run.id;return run;}
export function switchRun(state,id){if(!state.runs.some(r=>r.id===id))throw new Error('周回がありません');state.activeRun=id;}
export function validateState(state){
 if(![1,2,3].includes(state?.version)||!Array.isArray(state.runs)||!state.runs.length)throw new Error('保存形式が不正です');
 const ids=new Set();
 for(const run of state.runs){
  if(typeof run.id!=='string'||ids.has(run.id)||typeof run.name!=='string'||!run.position||!run.records||Array.isArray(run.records)||typeof run.records!=='object')throw new Error('周回データが不正です');
  ids.add(run.id);if(state.version>=2){validateSupport(run.support);checkPosition(run,run.position.stage,run.position.remaining);}else weekOf(run.position.stage,run.position.remaining);
  for(const [key,list] of Object.entries(run.records)){const [stage,remaining]=key.split(':');checkAnyPosition(stage,Number(remaining));if(key!==recordKey(stage,Number(remaining))||!Array.isArray(list))throw new Error('履歴が不正です');const actionIds=new Set();for(const item of list){if(typeof item.id!=='string'||actionIds.has(item.id))throw new Error('記録IDが不正です');actionIds.add(item.id);validateAction(item.type,item.attribute);}}
  if(state.version===3){
   if(!run.plans||Array.isArray(run.plans)||typeof run.plans!=='object')throw new Error('予定形式が不正です');
   for(const [key,plan] of Object.entries(run.plans)){
    const [stage,remaining]=key.split(':');if(key!==recordKey(stage,Number(remaining))||!plan||!Array.isArray(plan.actions))throw new Error('予定が不正です');
    const planIds=new Set();for(const a of plan.actions){if(typeof a.id!=='string'||planIds.has(a.id)||!Object.hasOwn(actionTypes,a.type)||!(a.attribute===''||attributes[a.type].includes(a.attribute))||typeof a.paid!=='boolean'||(a.paid&&a.type!=='work')||typeof a.note!=='string')throw new Error('予定行動が不正です');planIds.add(a.id);}
   }
   for(const list of Object.values(run.records))for(const a of list){if(a.paid!==undefined&&(typeof a.paid!=='boolean'||(a.paid&&a.type!=='work')))throw new Error('課金区分が不正です');if(a.note!==undefined&&typeof a.note!=='string')throw new Error('行動メモが不正です');if(a.planId!==undefined&&typeof a.planId!=='string')throw new Error('予定との関連が不正です');}
  }
 }
 if(!ids.has(state.activeRun))throw new Error('選択周回が不正です');return state;
}
export function migrateState(state){validateState(state);if(state.version===3)return state;return {...state,version:3,runs:state.runs.map(run=>{const support=state.version===1?emptySupport('legacy'):run.support;return {...run,support,plans:{},records:Object.fromEntries(Object.entries(run.records).map(([k,list])=>[k,list.map(a=>({...a,...(a.type==='work'?(support.paymentHistory.some(p=>p.actionId===a.id)?{paid:true}:{}):{})}))]))};})};}
export function loadState(storage){
 let raw;
 try{raw=storage.getItem(STORAGE_KEY);}catch{return {state:initialState(),raw:null,kind:'unavailable',error:'ブラウザの保存領域にアクセスできません。新しい記録は保存されず、再読み込みすると失われます。保存が許可されたブラウザで開き直してください。'};}
 try{return {state:raw===null?initialState():migrateState(JSON.parse(raw)),raw,error:null,kind:null};}
 catch{return {state:initialState(),raw,kind:'corrupt',error:'保存データが破損して読み込めません。元データは上書きせず保持しています。復旧前の新しい記録・選択位置・周回は保存されず、再読み込みや初期化で失われます。'};}
}
export function saveState(storage,state){const serialized=JSON.stringify(validateState(state));const old=storage.getItem(STORAGE_KEY);let previous;try{previous=old===null?null:JSON.parse(old);}catch{}if(previous?.version===1&&state.version>=2&&storage.getItem(MIGRATION_BACKUP_KEY)===null)storage.setItem(MIGRATION_BACKUP_KEY,old);if(previous&&previous.version<3&&state.version===3&&storage.getItem(PLANNER_BACKUP_KEY)===null)storage.setItem(PLANNER_BACKUP_KEY,old);storage.setItem(STORAGE_KEY,serialized);}
// アプリの保存キーだけを置き換える。書き込み失敗時は元データと画面内の状態を保持する。
export function resetCorruptState(storage,expectedRaw){
 if(typeof expectedRaw!=='string'||storage.getItem(STORAGE_KEY)!==expectedRaw)throw new Error('保存内容が読み込み後に変わっています。初期化せず、画面を再読み込みしてください。');
 const fresh=initialState();saveState(storage,fresh);return fresh;
}
export function historyEntries(run){return stages.flatMap(s=>Array.from({length:historyWeeks(run,s.id)},(_,i)=>{const remaining=historyWeeks(run,s.id)-i;return {stage:s,remaining,week:weeksFor(run,s.id)-remaining+1,actions:recordsAt(run,s.id,remaining)};}).filter(e=>e.actions.length));}
