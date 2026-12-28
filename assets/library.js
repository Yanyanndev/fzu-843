'use strict';
(() => {
 const systemTheme=matchMedia('(prefers-color-scheme: dark)');
 function syncTheme(){
    let mode;
    try{mode=localStorage.getItem('yn:theme')}catch{}
    const dark=mode==='night'||(!mode&&systemTheme.matches);
    document.documentElement.dataset.theme=dark?'night':'day';
    document.querySelector("meta[name='theme-color']").content=dark?'#222427':'#f4f5f1';
 }
 syncTheme();
 systemTheme.addEventListener?.('change',syncTheme);
 window.addEventListener('storage',e=>{if(e.key==='yn:theme')syncTheme()});
 const $=id=>document.getElementById(id);
 const data=JSON.parse($('catalog').textContent), secs=data.sections;
 const topics=secs.flatMap(s=>s.topics.map(t=>({...t,s})));
 const byId=new Map(topics.map(t=>[t.id,t]));
 const types={question:['question','practice'],answer:['answer','practice'],lesson:['guide','slides','notes'],interview:['interview']};
 const extras={all:'全部资料',stars:'我的收藏',recent:'最近打开'};
 const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const normalize=s=>s.normalize('NFKC').toLowerCase().replace(/[\s·.。_\/—‐()（）－-]+/g,'');
 const icon=k=>'<svg aria-hidden="true"><use href="#'+k+'"/></svg>';
 const count=s=>s.topics.reduce((n,t)=>n+t.files.length,0);
 const size=n=>n>=1048576?(n/1048576).toFixed(1)+' MB':Math.ceil(n/1024)+' KB';
 const words=new Map(topics.map(t=>[t.id,normalize([t.s.title,t.s.subject,t.s.stage,t.title,t.note,...t.tags,...t.files.map(f=>f.label+' '+f.source)].join(' '))]));
 const nums=data.summary;
 $('summary').innerHTML='<b>'+nums.files+'</b> 份 PDF<i>/</i><b>'+nums.topics+'</b> 个主题<i>/</i><b>'+nums.pairs+'</b> 组题解';
 const items=[['all','全部资料',nums.files,'∑'],...secs.map(s=>[s.id,s.title,count(s),String(s.number).padStart(2,'0')])];
 $('nav').innerHTML=items.map(([k,title,n,num])=>'<a class="nav-row" data-tab="'+k+'" href="#'+k+'"><span>'+num+'</span>'+esc(title)+'<small>'+n+'</small></a>').join('');
 $('mobile-nav').innerHTML=[...items,...['stars','recent'].map(k=>[k,extras[k],0])].map(([id,name,n])=>'<option value="'+id+'">'+esc(name)+(n?'　·　'+n+' 份':'')+'</option>').join('');
 const storageKey='yanyann.843.v1.';
 const get=k=>{try{const a=JSON.parse(localStorage.getItem(storageKey+k));return Array.isArray(a)?a.filter(id=>byId.has(id)):[]}catch{return []}};
 const stars=new Set(get('stars'));let recent=get('recent');
 let active='start',focus='',pair=false,bannerTimer;
 function toast(s){
   clearTimeout(bannerTimer);$('toast').hidden=false;$('toast').textContent=s;
   bannerTimer=setTimeout(()=>{$('toast').hidden=true},1800);
 }
 function save(k,v){try{localStorage.setItem(storageKey+k,JSON.stringify([...v]));return true}catch{return false}}
 function starLabel(btn,id){
   const t=byId.get(id);btn.setAttribute('aria-pressed',String(stars.has(id)));
   btn.title=(stars.has(id)?'取消收藏':'收藏')+' '+t.title;
   btn.setAttribute('aria-label',btn.title);
 }
 function fileItem(f){
   const url=f.path.split('/').map(encodeURIComponent).join('/'),label=esc(f.title);
   return '<div class="file" data-kind="'+f.kind+'"><div class="read-file"><span>'+esc(f.label)+'</span><small>'+f.pages+' 页 · '+size(f.bytes)+'</small></div><div class="moves"><a target="_blank" rel="noopener" class="reader" href="'+url+'" aria-label="查看 '+label+'">查看'+icon('open')+'</a><a class="save" href="'+url+'" download="'+esc(f.path.split('/').pop())+'" aria-label="下载 '+label+'">'+icon('down')+'下载</a></div></div>';
 }
 function render(){
   const q=$('search').value.trim(),tokens=q.split(/\s+/).map(normalize).filter(Boolean),type=$('type').value;
   const mode=tokens.length?'search':active;
   const sec=secs.find(s=>s.id===mode);
   const source=mode==='stars'?[...stars].reverse().map(id=>byId.get(id)):mode==='recent'?recent.map(id=>byId.get(id)):topics;
   $('heading').textContent=sec?sec.title:mode==='search'?'搜索结果':extras[mode];
   $('guide').textContent=sec?sec.guide:mode==='recent'?'保存在当前浏览器，最多显示最近打开的 12 个主题。':mode==='stars'?'点主题旁的书签即可收藏。记录只保存在当前浏览器中。':mode==='search'?'正在全部分区中查找。可用空格组合关键词。':'按学习顺序浏览，或选择分区直接查找。';
   $('star-count').textContent=stars.size;
   $('pair').setAttribute('aria-pressed',String(pair));
   $('clear').hidden=!$('search').value;
   $('mobile-nav').value=mode==='search'?'all':active;
   document.querySelectorAll('[data-tab]').forEach(b=>{
     const k=b.dataset.tab;b.setAttribute(b.tagName==='A'?'aria-current':'aria-pressed',String((mode==='search'?'all':mode)===k));
   });
   const html=[];let files=0;
   for (const t of source){
     if(sec&&sec.id!==t.s.id)continue;
     if(!tokens.every(token=>words.get(t.id).includes(token)))continue;
     if(pair&&!['question','answer'].every(kind=>t.files.some(f=>f.kind===kind)))continue;
     const matches=type==='any'?t.files:t.files.filter(f=>types[type].includes(f.kind));
     if(!matches.length)continue;
     files+=matches.length;
     const credit=[...new Set(matches.map(f=>f.source).filter(v=>v!=='出处及署名见原资料'))].join('、');
     html.push('<article id="'+t.id+'" class="topic'+(t.id===focus?' focus':'')+'"><div class="topic-info">'+(!sec?'<p class="kicker">'+esc(t.s.title)+'</p>':'')+'<div class="row-title"><button type="button" class="pin" data-pin="'+t.id+'">'+icon('bookmark')+'</button><h3>'+esc(t.title)+'</h3></div>'+(t.note?'<p>'+esc(t.note)+'</p>':'')+(credit?'<p class="source">'+esc(credit)+'</p>':'')+'</div><div class="files">'+matches.map(fileItem).join('')+'</div></article>');
   }
   $('count').textContent=html.length+' 个主题 · '+files+' 份';
   let msg=(mode==='stars'&&!stars.size)?'还没有收藏。打开分区，点主题前的书签即可添加。':mode==='recent'&&!recent.length?'还没有打开过资料。':'没有匹配的资料，可以换个关键词或清除筛选。';
   $('entries').innerHTML=html.join('')||'<div class="empty">'+msg+'<button data-reset>浏览全部资料</button></div>';
   document.querySelectorAll('[data-pin]').forEach(b=>starLabel(b,b.dataset.pin));
 }
 function navigate(id,scroll=true,push=true){
   focus=byId.has(id)?id:'';
   active=focus?byId.get(id).s.id:([...(secs.map(s=>s.id)),...Object.keys(extras)].includes(id)?id:'start');
   $('search').value='';$('type').value='any';pair=false;
   if(push&&location.hash!=='#'+id){try{history.pushState(null,'','#'+id)}catch{location.hash=id}}
   render();
   if(focus)$(focus)?.scrollIntoView({block:'start'});
   else if(scroll)$('browse').scrollIntoView({block:'start'});
 }
 document.addEventListener('click',e=>{
   const target=e.target.closest('button,a');if(!target)return;
   if(target.hasAttribute('data-tab')||target.classList.contains('logo')){
     if(e.metaKey||e.ctrlKey||e.shiftKey)return;
     e.preventDefault();navigate(target.dataset.tab||'start',scrollY>$('browse').offsetTop||innerWidth<=820||!target.dataset.tab);return;
   }
   if(target.hasAttribute('data-reset')){navigate('all');return}
   if(target.hasAttribute('data-pin')){
     const id=target.dataset.pin;
     if(stars.has(id))stars.delete(id);else stars.add(id);
     starLabel(target,id);$('star-count').textContent=stars.size;
     if(!save('stars',stars))toast('浏览器限制存储，仅本次打开有效');
     else toast(stars.has(id)?'已收藏这个主题':'已取消收藏');
     if(active==='stars'&&!$('search').value.trim())render();
     return;
   }
   if(target.matches('.reader,.save')){
     const id=target.closest('article').id;
     recent=[id,...recent.filter(x=>x!==id)].slice(0,12);save('recent',recent);
   }
 });
 $('mobile-nav').addEventListener('change',e=>navigate(e.target.value,false));
 $('pair').addEventListener('click',()=>{pair=!pair;render()});
 $('type').addEventListener('change',render);
 $('search').addEventListener('input',()=>{focus='';render()});
 $('clear').addEventListener('click',()=>{$('search').value='';render();$('search').focus()});
 window.addEventListener('hashchange',()=>{if(!['#browse','#results'].includes(location.hash))navigate(location.hash.slice(1),true,false)});
 navigate(location.hash.slice(1),Boolean(location.hash),false);
})();
