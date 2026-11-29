import {attributes,actionTypes,stageOf} from './data.js';
import {daiChart,kateChart,articleSources} from './strategy-data.js';
import {uid,weeksFor,checkPosition} from './progress.js';
import {recordKey,recordsAt,appendAction} from './store.js';

export function planAt(run,stage,remaining){return run.plans[recordKey(stage,remaining)]??null;}
export function ensurePlan(run,stage,remaining){const key=recordKey(stage,remaining);return run.plans[key]??=( {actions:[],origin:'手動',note:''} );}
export function actionValue(value,{plan=false}={}){
 const {type,attribute='',paid=false,note=''}=value;
 if(!Object.hasOwn(actionTypes,type)||!(attributes[type].includes(attribute)||(['work','lesson'].includes(type)&&attribute===''))||typeof paid!=='boolean'||(paid&&type!=='work')||typeof note!=='string')throw new Error('行動・属性を確認してください');
 if(type==='memo'&&!note.trim())throw new Error('自由メモを入力してください');
 return {type,attribute,paid,note:note.trim()};
}
export function addPlanAction(run,stage,r,value){checkPosition(run,stage,r);const a={id:uid(),...actionValue(value,{plan:true})};ensurePlan(run,stage,r).actions.push(a);return a;}
export function editPlanAction(run,stage,r,id,value){const a=planAt(run,stage,r)?.actions.find(a=>a.id===id);if(!a)throw new Error('予定が見つかりません');Object.assign(a,actionValue(value,{plan:true}));}
export function performPlan(run,stage,r,id,override){
 const a=planAt(run,stage,r)?.actions.find(a=>a.id===id);if(!a)throw new Error('予定が見つかりません');
 if(recordsAt(run,stage,r).some(item=>item.planId===id))return null;
 const value=actionValue(override??a);const item=appendAction(run,stage,r,value.type,value.attribute);Object.assign(item,value,{planId:id});return item;
}
// 開始週数が違う表は切り詰めてコピーしない。原典の未確認週・重複行も空欄で残す。
export function templateFor(run,stage,remaining,source){
 if(source==='personal'){
  if(stage==='gp2b'&&weeksFor(run,stage)!==20)return {actions:[],origin:'personal',note:'修正版は20週開始用です。開始週数を確認してください。'};
  const overrides={gp3:{15:'WW'},gp2a:{11:'C',10:''},gp2b:{20:'WWW',13:'WW',10:'LLL',9:'LL',8:'C',7:'C',6:'C',5:'C',4:'F'},gp1:{10:'C',9:'C',8:'C',6:'LLL',5:'LL',4:'LLL'},igp:{5:'F',4:''}};
  const code=overrides[stage]?.[remaining]??(daiChart[stage][remaining]?.ambiguous?'':daiChart[stage][remaining]?.code??'');
  const types={W:'work',L:'lesson',C:'contest',F:'final'};
  return {actions:[...code].map(c=>({id:uid(),type:types[c],attribute:'',paid:c==='W',note:''})),origin:'personal',note:'DAI氏のチャートを基に、ユーザー指定で修正した予定です。'};
 }
 let chosen=source;
 if(source==='integrated')chosen=stage==='gp2b'?(weeksFor(run,stage)===19?'dai':weeksFor(run,stage)===16?'kate':null):'dai';
 const expected=chosen==='dai'?19:16;
 if(!chosen||(stage==='gp2b'&&weeksFor(run,stage)!==expected))return {actions:[],origin:chosen??source,note:'開始週数に一致する原典なし。未設定です。'};
 if(chosen==='legacy'){
  const row=stageOf(stage).chart.find(c=>remaining<=c.from&&remaining>=c.to);
  return {actions:row?[{id:uid(),type:'memo',attribute:'',paid:false,note:`${row.action}：${row.detail}`}]:[],origin:'legacy',note:'v2は行動回数・属性が未指定のため、説明メモとしてコピーしています。'};
 }
 const row=(chosen==='kate'?kateChart:daiChart)[stage][remaining];
 if(!row||row.ambiguous)return {actions:[],origin:chosen,note:row?.ambiguous?'原典で同じ残り週の記述が重複。行動は未設定です。':'原典の週別指示なし。未設定です。'};
 const types={W:'work',L:'lesson',C:'contest',F:'final'};
 return {actions:[...row.code].map(code=>({id:uid(),type:types[code],attribute:'',paid:code==='W',note:''})),origin:chosen,note:row.certainty};
}
export function createSchedule(run,stage,source){
 let added=0,skipped=0;
 for(let r=weeksFor(run,stage);r>=1;r--){const key=recordKey(stage,r);if(Object.hasOwn(run.plans,key)){skipped++;continue;}
  run.plans[key]=source==='blank'?{actions:[],origin:'手動',note:''}:templateFor(run,stage,r,source);added++;
 }
 return {added,skipped};
}
export function movePlan(run,stage,r,id,delta){const list=planAt(run,stage,r)?.actions??[];const i=list.findIndex(a=>a.id===id),j=i+delta;if(i>=0&&j>=0&&j<list.length)[list[i],list[j]]=[list[j],list[i]];}
export function deletePlanAction(run,stage,r,id){const p=planAt(run,stage,r);if(p)p.actions=p.actions.filter(a=>a.id!==id);}
export function medalSummary(run){
 const actions=Object.values(run.records).flat();const ids=new Set(actions.map(a=>a.id));
 const recorded=actions.filter(a=>a.type==='work'&&a.paid===true).length;
 const separate=run.support.paymentHistory.filter(p=>!p.actionId||!ids.has(p.actionId)).reduce((n,p)=>n+p.count,0);
 const prior=run.support.payment.baseCount;const count=recorded+separate+(prior??0);
 return {count,medals:count*3,priorUnknown:prior===null,recorded,planned:Object.values(run.plans).flatMap(p=>p.actions).filter(a=>a.type==='work'&&a.paid).length};
}
export function planSource(plan){const source=articleSources[plan?.origin];return source?{label:source.name,url:source.url}:{label:plan?.origin==='personal'?'自分用の修正版（DAI氏ベース）':plan?.origin==='legacy'?'以前のv2チャート':'自分で作成',url:null};}

// One-time replacement on first opening a run; later edits and deliberate blanks persist.
export function applyDefaultSchedule(run){
 if(run.defaultSchedule==='personal-v4')return false;
 if(run.defaultSchedule==='personal-v3'){
  const templateRun={...run,support:{...run.support,gp2bWeeks:20}};
  for(const n of [10,9,8,7,6,5,4])run.plans[recordKey('gp2b',n)]=templateFor(templateRun,'gp2b',n,'personal');
  run.defaultSchedule='personal-v4';return true;
 }
 const plans={};
 const templateRun={...run,support:{...run.support,gp2bWeeks:20}};
 for(const stage of ['gp3','gp2a','gp2b','gp1','igp']){
  for(let n=weeksFor(templateRun,stage);n>=1;n--)plans[recordKey(stage,n)]=templateFor(templateRun,stage,n,'personal');
 }
 run.plans=plans;
 // Preserve any longer historical run, its records, and its current position.
 run.support.gp2bWeeks=Math.max(20,run.support.gp2bWeeks);
 run.defaultSchedule='personal-v4';return true;
}
