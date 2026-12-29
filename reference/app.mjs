import {readYear,checkConfig,defaults,restore,project} from './model.mjs';
import {icon} from './icons.mjs';
import {graph,hitMonth} from './chart.mjs';

const $=q=>document.querySelector(q);
const each=(q,fn)=>document.querySelectorAll(q).forEach(fn);
const text=(q,s)=>{$(q).textContent=s;};
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const digits=(n,dp=0)=>n.toLocaleString('zh-CN',{minimumFractionDigits:dp,maximumFractionDigits:dp});
const price=(n,dp=n%100?2:0)=>(n<0?'−':'')+'¥'+digits(Math.abs(n)/100,dp);
function currency(n,dp=n%100?2:0) {
  return (n<0?'−':'')+'<span class="yen">¥</span>'+digits(Math.abs(n)/100,dp);
}
const key='xinghe.family.plans.v1';
const plot=$('#plot'), months=$('#months'), modal=$('#modal');
let cfg, rows, state, forecasts, active, original, toastTimer;
const selected=()=>cfg.plans.find(p=>p.id===state.plan);
function say(s) {
  const t=$('#toast');
  clearTimeout(toastTimer);
  t.textContent=s;
  t.hidden=false;
  toastTimer=setTimeout(()=>{t.hidden=true;},3000);
}
function status(label,ok=true) {
  const node=$('#storage');
  node.classList.toggle('bad',!ok);
  node.innerHTML=icon(ok?'saved':'info')+'<span>'+label+'</span>';
}
function load() {
  state=defaults(cfg);
  let value;
  try {value=localStorage.getItem(key);} catch {
    status('仅本次有效',false);
    return;
  }
  if(!value){status('本机样例');return;}
  try {
    state=restore(cfg,value);
    status('本机已保存');
  } catch {
    status('存档异常',false);
    say('未能读取存档，已显示初始方案。修改后将重新保存。');
  }
}
function persist(remove=false) {
  try {
    if(remove) localStorage.removeItem(key);
    else localStorage.setItem(key,JSON.stringify({version:cfg.version,year:cfg.year,...state}));
    status(remove?'本机样例':'本机已保存');
  } catch {
    status('未能保存',false);
    say(remove?'仅重置了本页，旧存档未能删除。':'当前浏览器无法保存，修改仅在本页有效。');
  }
}
function etaLabel(n){
  if(n===null)return '10 年内未达标';
  if(n===0)return '期初已达标';
  return `预计 ${cfg.year+Math.floor((n-1)/12)} 年 ${(n-1)%12+1} 月达标`;
}
function initControls() {
  each('[data-icon]',n=>{n.innerHTML=icon(n.dataset.icon);});
  $('#year').textContent=cfg.year+' 年';
  $('#plans').innerHTML=cfg.plans.map(p=>`<button type="button" data-plan="${p.id}">${icon(p.id)}${esc(p.name)}</button>`).join('');
  months.innerHTML=rows.map(r=>`<button class="month" data-month="${r.month}" aria-label="${r.month} 月">${r.month}<span class="suffix">月</span></button>`).join('');
  $('#controls').innerHTML=cfg.categories.map((c,i)=>`
  <div class="field">
    <div class="ctl-head">
      <label for="slider-${i}"><span class="tile">${icon(c.id)}</span>${esc(c.name)}</label>
      <label class="amount"><span aria-hidden="true">¥</span>
        <input id="number-${i}" type="text" inputmode="numeric" autocomplete="off" maxlength="10" aria-label="${esc(c.name)}金额（元）" aria-describedby="limits-${i}">
      </label>
    </div>
    <span id="limits-${i}" class="sr">每月 ${c.min} 至 ${c.max} 元，每次 ${cfg.step} 元，按回车应用。</span>
    <input type="range" id="slider-${i}" min="${c.min}" max="${c.max}" step="${cfg.step}" aria-describedby="limits-${i}">
  </div>`).join('');
  cfg.categories.forEach((c,i)=>{
    const slider=$('#slider-'+i), entry=$('#number-'+i);
    const commit=raw=>{
      const current=state.values[state.plan][i];
      if(!/^-?(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d+)?$/.test(raw.trim())){
        entry.value=digits(current);
        say('请输入数字，已保留原金额。');
        return;
      }
      const n=Number(raw.replaceAll(',',''));
      const v=Math.min(c.max,Math.max(c.min,c.min+Math.round((n-c.min)/cfg.step)*cfg.step));
      if(n!==v) say(`按范围与 ${cfg.step} 元步长，已调整到 ${price(v*100)}。`);
      if(current===v){entry.value=digits(v);return;}
      state.values[state.plan][i]=v;
      render();
      persist();
    };
    slider.addEventListener('input',()=>commit(slider.value));
    entry.addEventListener('focus',()=>{entry.value=String(state.values[state.plan][i]);entry.select();});
    entry.addEventListener('blur',()=>commit(entry.value));
    entry.addEventListener('keydown',e=>{
      if(e.isComposing)return;
      if(e.key==='Escape')entry.value=String(state.values[state.plan][i]);
      if(['Enter','Escape'].includes(e.key)){e.preventDefault();entry.blur();slider.focus({preventScroll:true});}
      if(['ArrowUp','ArrowDown'].includes(e.key)){
        e.preventDefault();
        const n=Number(entry.value.replaceAll(',',''));
        entry.value=String(Math.max(c.min,Math.min(c.max,(Number.isFinite(n)?n:state.values[state.plan][i])+(e.key==='ArrowUp'?cfg.step:-cfg.step))));
      }
    });
  });
}
function render() {
  forecasts=Object.fromEntries(cfg.plans.map(p=>[p.id,project(rows,cfg,state.values[p.id])]));
  active=forecasts[state.plan];
  const {net,rate,income,spend,flex}=active;
  each('[data-plan]',b=>b.setAttribute('aria-pressed',b.dataset.plan===state.plan));
  text('#net-title',net<0?'预计全年缺口':'预计全年结余');
  $('#net').innerHTML=currency(net);
  $('#net').classList.toggle('neg',net<0);
  text('#rate',rate===null?'结余率 —':'结余率 '+(rate*100).toFixed(1)+'%');
  $('#rate').classList.toggle('neg',net<0);
  text('#average','月均 '+price(net/12,0));
  $('#income').innerHTML=currency(income);
  $('#spend').innerHTML=currency(spend);
  $('#flex').innerHTML=currency(flex);
  state.values[state.plan].forEach((n,i)=>{
    const slider=$('#slider-'+i), entry=$('#number-'+i);
    slider.value=String(n);
    slider.setAttribute('aria-valuetext',digits(n)+' 元');
    slider.style.setProperty('--level',((n-Number(slider.min))/(Number(slider.max)-Number(slider.min))*100)+'%');
    entry.value=digits(n);
  });
  drawMonth();
  drawGoals();
  compare();
  text('#announce',`${selected().name}情景，月预算 ${price(flex)}，全年结余 ${price(net)}。`);
}
function drawMonth(m=state.month) {
  each('[data-view]',b=>b.setAttribute('aria-pressed',String(state.view===b.dataset.view)));
  const flow=state.view==='flow';
  $('#legend').innerHTML=flow?'<span>收入</span><span class="expense">支出</span>':'<span>累计结余</span>';
  each('.month',b=>{
    const on=m===+b.dataset.month;
    b.setAttribute('aria-pressed',String(on));
    b.tabIndex=on?0:-1;
  });
  graph(plot,months,active.months,state.view,m);
  const row=active.months[m-1];
  const info=flow?[['收入',row.income],['支出',row.spend],['结余',row.net]]:[['当月结余',row.net],['当月缺口结转',row.gap],['累计结余',row.cumulative]];
  $('#readout').innerHTML=`<strong>${m} 月</strong>`+info.map(([label,n],i)=>`<span><span class="sr">${m} 月</span>${label}<b class="${n<0?'neg':i===2?'surplus':''}">${price(n)}</b></span>`).join('');
}
function drawGoals(){
  text('#goal-count','年内预计达标 '+active.eta.filter(n=>n!==null&&n<=12).length+' / '+cfg.goals.length);
  const previous=document.activeElement?.dataset.goal;
  $('#cards').innerHTML=cfg.goals.map((g,i)=>{
    const end=active.end[i], target=g.target*100;
    const pct=end===target?'100':Math.min(99.9,Math.round(end/target*1000)/10);
    return `<article class="goal">
      <img alt="" src="./art/${g.id}.svg">
      <div class="goal-title"><h3>${esc(g.name)}</h3><span>${g.weight}% 配比</span></div>
      <div class="goal-total"><span class="sr">预计年末</span><strong class="money">${currency(end)}</strong><span>/ ${price(target)}</span></div>
      <div class="track" role="progressbar" aria-label="${esc(g.name)}年末达成率" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"><span style="width:${pct}%"></span></div>
      <div class="goal-meta"><span>年末达成率</span><strong>${pct}%</strong></div>
      <div class="goal-foot"><span>${etaLabel(active.eta[i])}</span><button class="textbtn" data-goal="${i}" aria-label="查看${esc(g.name)}逐月明细">详情 ${icon('next')}</button></div>
    </article>`;
  }).join('');
  if(previous!=null)$('#cards [data-goal="'+previous+'"]')?.focus({preventScroll:true});
}
function table(headers,records,klass='') {
  return `<table class="stack ${klass}"><thead><tr>${headers.map(h=>'<th scope="col">'+h+'</th>').join('')}</tr></thead><tbody>`+
    records.map(([on,cells])=>`<tr class="${on?'active-row':''}"><th scope="row">${cells[0]}</th>${cells.slice(1).map((c,i)=>`<td data-label="${headers[i+1]}">${c}</td>`).join('')}</tr>`).join('')+'</tbody></table>';
}
function compare(){
  const headers=['情景','每月预算','全年结余','应急金 · 年末','教育金 · 年末','养老储备 · 年末','选择'];
  $('#comparison').innerHTML=table(headers,cfg.plans.map(p=>{
    const f=forecasts[p.id], on=p.id===state.plan;
    const option=on?`<span class="current">${icon('check')}当前情景</span>`:`<button class="btn" data-use="${p.id}">使用${esc(p.name)}</button>`;
    return [on,[`<span class="cell-name">${icon(p.id)}${esc(p.name)}</span>`,price(f.flex),price(f.net),...f.end.map(n=>price(n)),option]];
  }));
  const delta=active.net-original.net;
  const comparison=delta===0?'当前方案与初始均衡方案的全年结余相同。':`与初始均衡方案相比，全年结余${delta>0?'增加':'减少'} ${price(Math.abs(delta))}。`;
  const deficits=active.months.filter(m=>m.net<0);
  const worst=deficits.sort((a,b)=>a.net-b.net)[0];
  const note=worst?`${deficits.length} 个月收不抵支，${worst.month} 月缺口最大，为 ${price(-worst.net)}。`:'各月收支均能平衡。';
  text('#insight',comparison+' '+note+` 全年模拟划拨费 ${price(active.fees,2)}，年末待补缺口 ${price(active.gap)}。`);
}

