// 原典の攻略事実・目標・実践例。画面やプレイヤーデータとは独立して管理する。
export const articleSources={
 dai:{name:'DAI氏：1周目TRUE固定チャート',url:'https://note.com/j1_era/n/n45242aa0e435',published:'2026-10-13',checked:'2026-10-31',kind:'推奨目標',certainty:'記事本文で確認'},
 kate:{name:'かてじな氏：1周目TRUE実践記録',url:'https://note.com/ktz_na/n/n73231dacc912',published:'2026-10-15',checked:'2026-10-31',kind:'実践例',certainty:'本文・GP3/GP2/GP1の画像で確認。iGP画像は未取得'}
};
export const routes={integrated:'統合おすすめルート',dai:'DAI氏ルート',kate:'かてじな氏ルート',legacy:'以前のv2チャート'};
export const trueRequirements={affection:6,fans:1200000,finals:['gp3','gp2b','gp1','igp'],source:'kate',kind:'TRUE必須条件',certainty:'攻略記事の条件記述で確認（公式原典の直接照合は未完了）'};
export const paymentReferences={unitJewels:75,premiumMedalsPerWork:3,dai:{count:10,jewels:750,kind:'基本チャートの比較値'},kate:{count:16,jewels:1200,kind:'実践例'},source:'kate',note:'お仕事分のみ。プレイ用メダル・クレジット分を含まない。必要最低額・達成保証ではありません。無料のプレイ用メダルを課金お仕事代から自動控除しません。'};
export const targets={
 gp3:[['affection',2.9,'GP3終了時','kate','実践例'],['N',6,'各属性の育成枚数','kate','実践例'],['R',11,'各属性の育成枚数','kate','実践例'],['SR',1,'各属性の育成枚数','kate','実践例'],['appeal',19000,'GP3決勝準備時（楽曲補正込みの目安）','dai','推奨目標']],
 gp2a:[],
 gp2b:[['affection',4.9,'GP2終了時','kate','実践例'],['fans',400000,'GP2終了時','kate','推奨目標'],['SR',15,'各属性の育成枚数','kate','実践例'],['SSR',3,'各属性の育成枚数','kate','実践例']],
 gp1:[['affection',5.9,'GP1終了時（画像メモは約5.95）','kate','実践例'],['fans',900000,'GP1終了時','kate','推奨目標'],['SR',14,'各属性の育成枚数','kate','実践例'],['SSR',5,'iGPに備える各属性の育成枚数','kate','実践例']],
 igp:[['affection',6,'iGP決勝挑戦前','kate','TRUE必須条件'],['fans',900000,'iGP決勝挑戦前（S報酬30万人を見込む準備目標）','kate','推奨目標'],['appeal',100000,'iGP決勝準備時','dai','推奨目標']]
};
export const daiTargets={gp3:targets.gp3.filter(t=>t[0]==='appeal'),gp2a:[],gp2b:[['SR',13,'各属性の育成枚数','dai','推奨目標']],gp1:[['fans',725000,'GP1決勝前。両決勝Sの報酬計47.5万人を見込む','dai','推奨目標'],['affection',6,'GP1決勝前に確保する安全目標','dai','推奨目標']],igp:[['appeal',100000,'iGP決勝準備時','dai','推奨目標']]};
// 記事の行動列をコード化。W=課金お仕事、L=レッスン、C=通常大会、F=決勝。
const purpose={W:'親愛度とカードを確保',L:'デッキ育成・親愛度や機嫌の調整',C:'大会突破・報酬とファン獲得',F:'決勝Sランクを目指す'};
const names={W:'課金お仕事',L:'レッスン',C:'通常大会',F:'決勝挑戦'};
function entry(code,source,extra={}){return {code,action:code.split('').map(c=>names[c]).join(' → '),purpose:[...new Set(code.split('').map(c=>purpose[c]))].join('／'),source,kind:source==='dai'?'推奨目標':'実践例',certainty:'記事で確認',...extra};}
function sequence(rows,source){return Object.fromEntries(rows.map(([week,code,extra])=>[week,entry(code,source,extra)]));}
export const daiChart={
 gp3:sequence([[17,'WW'],[16,'WWW'],[15,'LL'],[14,'C'],[13,'C'],[12,'C'],[11,'LLL'],[10,'LL'],[9,'C'],[8,'LLL'],[7,'LL'],[6,'LLL'],[5,'LL'],[4,'F']], 'dai'),
 gp2a:sequence([[14,'C'],[13,'C'],[12,'C'],[11,'LLL'],[10,'C']], 'dai'),
 gp2b:sequence([[19,'WW'],[18,'WWW'],[17,'LL'],[16,'LLL'],[15,'LL'],[14,'LLL'],[13,'LL'],[12,'LLL'],[11,'LL'],[10,'C'],[9,'C'],[8,'C'],[7,'C'],[6,'LLL'],[5,'LLF',{certainty:'要確認：原文で同じ残り5週にレッスン2回と決勝を併記',ambiguous:true}]], 'dai'),
 gp1:sequence([[10,'LLL'],[9,'LL'],[8,'LLL'],[7,'LL'],[6,'C'],[5,'C'],[4,'C'],[3,'F']], 'dai'),
 igp:sequence([[5,'LLL'],[4,'F']], 'dai')
};
// かてじな氏の画像は通算週。GP3=1〜16、GP2前半=17〜24、後半=25〜39、GP1=40〜49。
// 各GPの総週数から残り週へ換算。GP2後半は前半8週使用→16週での換算。
export const kateChart={
 gp3:sequence([[17,'WW'],[16,'WW'],[15,'LLL'],[14,'LL'],[13,'C'],[12,'C'],[11,'C'],[10,'C'],[9,'LLL'],[8,'LL'],[7,'C'],[6,'C'],[5,'LLL'],[4,'LL'],[3,'WL'],[2,'F']], 'kate'),
 gp2a:sequence([[14,'C'],[13,'WWW'],[12,'LL'],[11,'C'],[10,'WLL'],[9,'LL'],[8,'C'],[7,'C']], 'kate'),
 gp2b:sequence([[16,'LLL'],[15,'WL'],[14,'C'],[13,'LLL'],[12,'LL'],[11,'C'],[10,'C'],[9,'LLL'],[8,'LL'],[7,'C'],[6,'C'],[5,'C'],[4,'LLL'],[3,'WL'],[2,'F']], 'kate'),
 gp1:sequence([[10,'WWW'],[9,'LL'],[8,'C'],[7,'LLL'],[6,'LL'],[5,'C'],[4,'LLL'],[3,'LL'],[2,'WW'],[1,'F']], 'kate'),
 igp:{}
};
export const sourceDifferences=[
 ['GP2後半の開始','DAIは19週。かてじな氏の実践は前半8週使用→16週。統合ルートは実際の開始週数に合う記事を基準に選びます。どちらとも異なる場合は固定表を圧縮せず目標基準の調整案を表示。開始週数は画面から訂正できます。'],
 ['GP2後半の育成','DAIはSR各13枚程度。かてじな氏はSR各15枚・SSR各3枚程度。統合は後者を目安にします。'],
 ['GP1通常大会','DAIは3大会を推奨。かてじな氏は実践2大会、本文では1大会でもよいと説明。3大会をTRUEの独立必須条件とは扱いません。'],
 ['GP1決勝の時期','以前のv2・ユーザー訂正はあと1週。DAIはあと3週。かてじな氏はあと1週。選択ルートを区別して残します。'],
 ['ファンの判定時点','DAIの72.5万人はGP1決勝前。かてじな氏の90万人はGP1終了時／iGP決勝前。120万人はiGPクリア時で別の値です。'],
 ['未確認の週','DAIのGP2後半あと5週は原文重複。各ルートの突破後に残る週は原典に固定指示がありません。かてじな氏のiGP週別画像は未取得です。'],
 ['費用と伸び幅','DAIの基本10回と実践16回は比較値です。親愛度の獲得量は不定で、回数から6到達や残り必要額を断定できません。'],
 ['以前のv2との関係','総アピール・枚数・決勝時期が異なります。v2は独立した参照ルートとして保持し、旧履歴には自動適用しません。']
];
