const status=document.getElementById('offline-status');
let ready=false,registration;
function show(){
 if(registration?.waiting){status.textContent='更新があります。編集を保存して、このアプリの画面をすべて閉じ、もう一度開いてください。';return;}
 status.textContent=ready?(navigator.onLine?'オフライン利用の準備ができました。':'オフラインです。保存済みの攻略チャートと予定・実績を利用できます。'):'オフライン利用を準備しています。初回は通信が必要です。';
}
if('serviceWorker' in navigator&&window.isSecureContext){
 show();
 navigator.serviceWorker.register('./sw.js').then(reg=>{
  registration=reg;
  navigator.serviceWorker.ready.then(()=>{ready=true;show();});
  show();reg.addEventListener('updatefound',()=>reg.installing?.addEventListener('statechange',show));
 }).catch(()=>{status.textContent='オフラインの準備ができませんでした。通信中はそのまま利用できます。';});
 addEventListener('online',show);addEventListener('offline',show);
}else status.textContent='オフライン利用にはHTTPSの公開URLが必要です。';
