(() => {
 const isEn=document.documentElement.lang.toLowerCase().startsWith('en');
 const navLinks=[...document.querySelectorAll('[data-chapter]')];
 const search=document.getElementById('chapter-search');
 const count=document.getElementById('search-count');
 const menu=document.getElementById('chapter-menu');
 const narrowLayout=matchMedia('(max-width:1000px)');
 const syncMenu=()=>{if(menu)menu.open=!narrowLayout.matches;};
 narrowLayout.addEventListener('change',syncMenu);
 syncMenu();
 if(search&&count){
  const corpus=new Map(navLinks.map(a=>[a.dataset.chapter,a.textContent.toLowerCase()]));
  search.addEventListener('input',()=>{
   const term=search.value.trim().toLowerCase();let found=0;
   for(const a of navLinks){a.hidden=Boolean(term&&!corpus.get(a.dataset.chapter).includes(term));if(!a.hidden)found++;}
   count.textContent=term?(isEn?`${found} matching chapters`:`${found} 个相关章节`):'';
  });
 }
 const here=location.pathname;
 const samePageLinks=[];
 for(const a of navLinks){
  const target=new URL(a.href,location.href);
  if(target.pathname===here && document.getElementById(a.dataset.chapter)){
   samePageLinks.push({link:a,el:document.getElementById(a.dataset.chapter)});
  }
  a.addEventListener('click',()=>{if(narrowLayout.matches&&menu)menu.open=false;});
 }
 if(samePageLinks.length===1){
  samePageLinks[0].link.classList.add('active');
  samePageLinks[0].link.setAttribute('aria-current','page');
 }else if(samePageLinks.length>1){
  const setActive=(id)=>{
   for(const item of samePageLinks){
    const on=item.link.dataset.chapter===id;
    item.link.classList.toggle('active',on);
    if(on)item.link.setAttribute('aria-current','page');
    else item.link.removeAttribute('aria-current');
   }
  };
  const initialId=(location.hash||'').slice(1);
  setActive(samePageLinks.some(x=>x.link.dataset.chapter===initialId)?initialId:samePageLinks[0].link.dataset.chapter);
  const io=new IntersectionObserver((entries)=>{
   const visible=entries.filter(e=>e.isIntersecting).sort((a,b)=>a.boundingClientRect.top-b.boundingClientRect.top);
   if(visible.length)setActive(visible[0].target.id);
  },{rootMargin:'-12% 0px -70% 0px',threshold:0});
  for(const item of samePageLinks)io.observe(item.el);
  window.addEventListener('hashchange',()=>{const id=(location.hash||'').slice(1);if(id)setActive(id);});
 }
 const dialog=document.getElementById('diagram-view');
 const canvas=document.getElementById('diagram-canvas');
 if(dialog&&canvas){
  const closeDialog=()=>{dialog.close();canvas.replaceChildren();};
  document.getElementById('diagram-close')?.addEventListener('click',closeDialog);
  document.getElementById('diagram-size')?.addEventListener('click',e=>{const actual=canvas.classList.toggle('actual');e.target.textContent=actual?(isEn?'Fit window':'适应窗口'):(isEn?'Actual size':'原始尺寸');});
  dialog.addEventListener('click',e=>{if(e.target===dialog)closeDialog();});
  for(const figure of document.querySelectorAll('figure.am-diagram')){
   const svg=figure.querySelector('svg, img');if(!svg)continue;
   const actions=document.createElement('div');actions.className='diagram-actions';
   const button=document.createElement('button');button.type='button';button.textContent=isEn?'Enlarge':'放大查看';
   button.addEventListener('click',()=>{canvas.classList.remove('actual');const sizeBtn=document.getElementById('diagram-size');if(sizeBtn)sizeBtn.textContent=isEn?'Actual size':'原始尺寸';canvas.replaceChildren(svg.cloneNode(true));const titleEl=document.getElementById('diagram-title');if(titleEl)titleEl.textContent=svg.getAttribute('aria-label')||svg.getAttribute('alt')||(isEn?'Diagram':'图示');dialog.showModal();});
   actions.append(button);figure.prepend(actions);
  }
 }
 // 离线轻量语法高亮（单遍词法扫描，支持 Python / Go / JS / 伪代码，不影响复制纯文本）
 const esc=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
 const TOKEN_RE=/(\/\/[^\n]*|#[^\n]*)|("""[\s\S]*?"""|'''[\s\S]*?'''|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*')|(@[A-Za-z_][\w.]*)|\b(func|var|const|type|struct|interface|package|import|from|class|def|async|await|return|if|else|elif|for|in|range|with|as|try|except|raise|pass|defer|go|select|case|default|lambda|not|and|or|is)\b|\b(None|True|False|nil|true|false|self|error|string|int|bool|dict|list|bytes|float|HTTP)\b|\b([A-Z][A-Za-z0-9_]*)\b(?=\s*[\({.:,\]]|\s|$)|\b([A-Za-z_]\w*)(?=\s*\()|\b(\d+(?:\.\d+)?)\b/g;
 const highlightCode=(raw)=>{
  let out='',last=0;
  TOKEN_RE.lastIndex=0;
  for(const m of raw.matchAll(TOKEN_RE)){
   out+=esc(raw.slice(last,m.index));
   const [full,cmt,str,dec,kw,lit,typ,fn,num]=m;
   if(cmt)out+=`<span class="tok-comment">${esc(cmt)}</span>`;
   else if(str)out+=`<span class="tok-string">${esc(str)}</span>`;
   else if(dec)out+=`<span class="tok-decorator">${esc(dec)}</span>`;
   else if(kw)out+=`<span class="tok-keyword">${esc(kw)}</span>`;
   else if(lit)out+=`<span class="tok-const">${esc(lit)}</span>`;
   else if(typ)out+=`<span class="tok-type">${esc(typ)}</span>`;
   else if(fn)out+=`<span class="tok-func">${esc(fn)}</span>`;
   else if(num)out+=`<span class="tok-number">${esc(num)}</span>`;
   else out+=esc(full);
   last=m.index+full.length;
  }
  return out+esc(raw.slice(last));
 };
 for(const code of document.querySelectorAll('pre code')){
  const raw=code.textContent;
  code.innerHTML=highlightCode(raw);
  const pre=code.closest('pre');
  const block=pre.closest('.am-codeblock')||pre.parentElement;
  const header=block.querySelector('.am-code-head');
  const button=document.createElement('button');button.className='code-copy';button.type='button';button.textContent=isEn?'Copy code':'复制代码';
  button.addEventListener('click',async()=>{try{await navigator.clipboard.writeText(raw);button.textContent=isEn?'Copied':'已复制';setTimeout(()=>button.textContent=isEn?'Copy code':'复制代码',1400);}catch{const range=document.createRange();range.selectNodeContents(code);const selection=window.getSelection();selection.removeAllRanges();selection.addRange(range);button.textContent=isEn?'Selected, press Ctrl+C':'已选中，请复制';}});
  (header||block).append(button);
 }
})();
