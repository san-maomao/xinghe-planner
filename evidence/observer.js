// 可选。供审阅本题样例页面时核对读数。只检查当前页面和本应用的存储项，不发送数据。
(function probe() {
  const one=q=>document.querySelector(q), many=q=>[...document.querySelectorAll(q)];
  const text=q=>one(q).textContent.trim().replace(/\s+/g,' ');
  const pick=q=>one(q)?.getAttribute('aria-label')||'';
  const box=n=>{
    const b=n.getBoundingClientRect();
    return [b.left,b.top,b.width,b.height].map(v=>Math.round(v*10)/10);
  };
  const active=document.activeElement;
  const geometry=(()=>{
 const qa=q=>[...document.querySelectorAll(q)];
 const rect=o=>o.getBoundingClientRect();
 const boxes=qa('.goal,.mini-kpis,.brand,nav,.field,.panel,.btn,#cards,.plans,.title,.top,.tagline,.headline,footer,#readout,.months,.goal-total,.goal-meta,.goal-foot,.current,.controls,.month,#net,.goal-title,h1,h2');
 const wide=boxes.filter(o=>o.clientWidth&&o.scrollWidth-o.clientWidth>2).map(e=>(e.id||e.className)+':'+(e.scrollWidth-e.clientWidth));
 const pairs=qa('.goal').map(el=>{
 let r=rect(el.querySelector('img'));
 let last=rect(el.querySelector('.goal-total span:last-child'));
 let label=rect(el.querySelector('.goal-title span'));
 let cross=rect(el.querySelector('.goal-total strong'));
 return [label,last,cross].some(t=>t.right>r.left+3&&t.top<r.bottom-6);
 });
 const bounds=qa('main button,nav a,input,.goal img').filter(n=>n.getClientRects().length&&(rect(n).left<-.1||rect(n).right>document.documentElement.clientWidth+.2)).map(n=>n.tagName+':'+n.id);
 const card=qa('.goal').map(g=>Math.round(rect(g).top));
 const face=rect(document.querySelector('.forecast')), budget=rect(document.querySelector('.budget'));
 return {width:innerWidth,height:innerHeight,client:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth,wide,pairs,bounds,goalY:card,panels:[Math.round(face.top),Math.round(budget.top)]};
})();
  const dom=one('#modal');
  const sample=['.top','.titlebar','.hero','.big-num','.forecast','.budget','#plot','#readout','.goal','#compare'];
  const current=one('#plans [aria-pressed=true]');
  const stored=localStorage.getItem('xinghe.family.plans.v1');
  return {
    viewport:geometry,
    boxes:Object.fromEntries(sample.map(s=>[s,box(one(s))])),
    selected:current.dataset.plan,
    months:many('.month').length,
    month:Number(one('.month[aria-pressed=true]').dataset.month),
    view:one('#views [aria-pressed=true]').dataset.view,
    budget:many('input[type=range]').map(s=>Number(s.value)),
    numeric:many('.amount input').map(s=>s.value),
    labels:many('.field label[for]').map(s=>s.innerText),
    values:Object.fromEntries(['net','rate','income','spend','average','flex','goal-count','insight','storage'].map(id=>[id,text('#'+id)])),
    balances:many('.goal-total .money').map(t=>t.innerText),
    progress:many('[role=progressbar]').map(t=>t.getAttribute('aria-valuenow')),
    estimates:many('.goal-foot span').map(e=>e.innerText),
    monthly:many('#readout b').map(t=>t.innerText),
    comparisons:many('#comparison tr').map(e=>[...e.children].map(n=>n.innerText.trim())),
    store:stored?JSON.parse(stored):null,
    focus:{id:active.id,label:active.getAttribute('aria-label')||active.tagName,outline:getComputedStyle(active).outlineStyle,visible:active.matches(':focus-visible')},
    logosLoaded:many('img').length===4 && many('img').every(n=>n.complete && n.naturalWidth>0),
    chart:{points:many('#plot svg circle').length,lines:many('#plot path[stroke]').length,names:text('#legend')},
    dialog:dom.open?{title:text('#dialog-title'),rows:many('#dialog-body tbody tr').length,width:dom.getBoundingClientRect().width,overflow:one('#dialog-body').scrollWidth-one('#dialog-body').clientWidth}:null
  };
})();
