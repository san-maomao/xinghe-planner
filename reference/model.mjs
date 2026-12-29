// 金额输入用元。进入模型后全部用整数分，四舍五入只在指定边界发生。
export const total = xs => xs.reduce((a,b) => a+b,0);
const natural = x => Number.isSafeInteger(x) && x >= 0 && x <= 10000000;
const invariant = (cond, msg) => { if (!cond) throw new Error(msg); };

export function readYear(text) {
  const [header, ...lines] = text.trim().split(/\r?\n/);
  invariant(header === 'month,income,housing,essentials,one_off' && lines.length === 12, '请提供 12 个月的现金流，列名须与样例一致。');
  return lines.map((line,i) => {
    const fields = line.split(',');
    invariant(fields.length === 5 && fields.every(s => /^\d+$/.test(s) && natural(Number(s))), '现金流须为非负整数元。');
    const [month, income, housing, essentials, extra] = fields.map(Number);
    invariant(month === i+1, '月份须从 1 到 12，不能跳月或重复。');
    return {month, income:income*100, fixed:(housing+essentials+extra)*100, extra:extra*100};
  });
}

export function validBudget(cfg, values) {
  return Array.isArray(values) && values.length === cfg.categories.length && values.every((n,i) => {
    const {min,max}=cfg.categories[i];
    return Number.isSafeInteger(n) && n >= min && n <= max && (n-min)%cfg.step===0;
  });
}

export function checkConfig(cfg) {
  const is = (list, ids) => Array.isArray(list) && list.map(v => v.id).join(',')===ids && list.every(v=>typeof v.name==='string' && v.name.trim().length>0);
  invariant(natural(cfg.year) && cfg.year>=2000 && cfg.year<9900 && cfg.currency==='CNY'
    && cfg.version==='1.0' && cfg.horizonMonths===120 && natural(cfg.feeBps) && cfg.feeBps<=10000
    && natural(cfg.step) && cfg.step>0, '年度、币种、版本或费率设置不正确。');
  invariant(is(cfg.categories,'food,leisure,shopping') && cfg.categories.every(c=>natural(c.min)&&natural(c.max)&&c.min<c.max&&(c.max-c.min)%cfg.step===0), '支出分类有误。');
  invariant(is(cfg.plans,'relaxed,balance,lean') && cfg.plans.some(p=>p.id===cfg.defaultPlan)
    && cfg.plans.every(p=>validBudget(cfg,p.budget)), '请检查三个情景的金额、上下限和步长。');
  invariant(is(cfg.goals,'reserve,study,retire') && cfg.goals.every(v=>natural(v.target)&&v.target>0&&natural(v.opening)&&v.opening<=v.target && natural(v.weight))
    && total(cfg.goals.map(g=>g.weight))===100, '请检查目标与分配比例。');
  return cfg;
}

export function defaults(cfg) {
  return {plan:cfg.defaultPlan, values:Object.fromEntries(cfg.plans.map(p=>[p.id,[...p.budget]])),month:1,view:'flow'};
}

export function restore(cfg,json) {
  const s=JSON.parse(json);
  invariant(s && s.version===cfg.version && s.year===cfg.year && ['flow','trend'].includes(s.view)
    && Number.isInteger(s.month) && s.month>=1 && s.month<=12
    && cfg.plans.some(x=>x.id===s.plan) && cfg.plans.every(p=>validBudget(cfg,s.values?.[p.id])), '本机保存的方案格式有误。');
  return {plan:s.plan,values:Object.fromEntries(cfg.plans.map(p=>[p.id,[...s.values[p.id]]])),month:s.month,view:s.view};
}

// 按比例先分，再把封顶溢出按目标顺序补足。尾差全部进入最后一份。
function distribute(available, goals, balance) {
  const a=Math.floor(available*goals[0].weight/100);
  const b=Math.floor(available*goals[1].weight/100);
  const amounts=[a,b,available-a-b].map((q,j)=>Math.min(q,goals[j].target*100-balance[j]));
  let excess=available-total(amounts);
  for (const [j,g] of goals.entries()) {
    const more=Math.min(excess,g.target*100-balance[j]-amounts[j]);
    amounts[j]+=more;
    excess-=more;
    balance[j]+=amounts[j];
  }
  return {amounts,excess};
}

export function project(rows,cfg,budget) {
  invariant(validBudget(cfg,budget),'预算超出范围或不符合步长。');
  const flex=total(budget)*100;
  const {goals}=cfg;
  const balance=goals.map(g=>g.opening*100);
  const eta=goals.map(g=>g.opening===g.target ? 0 : null);
  const months=[];
  let gap=0, cumulative=0;
  for (let n=1; n<=cfg.horizonMonths; n++) {
    const {month,income,fixed,extra}=rows[(n-1)%12];
    const spend=fixed+flex, net=income-spend;
    const usable=Math.max(0,net-gap);
    gap=Math.max(0,gap-net);
    const fee=Math.floor((usable*cfg.feeBps+5000)/10000);
    const {amounts,excess}=distribute(usable-fee,goals,balance);
    goals.forEach((g,j)=>{
      if (eta[j]===null && balance[j]===g.target*100) eta[j]=n;
    });
    cumulative+=net;
    if (n<=12) months.push({month,income,fixed,extra,flex,spend,net,cumulative,gap,usable,fee,amounts,excess,balance:[...balance]});
    if (n>=12 && !eta.includes(null)) break;
  }
  const sum=field=>total(months.map(m=>m[field]));
  const income=sum('income'), net=sum('net');
  return {months,flex,income,spend:sum('spend'),net,rate:income===0?null:net/income,
    fees:sum('fee'),excess:sum('excess'),gap:months[11].gap,end:months[11].balance,eta};
}
