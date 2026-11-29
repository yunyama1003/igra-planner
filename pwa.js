const status=document.getElementById('offline-status');
const banner=document.getElementById('app-update'),button=document.getElementById('apply-update');
let ready=false,registration,requestedUpdate=false;
function show(){
 banner.hidden=!registration?.waiting;
 if(registration?.waiting){status.textContent='最新版があります。画面上部の「最新版に更新」を押してください。';return;}
 status.textContent=ready?(navigator.onLine?'オフライン利用の準備ができました。':'オフラインです。保存済みの攻略チャートと予定・実績を利用できます。'):'オフライン利用を準備しています。初回は通信が必要です。';
}
button.onclick=()=>{
 if(document.querySelector('dialog[open]')){alert('編集中の内容を保存するか、キャンセルしてから更新してください。');return;}
 requestedUpdate=true;registration?.waiting?.postMessage({type:'ACTIVATE_UPDATE'});
};
if('serviceWorker' in navigator&&window.isSecureContext){
 navigator.serviceWorker.addEventListener('controllerchange',()=>{if(requestedUpdate)location.reload();});
 show();
 navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).then(reg=>{
  registration=reg;navigator.serviceWorker.ready.then(()=>{ready=true;show();});
  show();reg.addEventListener('updatefound',()=>reg.installing?.addEventListener('statechange',show));
  reg.update().catch(()=>{});
 }).catch(()=>{status.textContent='オフラインの準備ができませんでした。通信中はそのまま利用できます。';});
 addEventListener('online',show);addEventListener('offline',show);
}else status.textContent='オフライン利用にはHTTPSの公開URLが必要です。';