function showDialog(which,idx=0){
  const head=$('#dialog-title'),body=$('#dialog-body');
  const plan=esc(selected().name);
  const math=which==='math', reset=which==='reset';
  modal.classList.toggle('compact',reset);
  if(reset){
    head.textContent='重置全部方案？';
    body.innerHTML=`<p>三个情景里的预算、选定月份和图表都会恢复到初始设置。只清除这个看板的本机存档。</p>
      <div class="foot-actions"><button class="btn" id="cancel">取消</button><button class="btn primary" id="confirm">确认重置</button></div>`;
    $('#cancel').onclick=()=>modal.close();
    $('#confirm').onclick=()=>{
      modal.close();
      state=defaults(cfg);render();persist(true);
    };
  } else if(math) {
    head.textContent='计算与分配规则';
    body.innerHTML=`<h3>先看家庭收支</h3>
      <p>每月结余 = 当月收入 − 住房 − 其他必要支出 − 一次性支出 − 三类可调预算。全年结余按月相加，结余率为全年结余除以全年收入。收入为零时不显示比率。</p>
      <h3>再分配给目标</h3>
      <p>负结余记作待补缺口，不动用已有储蓄。之后的正结余先补缺口，再按 ${(cfg.feeBps/100).toFixed(2)}% 扣除模拟划拨费，四舍五入到分。这个教学假设不改变上方的收支统计。</p>
      <p>净额按 ${cfg.goals.map(g=>esc(g.name)+' '+g.weight+'%').join('、')} 分配。前两份向下取整到分，末份取剩余。各项目达到目标后封顶，溢出按卡片从左到右的次序补入其余目标。全部达标后转为留存。</p>
      <h3>如何推算时间</h3>
      <p>从 ${cfg.year} 年 1 月起，按同一份年度收支逐年循环，最多推算 120 个月，记录首次达标月份。卡片余额只展示第一年末。期初已达标按第 0 月处理。</p>
      <p>当前${plan}情景可调预算为 ${price(active.flex)} / 月，年末留存 ${price(active.excess,2)}。金额单位为人民币，不计收益与通胀，所有数据均为合成样例，不构成投资建议。</p>`;
  } else if(which==='months'){
    head.textContent=cfg.year+' 年 · 月度明细';
    body.innerHTML=`<p>${plan}情景，单位为元。固定项包含住房、必要开支和一次性支出。缺口按月结转，分配额已扣模拟费。</p>`+
      table(['月份','收入','固定项','可调预算','结余','待补缺口','模拟费','分配额'],active.months.map(m=>[m.month===state.month,
        [m.month+' 月',...[m.income,m.fixed,m.flex,m.net,m.gap,m.fee,m.usable-m.fee].map(n=>price(n))]]));
  } else {
    const g=cfg.goals[idx],n=active.eta[idx];
    head.textContent=g.name+' · 年内进度';
    body.innerHTML=`<p>${plan}情景，期初 ${price(g.opening*100)}，目标 ${price(g.target*100)}。${etaLabel(n)}${n>0?'（第 '+n+' 个月）':''}。</p>`+
      table(['月份','本月转入','月末余额','距目标还差'],active.months.map(m=>[m.month===state.month,
        [m.month+' 月',price(m.amounts[idx],2),price(m.balance[idx],2),price(g.target*100-m.balance[idx],2)]]));
  }
  if(reset)body.removeAttribute('tabindex');
  modal.showModal();
  body.scrollTop=0;
  if(reset) $('#cancel').focus();
  else {
    body.tabIndex=0;
    $('#close').focus();
    const row=body.querySelector('.active-row');
    if(row && state.month>1) {
      const dist=row.getBoundingClientRect().top-body.getBoundingClientRect().top;
      if(dist+row.offsetHeight>body.clientHeight) body.scrollTop=dist-18;
    }
  }
}
function exportCSV(){
  const header=['年度','情景','月份','收入','固定项','一次性支出（含在固定项）',...cfg.categories.map(c=>c.name),'可调预算','总支出','结余','累计结余','待补缺口','可用金额','模拟费',...cfg.goals.map(g=>g.name+'转入'),...cfg.goals.map(g=>g.name+'余额'),'留存'];
  const data=active.months.map(m=>[cfg.year,selected().name,m.month,
    ...[m.income,m.fixed,m.extra,...state.values[state.plan].map(v=>v*100),m.flex,m.spend,m.net,m.cumulative,m.gap,m.usable,m.fee,...m.amounts,...m.balance,m.excess].map(v=>(v/100).toFixed(2))]);
  const quote=v=>'"'+String(v).replace(/^([=+@\t\r]|-[^0-9])/,"'$1").replaceAll('"','""')+'"';
  const content=[header,...data].map(row=>row.map(quote).join(',')).join('\r\n');
  const href=URL.createObjectURL(new Blob(['\ufeff',content],{type:'text/csv;charset=utf-8'}));
  const a=document.createElement('a');
  a.href=href;a.download='星禾-'+cfg.year+'-'+selected().name+'-月度明细.csv';
  document.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(href),2000);
  say('已请求导出当前情景的 12 个月明细。');
}
function pickMonth(n,focus=false){
  state.month=n;
  drawMonth();persist();
  if(focus) months.children[n-1].focus({preventScroll:true});
}
function choosePlan(id){
  if(state.plan===id)return;
  state.plan=id;render();persist();
}
function setEvents(){
  $('#plans').onclick=e=>{
    const b=e.target.closest('[data-plan]');
    if(b)choosePlan(b.dataset.plan);
  };
  $('#comparison').onclick=e=>{
    const b=e.target.closest('[data-use]');
    if(!b)return;
    choosePlan(b.dataset.use);
    $('#plans [aria-pressed="true"]').focus({preventScroll:true});
    $('#overview').scrollIntoView();
  };
  $('#restore').onclick=()=>{
    state.values[state.plan]=[...selected().budget];
    render();persist();say('已恢复'+selected().name+'情景的预设预算。');
  };
  $('#reset').onclick=()=>showDialog('reset');
  $('#export').onclick=exportCSV;
  $('#close').onclick=()=>modal.close();
  each('[data-open]',b=>b.onclick=()=>showDialog(b.dataset.open));
  $('#cards').onclick=e=>{
    const b=e.target.closest('[data-goal]');
    if(b)showDialog('goal',Number(b.dataset.goal));
  };
  $('#views').onclick=e=>{
    const b=e.target.closest('[data-view]');
    if(!b)return;
    state.view=b.dataset.view;drawMonth();persist();
  };
  months.onclick=e=>{
    const b=e.target.closest('[data-month]');
    if(b)pickMonth(+b.dataset.month,true);
  };
  months.onkeydown=e=>{
    const n=+e.target.dataset.month||state.month;
    const next={ArrowLeft:n===1?12:n-1,ArrowRight:n===12?1:n+1,Home:1,End:12}[e.key];
    if(next){e.preventDefault();pickMonth(next,true);}
  };
  plot.onclick=e=>pickMonth(hitMonth(e,plot,months));
  let preview=0;
  plot.onpointermove=e=>{
    if(e.pointerType!=='mouse')return;
    const n=hitMonth(e,plot,months);
    if(preview!==n && !months.contains(document.activeElement)){preview=n;drawMonth(n);}
  };
  plot.onpointerleave=()=>{preview=0;drawMonth();};
  new ResizeObserver(()=>drawMonth()).observe(plot);
  function updateNav(){
    const nearEnd=window.innerHeight+window.scrollY>=document.documentElement.scrollHeight-5;
    const hash=location.hash;
    const y=window.innerHeight*.45;
    const section=window.scrollY<50?'#overview':
      nearEnd && hash==='#goals' && $('#goals').getBoundingClientRect().top>=-25?'#goals':
      nearEnd||$('#compare').getBoundingClientRect().top<y?'#compare':
      $('#goals').getBoundingClientRect().top<y?'#goals':'#overview';
    each('nav a',a=>a.hash===section?a.setAttribute('aria-current','location'):a.removeAttribute('aria-current'));
  }
  addEventListener('scroll',updateNav,{passive:true});
  addEventListener('hashchange',updateNav);
  updateNav();
}
async function data(name){
  const res=await fetch('./data/'+name,{cache:'no-store'});
  if(!res.ok)throw new Error('无法读取 '+name);
  return res.text();
}
async function main(){
  const [csv,json]=await Promise.all([data('cashflow.csv'),data('assumptions.json')]);
  rows=readYear(csv);cfg=checkConfig(JSON.parse(json));
  original=project(rows,cfg,cfg.plans.find(p=>p.id==='balance').budget);
  initControls();load();
  $('#loading').hidden=true;$('#main').hidden=false;
  render();setEvents();
}
main().catch(e=>{
  $('#main').hidden=true;
  $('#loading').hidden=false;
  text('#loading','看板未载入。请用 README 中的本地服务启动，并检查 data 目录。 '+e.message);
  console.error(e);
});
