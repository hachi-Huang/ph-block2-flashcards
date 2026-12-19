(()=>{
 'use strict';
 const DATA=globalThis.REVIEW_DATA,C=globalThis.ReviewCore,KEY='block5-gi-exam-review-v1';
 const $=id=>document.getElementById(id),byId=new Map(DATA.items.map(q=>[q.id,q])),chapters=new Map(DATA.chapters.map(c=>[c.id,c]));
 const E=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 let state=C.empty(),view='home',pageNo=0,storageOK=true,toastTimer;
 try{const saved=localStorage.getItem(KEY);if(saved){const parsed=JSON.parse(saved);if(C.valid(parsed,DATA.items))state=parsed;else storageOK=false;}}catch{storageOK=false;}
 function persist(){try{localStorage.setItem(KEY,JSON.stringify(state));}catch{storageOK=false;}storageNotice();}
 function storageNotice(){ $('storage-note').innerHTML=storageOK?'':'<p class="notice">目前無法可靠儲存進度。你仍可練習，離開前請匯出備份；原有無法辨識的資料不會自動覆蓋。</p>';}
 // Invalid stored data is preserved until a deliberate import/reset; unavailable storage still permits an in-memory session.
 const initialStorageOK=storageOK;
 function save(){if(initialStorageOK||storageOK)persist();else storageNotice();}
 function toast(s){$('toast').textContent=s;$('toast').hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').hidden=true,2800);}
 function go(v){view=v;pageNo=0;render();window.scrollTo({top:0,behavior:'instant'});$('app').focus({preventScroll:true});}
 function opts(){return state.settings;}
 function subjectName(s){return s==='path'?'病理 Block5':'胃腸藥理';}
 function current(){return state.session&&byId.get(state.session.queue[state.session.index]);}
 function work(q=current()){if(!q||!state.session)return null;return state.session.work[q.id]??=( {values:q.answers.map(()=>''),revealed:false,seenOnce:false,rating:null});}
 function record(q){return state.records[q.id]??={seen:0};}
 function selectedPool(mode=opts().mode){return C.pool(DATA.items,state.records,{...opts(),mode});}
 function setOption(key,value){
  const o=opts();o[key]=key==='count'?Number(value):value;
  if(key==='subject'){o.chapter='all';o.topic='all';if(value==='pharm'&&o.scope==='red')o.scope='all';}
  if(key==='chapter'){o.topic='all';if(value!=='all')o.subject=chapters.get(value).subject;}
  if(key==='scope'&&value==='red'){o.subject='path';if(o.chapter==='pharm-gi')o.chapter='all';o.topic='all';}
  pageNo=0;save();
 }
 function option(v,label,current){return `<option value="${E(v)}"${v===current?' selected':''}>${E(label)}</option>`;}
 function chapterSelect(){return option('all','所有章節',opts().chapter)+DATA.chapters.filter(c=>opts().subject==='all'||opts().subject===c.subject).map(c=>option(c.id,(opts().subject==='all'?subjectName(c.subject)+'・':'')+c.title,opts().chapter)).join('');}
 function topicSelect(){const ts=[...new Set(DATA.items.filter(q=>(opts().subject==='all'||q.subject===opts().subject)&&(opts().chapter==='all'||q.chapter===opts().chapter)).map(q=>q.topic))];return option('all','所有主題',opts().topic)+ts.map(t=>option(t,t,opts().topic)).join('');}
 function scopeSelect(){return [['all','全部'],['red','病理紅線弱點'],['marked','講義／題庫重點'],['review','還不熟／跳過'],['unseen','尚未看過'],['starred','我的收藏']].map(([a,b])=>option(a,b,opts().scope)).join('');}
 function statsHTML(items){const n=C.stats(items,state.records);return `<div class="stats"><span><strong>${n.seen}</strong>已看</span><span><strong>${n.known}</strong>記住了</span><span><strong>${n.review}</strong>待複習</span></div>`;}
 function home(){
  const o=opts(),p=selectedPool(),s=state.session,unfinished=s&&s.index<s.queue.length;
  return `<div class="intro"><h1>選好範圍，開始複習</h1><p class="muted">先回想，再看答案。填空與字卡隨時切換。</p>${statsHTML(DATA.items)}</div>
  ${unfinished?`<div class="resume"><p><strong>繼續上次${s.mode==='fill'?'填空':'字卡'}</strong><br>第 ${s.index+1} / ${s.queue.length} 題</p><button data-action="resume">繼續複習</button></div>`:''}
  <section class="panel" aria-label="練習設定"><div class="fields">
   <div class="field full"><span>科目</span><div class="seg" role="group" aria-label="科目">${[['all','兩科混合'],['path','病理 Block5'],['pharm','胃腸藥理']].map(([v,t])=>`<button data-action="subject" data-value="${v}" aria-pressed="${o.subject===v}" class="${o.subject===v?'selected':''}">${t}</button>`).join('')}</div></div>
   <label class="field">章節<select name="chapter">${chapterSelect()}</select></label>
   <label class="field">主題<select name="topic">${topicSelect()}</select></label>
   <div class="field full"><span>練習方式</span><div class="seg" role="group" aria-label="練習方式">${[['fill','填空練習'],['card','翻字卡']].map(([v,t])=>`<button data-action="mode" data-value="${v}" aria-pressed="${o.mode===v}" class="${o.mode===v?'selected':''}">${t}</button>`).join('')}</div></div>
   <label class="field">練習範圍<select name="scope">${scopeSelect()}</select></label>
   <label class="field">本輪題數<select name="count">${[[20,'20 題'],[50,'50 題'],[100,'100 題'],[0,'全部']].map(([v,t])=>option(String(v),t,String(o.count))).join('')}</select></label>
   <label class="field">順序<select name="order">${option('random','隨機；混合時兩科交替',o.order)}${option('lecture','依講義順序',o.order)}</select></label>
   <label class="field">關鍵字（可留空）<input name="search" type="search" maxlength="300" value="${E(o.search)}" placeholder="例：H. pylori、Linaclotide"></label>
   </div><div class="bottom-row"><div><strong id="pool-count">${p.length}</strong> <span class="muted">${o.mode==='fill'?'題填空':'張字卡'}符合範圍</span><p class="small muted" style="margin:4px 0 0">本題庫共 ${DATA.items.filter(q=>q.modes.includes('fill')).length} 題填空、${DATA.items.length} 張字卡。</p></div><button class="primary" data-action="start" ${!p.length?'disabled':''}>開始${o.count>0?' '+Math.min(p.length,o.count)+' 題':'全部練習'}</button></div>
  </section><div class="shortcuts"><button data-action="red">只練病理紅線</button><button data-action="new-gi">只練本次胃腸藥理</button><button data-action="review">重練還不熟</button></div>
  <p class="small muted" style="margin-top:18px">字卡另含是非、選擇與整合重點；填空只抽可直接作答的題目。<br>本次藥理不含先前八章內容。</p>`;
 }
 function promptHTML(q){return E(q.prompt).replace(/_{3,}/g,'<span class="blank">＿＿＿＿</span>');}
 function choicesHTML(q){return q.choices?.length?`<ul class="choice-list">${q.choices.map((c,i)=>`<li><b>${String.fromCharCode(65+i)}</b><span>${E(c)}</span></li>`).join('')}</ul>`:'';}
 function sourceHTML(q){const s=q.source,links=(s.links||[]).filter(u=>/^https:\/\//.test(u));return `<details class="source"><summary>回查來源與題號</summary><p>${E(s.label)}<br>${E(s.pages)}<br>${E(s.note||'')}<br>題號：${E(q.id)}</p>${links.map((u,i)=>`<a href="${E(u)}" target="_blank" rel="noopener noreferrer">補正來源 ${i+1}</a>`).join('')}</details>`;}
 function answerHTML(q,w,mode){
  const profile=q.id.startsWith('gi-card-');
  let match='';
  if(mode==='fill'&&w.values.some(v=>v.trim())){const n=q.answers.filter((a,i)=>C.matches(a,w.values[i])).length;match=`<p class="match-note ${n===q.answers.length?'':'neutral'}">${n===q.answers.length?'文字與參考答案相符。仍可依熟悉度自評。':'文字未完全相符不一定答錯；請對照內容後自評。'}</p>`;}
  return `<section class="answer-box" aria-label="參考答案"><div class="answer-title">${profile?'重點整理':'參考答案'}</div>${match}${profile?'':q.answers.map((a,i)=>`<div class="answer-line">${q.answers.length>1?`<span class="answer-label">第 ${i+1} 空</span>`:''}${E(a.text)}${mode==='fill'&&w.values[i]?.trim()?`<p class="written">你的回答：${E(w.values[i])}</p>`:''}</div>`).join('')}
  ${q.detail?.length?`<dl class="details-list">${q.detail.map(d=>`<div class="detail-row"><dt>${E(d.label)}</dt><dd>${E(d.text)}</dd></div>`).join('')}</dl>`:''}${sourceHTML(q)}</section>`;
 }
 function study(){
  const s=state.session;if(!s)return home();if(s.index>=s.queue.length)return finished();
  const q=current(),w=work(q),ch=chapters.get(q.chapter);
  const front=s.mode==='card'&&!w.revealed;
  return `<div class="study"><div class="study-top"><button class="plain" data-action="pause">暫停，回首頁</button><span>${s.mode==='fill'?'填空':'字卡'} ${s.index+1} / ${s.queue.length}</span></div><div class="progress" role="progressbar" aria-label="本輪進度" aria-valuemin="0" aria-valuemax="${s.queue.length}" aria-valuenow="${s.index}"><span style="width:${100*s.index/s.queue.length}%"></span></div>
  <article class="panel question-panel"><div class="meta"><div class="tags"><span class="tag">${E(subjectName(q.subject))}</span><span class="tag">${E(ch.title)}</span>${q.red?'<span class="tag red">你的紅線弱點</span>':''}</div><button class="star ${state.records[q.id]?.starred?'on':''}" data-action="star" aria-pressed="${!!state.records[q.id]?.starred}" aria-label="${state.records[q.id]?.starred?'取消收藏':'收藏這題'}">${state.records[q.id]?.starred?'★':'☆'}</button></div>${w.revealed?`<p class="topic">${E(q.topic)}</p>`:''}
  ${front?`<button class="flash-front" data-action="reveal"><span class="prompt">${promptHTML(q)}</span>${choicesHTML(q)}<span class="hint">先在心中回答，再點一下看答案。</span></button>`:`<h1 class="prompt">${promptHTML(q)}</h1>${choicesHTML(q)}`}
  ${s.mode==='fill'&&!w.revealed?`<form id="answer-form"><div class="answers-input">${q.answers.map((a,i)=>`<label>${q.answers.length>1?'第 '+(i+1)+' 空':'你的答案'}<input name="answer-${i}" data-blank="${i}" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="3000" value="${E(w.values[i]||'')}" aria-label="${q.answers.length>1?'第 '+(i+1)+' 空':'你的答案'}"></label>`).join('')}</div><p class="answer-help">可輸入關鍵字，也可先在心中作答後直接核對。</p><div class="reveal-row"><button type="button" class="plain" data-action="skip">先跳過</button><button type="submit" class="primary">核對答案</button></div></form>`:''}
  ${w.revealed?answerHTML(q,w,s.mode)+`<div class="rating"><button class="review-btn" data-action="rate-review">還不熟</button><button class="primary" data-action="rate-known">記住了</button></div><div class="after-actions"><button class="plain" data-action="flip-back">再看一次題目</button><button class="plain" data-action="next">下一題，先不自評</button></div>`:''}
  ${front?'<div class="reveal-row"><button class="plain" data-action="skip">先跳過</button><button class="primary" data-action="reveal">翻開答案</button></div>':''}
  </article><div class="after-actions"><button data-action="prev" ${s.index===0?'disabled':''}>上一題</button><span class="small muted">${s.work[q.id]?.rating==='known'?'此題已標記：記住了':s.work[q.id]?.rating==='review'?'此題已標記：還不熟':''}</span></div><p class="keyboard">Enter 核對／翻卡；看過答案後按 1 還不熟、2 記住了。</p></div>`;
 }
 function finished(){
  const s=state.session,values=Object.values(s.work),known=values.filter(w=>w.rating==='known').length,review=values.filter(w=>w.rating==='review').length,unrated=s.queue.length-known-review;
  return `<section class="panel finished"><h1>這一輪完成了</h1><p class="muted">這是熟悉度記錄，方便安排下一輪。</p><div class="stats"><span><strong>${known}</strong>記住了</span><span><strong>${review}</strong>還不熟</span><span><strong>${unrated}</strong>未自評</span></div><div class="button-row"><button class="primary" data-action="retry" ${review?'':'disabled'}>重練本輪不熟 ${review} 題</button><button data-action="repeat">再練本輪</button><button data-action="home">回首頁</button></div><p class="summary-note">「還不熟」和跳過的題目會留在待複習；標為「記住了」後移出。</p></section>`;
 }
 function library(){
  const p=selectedPool('all'),pages=Math.max(1,Math.ceil(p.length/30));pageNo=Math.min(pageNo,pages-1);
  return `<div class="intro"><h1>${opts().scope==='review'?'待複習':'題庫與搜尋'}</h1><p class="muted">${p.length} 題符合範圍。選一題就能直接開始。</p></div><div class="library-controls"><label class="field">科目<select name="subject">${option('all','兩科混合',opts().subject)}${option('path','病理 Block5',opts().subject)}${option('pharm','胃腸藥理',opts().subject)}</select></label><label class="field">章節<select name="chapter">${chapterSelect()}</select></label><label class="field full">範圍<select name="scope">${scopeSelect()}</select></label><label class="field full">搜尋題目與知識點<input type="search" name="search" maxlength="300" value="${E(opts().search)}" placeholder="藥名、疾病、基因或關鍵字"></label></div>
  ${p.length?`<div class="bottom-row" style="margin:0 0 20px;padding-top:0;border:0"><span class="small muted">${pageNo*30+1}–${Math.min((pageNo+1)*30,p.length)} / ${p.length}</span><button class="primary" data-action="study-list">用字卡練這個範圍</button></div><div class="list">${p.slice(pageNo*30,(pageNo+1)*30).map(q=>`<article class="list-row"><div class="list-copy"><small>${E(chapters.get(q.chapter).title)}${q.red?'・紅線弱點':''} ${state.records[q.id]?.status==='review'?'・還不熟':state.records[q.id]?.status==='known'?'・記住了':''}${state.records[q.id]?.starred?'・★':''}</small><p>${E(q.prompt)}</p></div><button data-action="open" data-id="${E(q.id)}">練這題</button></article>`).join('')}</div><div class="pagination"><button data-action="page-prev" ${pageNo===0?'disabled':''}>上一頁</button><span>${pageNo+1} / ${pages}</span><button data-action="page-next" ${pageNo+1===pages?'disabled':''}>下一頁</button></div>`:'<div class="empty"><h2>目前沒有符合的題目</h2><p>可換個章節、範圍或關鍵字。還不熟的題目會在這裡留下來。</p><button data-action="clear-filter">清除篩選</button></div>'}`;
 }
 function render(){
  $('app').innerHTML=view==='study'?study():view==='library'?library():home();
  $('review-count').textContent=C.stats(DATA.items,state.records).review;
  document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('active',b.dataset.action===(view==='home'?'home':view==='library'?(opts().scope==='review'?'review':'library'):'')));
  storageNotice();
 }
 function start(ids,mode){
  if(!ids&&state.session&&state.session.index<state.session.queue.length&&!confirm('開始新一輪會取代尚未完成的題序；已存熟悉度仍保留。要開始嗎？'))return;
  const m=mode||opts().mode,qs=ids||C.queue(DATA.items,state.records,opts());if(!qs.length){toast('這個範圍目前沒有題目。');return;}
  state.session={queue:qs,index:0,mode:m,work:{}};save();go('study');
 }
 function reveal(){const q=current();if(!q)return;const w=work(q);if(w.revealed)return;w.revealed=true;if(!w.seenOnce){const r=record(q);r.seen=(r.seen||0)+1;w.seenOnce=true;}save();render();}
 function move(delta){const s=state.session;if(!s)return;s.index=Math.max(0,Math.min(s.queue.length,s.index+delta));const q=current();if(q)work(q).revealed=false;save();render();window.scrollTo({top:0,behavior:'instant'});$('app').focus({preventScroll:true});}
 function rate(status,skip=false){const q=current();if(!q)return;const w=work(q);if(!w.revealed&&!skip)return;record(q).status=status;record(q).updatedAt=Date.now();w.rating=status;save();move(1);}
 function exportProgress(){const b=new Blob([JSON.stringify({...state,exportedAt:new Date().toISOString()},null,2)],{type:'application/json'}),u=URL.createObjectURL(b),a=document.createElement('a');a.href=u;a.download='病理Block5_胃腸藥理_複習進度.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);toast('已匯出進度備份。');}
 async function importProgress(file){if(!file)return;try{if(file.size>12000000)throw Error();const incoming=JSON.parse(await file.text());if(!C.valid(incoming,DATA.items))throw Error();if(!confirm(`備份含 ${Object.keys(incoming.records).length} 題進度。要取代目前本站的進度嗎？`))return;state={version:1,records:incoming.records,settings:incoming.settings,session:incoming.session};storageOK=true;persist();go('home');toast('已匯入進度。');}catch{toast('備份格式無法辨識，原有進度沒有變更。');}finally{$('import-file').value='';}}
 $('import-file').addEventListener('change',e=>importProgress(e.target.files?.[0]));
 document.addEventListener('submit',e=>{if(e.target.id==='answer-form'){e.preventDefault();reveal();}});
 document.addEventListener('change',e=>{if(['subject','chapter','topic','scope','count','order'].includes(e.target.name)){setOption(e.target.name,e.target.value);render();}});
 document.addEventListener('input',e=>{
  if(e.target.dataset.blank!==undefined&&view==='study'){const q=current(),w=work(q),i=Number(e.target.dataset.blank);if(!w.revealed&&Number.isInteger(i)&&i<q.answers.length){w.values[i]=e.target.value;save();}}
  else if(e.target.name==='search'){
   const pos=e.target.selectionStart;setOption('search',e.target.value);render();const el=document.querySelector('input[name="search"]');el.focus();el.setSelectionRange(pos,pos);
  }
 });
 document.addEventListener('click',e=>{
  const b=e.target.closest('[data-action]');if(!b||b.disabled)return;if(b.tagName==='A')e.preventDefault();const a=b.dataset.action;
  if(a==='home'||a==='pause')go('home');
  else if(a==='library'){opts().scope='all';opts().search='';opts().topic='all';save();go('library');}
  else if(a==='review'){opts().scope='review';opts().subject='all';opts().chapter='all';opts().topic='all';opts().search='';save();go('library');}
  else if(a==='subject'){setOption('subject',b.dataset.value);render();}
  else if(a==='mode'){setOption('mode',b.dataset.value);render();}
  else if(a==='red'){Object.assign(opts(),{subject:'path',chapter:'all',topic:'all',scope:'red',search:''});save();render();}
  else if(a==='new-gi'){Object.assign(opts(),{subject:'pharm',chapter:'pharm-gi',topic:'all',scope:'all',search:''});save();render();}
  else if(a==='clear-filter'){Object.assign(opts(),{subject:'all',chapter:'all',topic:'all',scope:'all',search:''});save();render();}
  else if(a==='start')start();else if(a==='resume'&&state.session)go('study');
  else if(a==='reveal')reveal();else if(a==='flip-back'&&current()){work().revealed=false;save();render();}
  else if(a==='rate-review')rate('review');else if(a==='rate-known')rate('known');else if(a==='skip')rate('review',true);
  else if(a==='next')move(1);else if(a==='prev')move(-1);
  else if(a==='star'&&current()){const r=record(current());r.starred=!r.starred;save();render();}
  else if(a==='open'&&byId.has(b.dataset.id)){const q=byId.get(b.dataset.id);start([q.id],q.modes.includes(opts().mode)?opts().mode:'card');}
  else if(a==='study-list'){opts().mode='card';save();start(C.queue(DATA.items,state.records,opts()),'card');}
  else if(a==='retry'&&state.session){const s=state.session;start(s.queue.filter(id=>s.work[id]?.rating==='review'),s.mode);}
  else if(a==='repeat'&&state.session)start([...state.session.queue],state.session.mode);
  else if(a==='page-prev'){pageNo=Math.max(0,pageNo-1);render();window.scrollTo({top:0,behavior:'instant'});}
  else if(a==='page-next'){pageNo++;render();window.scrollTo({top:0,behavior:'instant'});}
  else if(a==='export')exportProgress();else if(a==='import')$('import-file').click();
  else if(a==='reset'&&confirm('要清除這個複習網站的全部熟悉度、收藏和本輪題序嗎？此操作不影響舊藥理網站。')){state=C.empty();storageOK=true;persist();go('home');toast('本站進度已清除。');}
 });
 document.addEventListener('keydown',e=>{
  if(view!=='study'||e.repeat||e.ctrlKey||e.metaKey||e.altKey||!current())return;
  if(e.target.closest('input')){if(e.key==='Enter'){e.preventDefault();const i=Number(e.target.dataset.blank),els=[...document.querySelectorAll('[data-blank]')];if(i<els.length-1)els[i+1].focus();else reveal();}return;}
  if(e.target.closest('button,a,select,summary,textarea,[contenteditable]'))return;
  if(['Enter',' ','1','2'].includes(e.key))e.preventDefault();
  if(e.key==='Enter'||e.key===' ')reveal();else if(e.key==='1')rate('review');else if(e.key==='2')rate('known');
 });
 render();
})();
