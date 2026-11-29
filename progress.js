import {stageOf,stages} from './data.js';
import {routes} from './strategy-data.js';
export const stageIds=['gp3','gp2a','gp2b','gp1','igp'];
export const finalIds=['gp3','gp2b','gp1','igp'];
export const attrs=['Vo','Da','Vi'];
export const rarities=['N','R','SR','SSR'];
export const uid=()=>globalThis.crypto?.randomUUID?.()||`${Date.now()}-${Math.random().toString(36).slice(2)}`;
export function emptySupport(route='integrated'){return {route,gp2bWeeks:route==='integrated'||route==='dai'?19:16,metrics:{affection:null,fans:null,appeal:null,deckCost:null,deckLimit:null,deckNotes:''},cards:Object.fromEntries(attrs.map(a=>[a,Object.fromEntries(rarities.map(r=>[r,{count:null,level:null}]))])),contestsKnown:false,contests:[],finals:Object.fromEntries(finalIds.map(id=>[id,null])),payment:{baseCount:null,baseJewels:null,freeMedals:null,planned:null},paymentHistory:[],manualChecks:{},transitions:[],weekEvents:[],snapshots:{}};}
export function weeksFor(run,id){return id==='gp2b'?(run.support?.gp2bWeeks??16):stageOf(id).weeks;}
export function checkPosition(run,id,r){if(!stageOf(id)||!Number.isInteger(r)||r<1||r>weeksFor(run,id))throw new RangeError('週数が範囲外です');}
export function playedWeek(run,id,r){checkPosition(run,id,r);return weeksFor(run,id)-r+1;}
export function checkAnyPosition(id,r){if(!stageOf(id)||!Number.isInteger(r)||r<1||r>(id==='gp2b'?23:stageOf(id).weeks))throw new RangeError('週数が範囲外です');}
export function correctGP2Weeks(run,total,{startNow=false}={}){
 if(!Number.isInteger(total)||total<10||total>23)throw new Error('開始時の週数は10〜23週の整数で入力してください');
 const used=[...Object.keys(run.records),...Object.keys(run.plans||{}).filter(k=>run.plans[k].actions.length),...Object.keys(run.support.snapshots)].filter(k=>k.startsWith('gp2b:')).map(k=>Number(k.split(':')[1]));
 if(run.position.stage==='gp2b'&&!startNow)used.push(run.position.remaining);
 for(const p of [...run.support.paymentHistory,...run.support.weekEvents])if(p.stage==='gp2b')used.push(p.remaining);
 for(const t of run.support.transitions)for(const p of [t.from,t.to])if(p.stage==='gp2b')used.push(p.remaining);
 if(used.some(r=>r>total))throw new Error('現在の残り週数や保存済み記録より短くできません。記録は変更せず保持しています。');
 if(startNow&&run.position.stage!=='gp2b')throw new Error('GP2後半を表示してから開始位置を設定してください');
 if(total===run.support.gp2bWeeks&&(!startNow||run.position.remaining===total))return;
 run.support.weekSettingsHistory??=[];run.support.weekSettingsHistory.push({from:run.support.gp2bWeeks,to:total,previousRemaining:run.position.remaining,startNow,at:new Date().toISOString()});run.support.gp2bWeeks=total;if(startNow)run.position={stage:'gp2b',remaining:total};
}
export function validateSupport(s){
 if(!s||!Object.hasOwn(routes,s.route)||!Number.isInteger(s.gp2bWeeks)||s.gp2bWeeks<10||s.gp2bWeeks>23)throw new Error('攻略設定が不正です');
 function num(n,integer=false,max=Number.MAX_SAFE_INTEGER){if(n!==null&&(typeof n!=='number'||!Number.isFinite(n)||n<0||n>max||(integer&&!Number.isInteger(n))))throw new Error('進捗の数値が不正です');}
 if(!s.metrics||typeof s.metrics.deckNotes!=='string'||typeof s.contestsKnown!=='boolean')throw new Error('進捗形式が不正です');
 for(const key of ['fans','appeal','deckCost','deckLimit'])num(s.metrics[key],true);num(s.metrics.affection,false,7);
 for(const a of attrs)for(const r of rarities){num(s.cards?.[a]?.[r]?.count,true);num(s.cards?.[a]?.[r]?.level,true);}
 for(const id of finalIds)if(![null,'S','A','B','C','未挑戦'].includes(s.finals?.[id]))throw new Error('決勝の結果が不正です');
 for(const k of ['baseCount','baseJewels','freeMedals','planned'])num(s.payment?.[k],true);
 for(const key of ['contests','paymentHistory','transitions','weekEvents'])if(!Array.isArray(s[key]))throw new Error('進捗履歴が不正です');
 if(s.weekSettingsHistory!==undefined&&!Array.isArray(s.weekSettingsHistory))throw new Error('開始週数の訂正履歴が不正です');
 const contestIds=new Set();for(const c of s.contests){if(typeof c.id!=='string'||contestIds.has(c.id)||typeof c.name!=='string'||!c.name.trim()||!stageIds.includes(c.stage)||!['S','A','B','C','敗北','参加'].includes(c.result))throw new Error('大会履歴が不正です');contestIds.add(c.id);}
 const paymentIds=new Set();for(const p of s.paymentHistory){if(typeof p.id!=='string'||paymentIds.has(p.id)||!stageIds.includes(p.stage))throw new Error('課金履歴が不正です');paymentIds.add(p.id);num(p.count,true);num(p.jewels,true);if(p.count===0||p.count===null||p.jewels===null)throw new Error('課金履歴が不正です');checkAnyPosition(p.stage,p.remaining);}
 if(!s.manualChecks||Array.isArray(s.manualChecks)||!s.snapshots||Array.isArray(s.snapshots))throw new Error('チェック形式が不正です');for(const v of Object.values(s.manualChecks))if(typeof v!=='boolean')throw new Error('手動チェックが不正です');
 return s;
}
export function wonContests(s,id){if(!s.contestsKnown)return null;return new Set(s.contests.filter(c=>c.stage===id&&['S','A','B'].includes(c.result)).map(c=>c.name.trim())).size;}
export function cardMinimum(s,r){const counts=attrs.map(a=>s.cards[a][r].count);return counts.some(v=>v===null)?null:Math.min(...counts);}
export function paymentSummary(s){const loggedCount=s.paymentHistory.reduce((n,p)=>n+p.count,0);const loggedJewels=s.paymentHistory.reduce((n,p)=>n+p.jewels,0);return {loggedCount,loggedJewels,count:s.payment.baseCount===null?null:s.payment.baseCount+loggedCount,jewels:s.payment.baseJewels===null?null:s.payment.baseJewels+loggedJewels,plannedJewels:s.payment.planned===null?null:s.payment.planned*75};}
export function advanceWeek(run){const p=run.position;checkPosition(run,p.stage,p.remaining);if(p.remaining===1)throw new Error('最終週です。GP移行を確認してください');const key=`${p.stage}:${p.remaining}`;run.support.weekEvents.push({id:uid(),stage:p.stage,remaining:p.remaining,actionIds:(run.records[key]||[]).map(a=>a.id),at:new Date().toISOString()});run.position={stage:p.stage,remaining:p.remaining-1};}
export function transitionGP(run,nextId,remaining){const index=stageIds.indexOf(run.position.stage);if(stageIds[index+1]!==nextId)throw new Error('次のGPを選択してください');const total=nextId==='gp2b'?remaining:stageOf(nextId)?.weeks;if(nextId==='gp2b'&&(!Number.isInteger(total)||total<10||total>23))throw new Error('GP2後半は10〜23週で確認してください');if(!Number.isInteger(remaining)||remaining<1||remaining>total)throw new Error('移行先の残り週を確認してください');const historic=Object.keys(run.records).filter(k=>k.startsWith('gp2b:')).map(k=>Number(k.split(':')[1]));if(nextId==='gp2b'&&historic.some(r=>r>total))throw new Error('過去のGP2後半記録より短い期間には変更できません');const from={...run.position};run.support.transitions.push({from,to:{stage:nextId,remaining},at:new Date().toISOString()});if(nextId==='gp2b')run.support.gp2bWeeks=total;run.position={stage:nextId,remaining};}
export function historyWeeks(run,id){return Math.max(weeksFor(run,id),...Object.keys(run.records).filter(k=>k.startsWith(`${id}:`)).map(k=>Number(k.split(':')[1])));}
