// Review build. All values stay in memory. No endpoint, tracking, or persistent storage.
document.addEventListener('DOMContentLoaded', () => {
 const $ = s => document.querySelector(s);
 const jp = document.documentElement.lang === 'ja';
 const t = (en,ja) => jp ? ja : en;
 // Respect explicit language links on nested preview paths.
 $('#langToggle')?.addEventListener('click',event=>{
  const here=new URL(location.href);
  if(!here.searchParams.has('lang'))return;
  event.stopImmediatePropagation();
  const target=new URL(jp?'resources.html':'resources.ja.html',here);
  target.search=here.search;
  target.searchParams.set('lang',jp?'en':'ja');
  target.hash=here.hash;
  location.assign(target);
 },true);
 const topics = {
  field:[
   ['Equipment and task','機器と作業内容','Replace a dock and check two displays','ドック交換とモニター2台の接続確認'],
   ['Access, tools and parts','入館条件・工具・部品','Escort required, spare dock on site','入館時に同行が必要、予備品あり'],
   ['Completion test','完了条件','Test both screens and Ethernet','画面表示と有線LANの確認']],
  retirement:[
   ['Equipment and quantities','機器の種類・台数','25 laptops and 3 loose drives','ノートPC25台とドライブ3台'],
   ['Preferred processing method','希望する処理方法','Erasure, destruction or advice needed','消去、破壊、または相談希望'],
   ['Documentation and resale','必要な書類・買取希望','Certificate per serial number, resale estimate','個体別の証明書と買取査定']],
  pickup:[
   ['Items to collect','回収品・数量','12 boxed laptops on the fifth floor','5階で梱包済みのノートPC12台'],
   ['Loading and access','搬出条件','Freight lift, loading bay until noon','貨物用エレベーターあり、搬出は正午まで'],
   ['Packing and handover','梱包・引き渡し','Site team will label each box','現地担当者がラベル貼付']],
  wifi:[
   ['Survey objective','調査目的','Validate coverage after an office move','移転後の電波状況を確認'],
   ['Floor count and approximate area','階数と概算面積','2 floors, 1,200 m², plans available','2フロア、計1,200㎡、図面あり'],
   ['Equipment and deliverables','必要な機材と成果物','Sidekick 2, heatmaps and English report','Sidekick 2、ヒートマップ、英文報告書']],
  returns:[
   ['Devices and accessories','返却機器と付属品','3 laptops, chargers and docks','ノートPC3台、充電器、ドック'],
   ['Packaging and pickup','梱包と回収','Please supply return boxes','返送用の箱を希望'],
   ['Next step after receipt','受領後の対応','Check condition and hold for approval','状態確認後、承認まで保管']],
  moves:[
   ['Workstations and locations','対象の席数と拠点','40 desks across two floors','2フロアで40席'],
   ['Shutdown and access window','停止可能時間と入館条件','Saturday morning, access from 8 am','土曜日の午前中、8時から入館可能'],
   ['Testing and sign-off','試験と完了承認','Test a pilot desk with the local team','現地チームと試験席で動作確認']]
 };
 const keys=Object.keys(topics);
 const panel=document.createElement('section');
 panel.id='request'; panel.hidden=true; panel.className='container rq';panel.setAttribute('aria-labelledby','rq-title');
 $('#planning').before(panel);
 const start=t('Start a request','オンラインで依頼する');
 const button=(k,label)=>'<a class="btn btn-primary btn-lg" href="#request-'+k+'">'+label+' →</a>';
 $('.dp-hero .hero-actions').insertAdjacentHTML('afterbegin',button('field',start));
 for(const k of keys){
  const actions=$('#'+k+' .tg-actions');
  actions.querySelector('a[href*="contact."]')?.remove();
  actions.insertAdjacentHTML('afterbegin',button(k,t('Complete online','オンラインで入力')));
 }
 const steps=[t('Project details','案件内容'),t('Contact details','ご連絡先'),t('Review','内容確認')];
 panel.innerHTML=`<div class="contact-layout">
 <div class="contact-form-container"><div class="card rq-body">
 <div class="contact-form-heading"><span class="dp-eyebrow">${t('Project request','案件のご相談')}</span>
 <h2 id="rq-title" tabindex="-1"></h2></div>
 <ol class="rq-steps">${steps.map((s,i)=>'<li><span>0'+(i+1)+'</span> '+s+'</li>').join('')}</ol>
 <p class="rq-alert">${t('Preview only. Use sample details. Nothing will be sent or saved.','プレビュー専用です。架空の情報を入力してください。送信・保存は行いません。')}</p>
 <form autocomplete="off" method="dialog">
 <fieldset><label>${t('Service','サービス')}<select id="rq-topic">${keys.map(k=>'<option value="'+k+'">'+$('#'+k+' summary').textContent+'</option>').join('')}</select></label>
 <div id="rq-specific"></div>
 <p>${t('Leave out passwords, home addresses, employee names and access codes.','パスワード、個人住所、従業員名、入館コードは記載しないでください。')}</p></fieldset>
 <fieldset hidden id="rq-person"></fieldset>
 <fieldset hidden><dl id="rq-summary"></dl></fieldset>
 <div class="contact-submit-row rq-controls"><button type="button" class="btn btn-ghost" id="rq-back"></button><button type="submit" class="btn btn-primary btn-lg" id="rq-next"></button></div>
 </form><div id="rq-finish" hidden><p>${t('You have reached the end of the demo. No request was submitted and no email was sent.','デモはここまでです。依頼の受付やメール送信は行われていません。')}</p>
 <a href="#planning" class="tg-link">${t('Return to all guides','ガイド一覧に戻る')}</a></div></div></div>
 <aside class="contact-info">
 <div class="contact-info-block"><span class="dp-eyebrow">${t('Planning guide','準備ガイド')}</span>
 <h3 id="rq-topic-name"></h3><div id="rq-files"></div>
 <p>${t('Download a copy for your team. No email required.','メールアドレス不要で社内共有用の資料を保存できます。')}</p></div>
 <div class="contact-info-block"><h3>${t('What to prepare','ご準備いただくもの')}</h3><ul id="rq-tips"></ul></div>
 </aside></div>`;
 const form=panel.querySelector('form'), service=$('#rq-topic'), back=$('#rq-back'), next=$('#rq-next');
 const sections=[...form.querySelectorAll('fieldset')];
 let stage=0;
 const drafts=new Map();
 const input=(name,label,hint,optional=false,type='text')=>`<label>${label}${optional?' <small>'+t('Optional','任意')+'</small>':''}<input type="${type}" name="${name}" placeholder="${hint}" maxlength="${type==='email'?254:180}" ${optional?'':'required'}></label>`;
 $('#rq-person').innerHTML=input('company',t('Company','会社名'),t('Example Ltd','株式会社サンプル'))+input('name',t('Your name','ご担当者名'),t('Alex Smith','サンプル 太郎'))+input('email',t('Work email','勤務先メールアドレス'),'alex@example.com',false,'email')+'<p>'+t('In the live form, the team would use this email to follow up about your request.','公開後は、このメールアドレスに案件に関するご連絡をお送りします。')+'</p>';
 for(const k of keys){
  const el=document.createElement('div');
  el.innerHTML='<div class="rq-pair">'+input('city',t('City or region','市区町村・地域'),t('Shibuya, Tokyo','東京都渋谷区'))+input('date',t('Preferred dates (JST)','希望日（日本時間）'),t('Early February or flexible','2月上旬、応相談'),true)+'</div>'+topics[k].map((a,i)=>input('detail'+i,a[+jp],a[2+Number(jp)],i>0)).join('')+
  '<label>'+t('Additional notes','補足事項')+' <small>'+t('Optional','任意')+'</small><textarea rows="2" name="notes" maxlength="800"></textarea></label>';
  el.querySelectorAll('label').forEach(label=>label.classList.add('form-group'));
  drafts.set(k,el);
 }
 form.querySelectorAll('label').forEach(label=>label.classList.add('form-group'));
 function choose(k){
  service.value=k;
  $('#rq-specific').replaceChildren(drafts.get(k));
  $('#rq-topic-name').textContent=service.selectedOptions[0].textContent;
  $('#rq-tips').replaceChildren(...[...document.querySelectorAll('#'+k+' li')].map(item=>item.cloneNode(true)));
  $('#rq-files').replaceChildren(...[...document.querySelectorAll('#'+k+' a[download]')].map(a=>a.cloneNode(true)));
 }
 function show(n,focus=true){
  stage=n;panel.hidden=false; form.hidden=n===3;$('#rq-finish').hidden=n!==3;
  sections.forEach((s,i)=>{s.disabled=s.hidden=i!==n});
  panel.querySelectorAll('.rq-steps li').forEach((li,i)=>li.setAttribute('aria-current',i===n?'step':'false'));
  const heading=$('#rq-title');
  heading.textContent=n===3?t('Preview complete','プレビュー完了'):steps[n];
  back.textContent=n?t('← Back','← 戻る'):t('Close','閉じる');
  next.textContent=[t('Continue →','次へ →'),t('Review request →','内容を確認 →'),t('Simulate submission','送信を試す')][n]||'';
  if(n===2){
   const dl=$('#rq-summary');dl.replaceChildren();
   for(const el of form.querySelectorAll('select,input,textarea')){
    if(!el.value.trim())continue;
    const dt=document.createElement('dt'),dd=document.createElement('dd');
    dt.textContent=el.parentElement.firstChild.textContent;
    dd.textContent=el===service?el.selectedOptions[0].textContent:el.value.trim();
    dl.append(dt,dd);
   }
  }
  if(focus){heading.focus({preventScroll:true});panel.scrollIntoView({block:'start',behavior:'instant'})}
 }
 service.addEventListener('change',()=>{choose(service.value);history.replaceState(null,'','#request-'+service.value)});
 form.addEventListener('input',e=>{if(e.target.required)e.target.setCustomValidity(e.target.value.trim()?'':t('Please enter a value.','内容を入力してください。'))});
 back.onclick=()=>{if(stage)show(stage-1);else location.hash='planning'};
 form.onsubmit=e=>{
  e.preventDefault();
  if(stage===2){
   form.reset();$('#rq-summary').replaceChildren();
   for(const el of drafts.values())el.querySelectorAll('input,textarea').forEach(i=>{i.value='';i.setCustomValidity('')});
  }
  if(stage<3)show(stage+1);
 };
 function route(){
  const k=location.hash.slice(9);
  if(location.hash.startsWith('#request-')&&keys.includes(k)){choose(k);show(0)}
  else panel.hidden=true;
 }
 window.addEventListener('hashchange',route);
 route();
});
