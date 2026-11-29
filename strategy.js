import {adviceOf,stageOf} from './data.js';
import {daiChart,kateChart,targets,daiTargets,trueRequirements,paymentReferences} from './strategy-data.js';
import {finalIds,stageIds,attrs,wonContests,cardMinimum,weeksFor,paymentSummary} from './progress.js';
export function targetRows(run,id=run.position.stage){const route=run.support.route;return route==='dai'?daiTargets[id]:route==='legacy'?[]:targets[id];}
export function chartBasis(run,id=run.position.stage){
 const route=run.support.route;const weeks=weeksFor(run,id);
 if(route==='legacy')return {source:null,exact:id!=='gp2b'||weeks===16,description:'以前のv2チャートを表示しています。'};
 if(id!=='gp2b')return {source:route==='kate'?'kate':'dai',exact:true,description:route==='kate'?'かてじな氏の実践記録を表示しています。':'DAI氏の基本チャートを参照しています。'};
 if(route==='integrated'){
  if(weeks===16)return {source:'kate',exact:true,description:'16週開始に対応する、かてじな氏の実践チャートを基準にしています。育成・親愛度・ファン数に応じて行動を調整します。'};
  if(weeks===19)return {source:'dai',exact:true,description:'19週開始に対応するDAI氏のチャートを基準にしています。進捗に応じて行動を調整します。'};
  return {source:null,exact:false,description:`${weeks}週開始と一致する原典の固定表はありません。日程を機械的に圧縮せず、育成状況と必要な大会・決勝から行動を提案します。`};
 }
 return {source:route==='kate'?'kate':'dai',exact:weeks===(route==='kate'?16:19),description:'単独記事ルートは原典の行動をそのまま参照します。実際の開始週数に合わせるには統合おすすめルートを利用してください。'};
}
export function baseAdvice(run,id=run.position.stage,r=run.position.remaining){
 const route=run.support.route;
 if(route==='legacy'){if(r>stageOf(id).weeks)return {action:'v2の週別指示なし',purpose:'この残り週は以前のチャートの対象外',source:null,kind:'未確認',certainty:'未確認',code:''};const old=adviceOf(id,r);return {action:old.action,purpose:old.detail,source:null,kind:'既存v2の目安',certainty:'以前のv2参考値',code:''};}
 const basis=chartBasis(run,id);
 if(route==='integrated'&&id==='gp2b'&&!basis.exact)return {action:'進捗目標から行動を判断',purpose:'実際の残り週数で育成と必要大会を両立する',source:null,kind:'アプリの調整案',certainty:'開始週数に一致する原典の固定表なし',code:''};
 const chart=basis.source==='kate'?kateChart:daiChart;const found=chart[id][r];
 if(found)return {...found};
 return {action:'この週の固定行動は未確認',purpose:route==='kate'&&id==='igp'?'本文は親愛度6・決勝前90万人の確保を説明。iGPの画像内の週別実績は未取得です。':'原典にこの残り週の固定行動がありません。突破後の予備週等を推測で埋めていません。',source:route==='kate'?'kate':'dai',kind:'未確認',certainty:'週別指示なし',code:''};
}
export function weekPlan(run,id=run.position.stage,r=run.position.remaining){const base=baseAdvice(run,id,r);const goals=targetRows(run,id);return {gp:id,remaining:r,baseAction:base.action,purpose:base.purpose,goals,changeConditions:['TRUE必須条件の入力状況','通常大会・決勝に必要な週の下限','親愛度と時点別ファン目標','入力された育成状況'],alternatives:['親愛度不足ならお仕事・レッスンを検討','ファン不足なら大会・お仕事を検討','育成不足ならカード確保・レッスンを検討'],sources:[...new Set([base.source,...goals.map(g=>g[3])].filter(Boolean))],kind:base.kind,certainty:base.certainty,base};}
export function checklist(run){const s=run.support;const id=run.position.stage;const items=targetRows(run).map(([key,target,timing,source,kind])=>{
  const current=['N','R','SR','SSR'].includes(key)?cardMinimum(s,key):s.metrics[key];
  return {id:`${s.route}:${id}:${key}`,label:`${key==='affection'?'親愛度':key==='fans'?'ファン数':key==='appeal'?'総アピール':key+'育成済み（各属性）'} ${target.toLocaleString('ja-JP')}${['N','R','SR','SSR'].includes(key)?'枚':''}`,current,target,timing,source,kind,certainty:kind==='実践例'?'体験に基づく参考値':'記事内の目安',automatic:current===null?null:current>=target};
 });
 if(id!=='igp'){
  const required={gp3:4,gp2a:4,gp2b:4,gp1:1}[id];const count=wonContests(s,id);
  items.push({id:`${id}:contests`,label:`通常大会${required}勝（異なる大会）`,current:count,target:required,automatic:count===null?null:count>=required,kind:'大会解放条件（記事記述）',source:id==='gp1'?'kate':'dai',timing:'決勝／前半突破前',certainty:'記事で確認'});
 }
 if(finalIds.includes(id))items.push({id:`${id}:final`,label:`${stageOf(id).name}決勝 Sランク`,current:s.finals[id],automatic:s.finals[id]===null?null:s.finals[id]==='S',kind:'TRUE必須条件',source:'kate',timing:'当該決勝終了時',certainty:trueRequirements.certainty});
 if(id==='igp')items.push({id:'true:fans',label:'最終ファン数1,200,000人',current:s.metrics.fans,target:1200000,automatic:s.finals.igp==='S'&&s.metrics.fans!==null?s.metrics.fans>=1200000:null,kind:'TRUE必須条件',source:'kate',timing:'iGP決勝終了後の実測値で判定',certainty:'S報酬を加算した予測では達成扱いにしない'});
 return items.map(item=>({...item,manual:Object.hasOwn(s.manualChecks,item.id)?s.manualChecks[item.id]:null}));
}
export function recommendation(run){
 const s=run.support;const id=run.position.stage;const r=run.position.remaining;const base=baseAdvice(run);const result={...base,base,reason:'選択ルートの原典に記載された行動です。',conditions:[],uncertainties:['親愛度・アピールの1行動あたりの伸びは一定と仮定せず、TRUE達成や必要課金回数は断定しません。'],alternatives:[],warnings:[],checks:checklist(run)};
 const unknown=['affection','fans','appeal'].filter(k=>s.metrics[k]===null);if(unknown.length)result.uncertainties.push(`未入力：${unknown.map(k=>({affection:'親愛度',fans:'ファン数',appeal:'総アピール'}[k])).join('・')}。未入力を0として判定していません。`);
 const basis=chartBasis(run);result.basis=basis;
 const expectedWeeks=s.route==='kate'?16:19;if(id==='gp2b'&&['dai','kate'].includes(s.route)&&!basis.exact)result.warnings.push(`選択した記事は${expectedWeeks}週開始、実際は${weeksFor(run,id)}週開始です。「統合おすすめルート」なら実際の開始週数に合わせて基準を選びます。開始時の週数が誤っている場合は上の「開始週数を訂正」から直せます。`);
 if(id==='gp2b'&&s.route==='legacy'&&weeksFor(run,id)!==16)result.warnings.push(`v2の参考表は16週開始です。現在の入力は${weeksFor(run,id)}週開始のため、全体配分と経過週は一致しません。現在の週数・記録は変更せず保持しています。`);
 if(base.ambiguous)result.warnings.push('原文の「あと5週」が重複しています。行動順・週消費を確定できません。');
 const passed=finalIds.filter(f=>stageIds.indexOf(f)<stageIds.indexOf(id));const bad=passed.filter(f=>s.finals[f]!==null&&s.finals[f]!=='S');
 if(bad.length)result.warnings.push(`TRUE必須条件が未達：${bad.map(f=>stageOf(f).name).join('・')}決勝がSではありません。過去の決勝へ戻れるかはゲーム側で確認してください。`);
 const missing=passed.filter(f=>s.finals[f]===null);if(missing.length)result.uncertainties.push(`過去決勝の結果が未入力：${missing.map(f=>stageOf(f).name).join('・')}。TRUEの見込みは判定保留です。`);
 if(id==='igp'&&s.finals.igp==='S'&&s.route==='integrated'){
  const finals=finalIds.map(f=>s.finals[f]);
  if(finals.every(f=>f==='S')&&s.metrics.affection!==null&&s.metrics.affection>=6&&s.metrics.fans!==null&&s.metrics.fans>=1200000){result.action='記事記載のTRUE必須3条件を達成';result.reason='入力された全決勝S・親愛度6以上・最終ファン120万人以上を確認しました。ゲーム内のエンド結果も確認してください。';}
  else{result.action='決勝後のTRUE条件を確認';result.reason='iGP決勝Sを記録済みです。親愛度・ファン数・他決勝Sの実測値を確認してください。';}return result;
 }
 const required={gp3:4,gp2a:4,gp2b:4,gp1:1}[id];const won=wonContests(s,id);const finalsNeeded=id==='gp2a'?0:1;
 const needed=won===null||required===undefined?null:Math.max(0,required-won)+finalsNeeded;
 if(s.finals[id]==='S')result.conditions.push('当該GPの決勝Sは入力済みです。これから通常大会や決勝に必要な週を再計算しません。');
 else if(needed!==null){result.conditions.push(`大会実績：${won}勝／解放目安${required}勝、未達大会＋決勝に必要な週の下限${needed}週、残り${r}週。`);if(needed>r)result.warnings.push('通常大会と決勝を各1週とする原典の進行では残り週が足りない見込みです。大会の解放状況をゲームで確認してください。');}
 else if(id!=='igp')result.uncertainties.push('大会実績が未確認のため、必要大会数と残り週による締切判定は保留です。');
 const overCost=s.metrics.deckCost!==null&&s.metrics.deckLimit!==null&&s.metrics.deckCost>s.metrics.deckLimit;
 if(overCost)result.warnings.push('入力されたデッキコストが上限を超えています。大会前に編成を調整してください。');
 // 単独記事の表示は原典を保持。条件の警告は見せるが、記事にない行動には置換しない。
 if(s.route!=='integrated'){result.alternatives.push('状況による行動の調整は「統合おすすめルート」で確認できます。');return result;}
 if(bad.length){result.action='過去の決勝S条件を確認';result.reason='この周回でTRUEを目指せるかの確認が、育成最適化より先です。';result.conditions.push('入力された過去決勝の達成ランク');result.alternatives.push('記録の入力誤りがあれば修正してください。');return result;}
 function choose(action,reason,conditions,alternatives=[]){result.action=action;result.reason=reason;result.conditions.push(...conditions);result.alternatives.push(...alternatives);result.kind='状況に応じた提案';result.certainty='入力値と記事目標による比較（将来の達成保証ではない）';result.source='kate';return result;}
 if(id!=='igp'&&s.finals[id]==='S')return choose('次のGPへの移行を確認','このGPの決勝Sを入力済みです。ゲーム画面で次のGPと残り週を確認して移行してください。',['入力された現在GPの決勝Sランク'],['過去の週を閲覧している場合は、実際のプレイ位置へ戻してください。']);
 if(overCost)return choose('デッキ編成を確認','入力されたコストでは大会に出られる編成か確認が必要です。',[`現在コスト${s.metrics.deckCost}／上限${s.metrics.deckLimit}`],['使用カードを選び直し、ゲーム画面のコストを再入力してください。']);
 if(needed!==null&&needed>=r&&won<required)return choose('必要な通常大会を優先','残り週と未達大会数から、大会を先送りする余裕が少ない状態です。',['大会1つにつき1週という記事の進行に基づく下限比較'],['戦力不足の場合、Sランクや突破を保証できません。ゲーム内の解放・推奨値を確認してください。']);
 const affinity=s.metrics.affection;const fans=s.metrics.fans;
 if(r===1&&['gp1','igp'].includes(id)&&affinity!==null&&affinity<6)result.warnings.push('残り1週で親愛度の調整と決勝を両立できるかは記事から確定できません。ゲーム内のAP・出場条件も確認してください。');
 if((id==='igp'||id==='gp1'&&r<=3)&&affinity!==null&&affinity<6)return choose('課金お仕事を検討','決勝に近い段階で親愛度6に届いていません。記事では不足時のお仕事追加を勧めています。',[`現在の親愛度${affinity}／必須6（獲得幅は不明）`],['追加課金を避ける場合はレッスン等を検討。必要回数・間に合うかは断定できません。']);
 const affinityExample=id==='gp3'&&r<=4?2.9:id==='gp2b'&&r<=5?4.9:null;
 if(affinityExample!==null&&affinity!==null&&affinity<affinityExample)return choose('課金お仕事を検討','GP終了に近い段階で、かてじな氏の親愛度の実践目安を下回っています。',[`現在${affinity}／実践目安${affinityExample}。必須条件や確定到達ラインではありません。`],['レッスンや大会で進める方法もあります。残り週を確認し、必要回数を断定せず調整してください。']);
 const preFinalFans=id==='igp'?900000:id==='gp1'?s.finals.gp1==='S'?900000:725000:null;
 if(preFinalFans!==null&&fans!==null&&fans<preFinalFans){if(r===1)result.warnings.push('最終週です。ファン確保と決勝の両方を行えるかは断定できません。');return choose('ファン獲得大会・課金お仕事を検討','決勝報酬を見込んでも、記事の決勝前ファン目標に不足があります。',[`現在${fans.toLocaleString()}人／決勝前目安${preFinalFans.toLocaleString()}人`,'GP1決勝S＋17.5万人、iGP決勝S＋30万人は記事の報酬例。現時点の実績に自動加算しません。'],['大会の報酬と残り週を確認してください。GP1のお仕事＋3万人は記事例であり、全GP共通の確定値にはしません。']);}
 if(id==='gp2b'&&fans!==null&&fans<400000&&r<=6&&won!==null&&won<6)return choose('SSR報酬の大会を検討','GP2終了時40万人の目安に届いていません。大会でSSRとファンの両方を確保する方針です。',[`現在${fans.toLocaleString()}人／GP2終了目安400,000人`],['勝てる戦力がなければレッスン。大会ごとの報酬値はゲーム内で確認してください。']);
 if(id==='gp1'&&r>=8&&affinity!==null&&affinity<5)return choose('課金お仕事を検討','かてじな氏はGP1序盤のお仕事で親愛度5に到達した実践です。現在値がそれを下回ります。',[`親愛度${affinity}／実践例のGP1序盤5`],['DAIの基本行動どおりレッスンを行い、伸びを見て判断する方法もあります。']);
 const training=targetRows(run).filter(t=>['N','R','SR','SSR','appeal'].includes(t[0]));
 const deficits=training.filter(([key,target])=>['N','R','SR','SSR'].includes(key)?attrs.some(a=>s.cards[a][key].count!==null&&s.cards[a][key].count<target):s.metrics.appeal!==null&&s.metrics.appeal<target);
 if(deficits.length&&(base.code.includes('C')||base.code.includes('F'))&&r>1&&(needed===null||needed<r))return choose('レッスンで育成不足を補う','入力された育成状況が記事の目安を下回っています。決勝Sを保証する閾値ではありません。',deficits.map(t=>`${t[0]}：記事目安${t[1]}（${t[2]}）`),['必要枚数自体が不足ならお仕事・大会報酬での確保を検討。育成済み枚数だけでは所持枚数は判定できません。']);
 if(id==='gp2b'&&!basis.exact){
  if(deficits.length)return choose('カード確保・育成を優先','現在の育成状況が記事の目安を下回っています。残り週数に対応する固定表がないため、入力値から調整案を表示しています。',deficits.map(t=>`${t[0]}：目安${t[1]}（${t[2]}）`),['所持カードが足りない場合はお仕事や大会報酬を検討してください。']);
  if(won!==null&&won<required)return choose('必要な通常大会の準備・挑戦を検討','入力済みの通常大会が必要数に届いていません。',[`${won}勝／解放目安${required}勝`],['育成未入力の項目は確認し、ゲーム内の戦力に応じてレッスンを行ってください。']);
  if(won!==null&&won>=required)return choose('GP2決勝のSランク挑戦を検討','通常大会の勝利数は記事の解放目安に届いています。決勝準備を確認してください。',['入力された大会勝利数'],['イメージトレーニングで戦力を確認し、不足なら育成してください。Sランクを保証する判定ではありません。']);
  return choose('育成・大会の進捗を確認','この開始週数に合う固定表がないため、通常大会と育成の実績を入力して行動を判断します。',['実際の開始週数と残り週数'],['戦力が足りなければカード確保・レッスン、足りていれば必要大会や決勝を検討してください。']);
 }
 result.reason=base.code?`親愛度・ファン・大会期限で優先すべき不足が確認できないため、${basis.source==='kate'?'かてじな氏の16週実践チャート':'DAI氏の基本チャート'}を参照しています。未入力の項目は判定していません。`:'この週に固定指示はありません。進捗を確認して、未達目標への対応を判断してください。';return result;
}
export function budget(run){const s=run.support;const p=paymentSummary(s);const fans=s.metrics.fans;const target=run.position.stage==='gp1'?(s.finals.gp1==='S'?900000:725000):null;return {...p,references:paymentReferences,fanWorkEstimate:target!==null&&fans!==null?Math.ceil(Math.max(0,target-fans)/30000):null,note:'追加費用は予定回数×75の試算。親愛度の不足から必要回数・最低額は算出できません。GP1のファン不足換算は記事例＋3万人が再現する場合の参考値で、必要最低額ではありません。'};}
