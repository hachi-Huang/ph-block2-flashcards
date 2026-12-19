(function(root){
 'use strict';
 const defaults={subject:'all',chapter:'all',topic:'all',mode:'fill',scope:'all',order:'random',count:20,search:''};
 function normalize(s){return String(s??'').normalize('NFKC').toLowerCase().replaceAll('α','alpha').replaceAll('β','beta').replaceAll('γ','gamma').replaceAll('μ','mu').replace(/[–—−]/g,'-').replace(/[^\p{L}\p{N}+\-<>↑↓%/]/gu,'');}
 function matches(answer,value){const n=normalize(value);return !!n&&[answer.text,...(answer.aliases||[])].some(a=>normalize(a)===n);}
 function shuffle(items,rng=Math.random){const a=[...items];for(let i=a.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
 function pool(items,records,o){const terms=String(o.search||'').normalize('NFKC').toLowerCase().trim().split(/\s+/).filter(Boolean);return items.filter(q=>(o.subject==='all'||q.subject===o.subject)&&(o.chapter==='all'||q.chapter===o.chapter)&&(o.topic==='all'||q.topic===o.topic)&&(!o.mode||o.mode==='all'||q.modes.includes(o.mode))&&(o.scope!=='red'||q.red)&&(o.scope!=='marked'||q.marked)&&(o.scope!=='review'||records[q.id]?.status==='review')&&(o.scope!=='unseen'||!records[q.id]?.seen)&&(o.scope!=='starred'||records[q.id]?.starred)&&terms.every(t=>(q.prompt+' '+q.topic+' '+q.answers.map(a=>a.text).join(' ')).normalize('NFKC').toLowerCase().includes(t)));}
 function queue(items,records,o,rng=Math.random){const p=pool(items,records,o);let out=p;if(o.order==='random'){
   // Mixed sessions alternate subjects; each subject is shuffled independently.
   const groups={};for(const q of shuffle(p,rng))(groups[q.subject]??=[]).push(q);const keys=shuffle(Object.keys(groups),rng);out=[];
   while(keys.some(k=>groups[k].length))for(const k of keys)if(groups[k].length)out.push(groups[k].pop());
  }return out.slice(0,o.count>0?o.count:out.length).map(q=>q.id);}
 function empty(){return {version:1,records:{},settings:{...defaults},session:null};}
 function optionsValid(o,items){return o&&['all','path','pharm'].includes(o.subject)&&['fill','card'].includes(o.mode)&&['all','red','marked','review','unseen','starred'].includes(o.scope)&&['random','lecture'].includes(o.order)&&[0,20,50,100].includes(o.count)&&typeof o.search==='string'&&o.search.length<=300&&typeof o.topic==='string'&&typeof o.chapter==='string'&&(o.chapter==='all'||items.some(q=>q.chapter===o.chapter))&&(o.topic==='all'||items.some(q=>q.topic===o.topic));}
 function valid(s,items){
  if(!s||s.version!==1||!optionsValid(s.settings,items)||!s.records||typeof s.records!=='object'||Array.isArray(s.records))return false;
  const ids=new Set(items.map(q=>q.id));
  for(const [id,r] of Object.entries(s.records))if(!ids.has(id)||!r||typeof r!=='object'||!Number.isInteger(r.seen??0)||(r.seen??0)<0||!['known','review',undefined].includes(r.status)||(r.starred!==undefined&&typeof r.starred!=='boolean'))return false;
  const a=s.session;if(a===null)return true;
  if(!a||!Array.isArray(a.queue)||!a.queue.length||new Set(a.queue).size!==a.queue.length||!a.queue.every(id=>ids.has(id))||!Number.isInteger(a.index)||a.index<0||a.index>a.queue.length||!['fill','card'].includes(a.mode)||!a.work||typeof a.work!=='object'||Array.isArray(a.work))return false;
  const byId=new Map(items.map(q=>[q.id,q]));
  return a.queue.every(id=>byId.get(id).modes.includes(a.mode))&&Object.entries(a.work).every(([id,w])=>a.queue.includes(id)&&w&&Array.isArray(w.values)&&w.values.length<=byId.get(id).answers.length&&w.values.every(v=>typeof v==='string'&&v.length<=3000)&&typeof w.revealed==='boolean'&&typeof w.seenOnce==='boolean'&&[null,'known','review'].includes(w.rating));
 }
 function stats(items,records){return {seen:items.filter(q=>records[q.id]?.seen>0).length,known:items.filter(q=>records[q.id]?.status==='known').length,review:items.filter(q=>records[q.id]?.status==='review').length,starred:items.filter(q=>records[q.id]?.starred).length};}
 const api={defaults,normalize,matches,shuffle,pool,queue,empty,valid,stats};root.ReviewCore=api;if(typeof module==='object'&&module.exports)module.exports=api;
})(globalThis);
