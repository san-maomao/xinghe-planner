// 可选的差分检查。只运行原创计算模块，完全离线，Node.js 18+。
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {checkConfig,readYear,project,validBudget,defaults,restore,total} from '../reference/model.mjs';

const read = rel => readFileSync(new URL(rel,import.meta.url),'utf8');
const config = checkConfig(JSON.parse(read('../inputs/assumptions.json')));
const csv = read('../inputs/cashflow.csv');
const rows=readYear(csv);
const expected=JSON.parse(read('../rubric/expected.json'));
for(const [name,v] of Object.entries(expected)){
  const run=project(rows,config,v.budget);
  for(const k of Object.keys(v).filter(k=>k!=='budget')) assert.deepEqual(run[k],v[k],name+' '+k);
  assert.equal(run.income,25350000);
  assert.equal(run.net,run.income-run.spend);
  assert.equal(run.flex,total(v.budget)*100);
  console.log(`PASS ${name}: 12 months, all monthly fields and three first-hit months${JSON.stringify(run.eta)}`);
}

// 不靠固定样例：改变单行收入、费率、达标初值和年度收入。
const base=config.plans[1].budget;
const edited=rows.map((row,i)=>i?row:{...row,income:row.income+12300});
const changed=project(edited,config,base);
assert.equal(changed.net,6564300);
assert.equal(changed.months[0].net,702300);
assert.equal(changed.months[0].fee,1756);
assert.equal(project(rows,{...config,feeBps:0},base).fees,0);
const full={...config,goals:config.goals.map(g=>({...g,opening:g.target}))};
const capped=project(rows,full,base);
assert.deepEqual(capped.eta,[0,0,0]);
assert(capped.months.every(m=>m.amounts.every(x=>x===0)));
assert.equal(capped.excess,capped.net-capped.fees);
const zero=project(rows.map(m=>({...m,income:0})),config,base);
assert.equal(zero.rate,null);
assert.equal(zero.gap,-zero.net);
assert.deepEqual(zero.eta,[null,null,null]);
console.log('PASS alternate income (+123 CNY), zero fee, goals full, zero income');

for(const bad of [csv.replace('2,18500','1,18500'),csv.replace('21400','-1'),csv.replace('21400',''),csv.trim().split('\n').slice(0,-1).join('\n')]){
  assert.throws(()=>readYear(bad));
}
assert(!validBudget(config,[2601,1400,1000]));
assert(!validBudget(config,[1000,0,0]));
assert(!validBudget(config,[2600,1400,Infinity]));
assert.throws(()=>checkConfig({...config,feeBps:-1}));
assert.throws(()=>checkConfig({...config,horizonMonths:5}));
const store={...defaults(config),year:config.year,version:config.version};
assert.deepEqual(restore(config,JSON.stringify(store)),defaults(config));
for(const invalid of ['{',null, 'null', JSON.stringify({...store,year:2000}),JSON.stringify({...store,month:0}),JSON.stringify({...store,values:{}})]){
  assert.throws(()=>restore(config,invalid));
}
console.log('PASS invalid inputs, malformed and stale storage');

let seed=8513;
const sample=n=>{seed=(1664525*seed+1013904223)>>>0;return seed%n;};
for(let i=0;i<250;i++){
  const values=config.categories.map(c=>c.min+config.step*sample(1+(c.max-c.min)/config.step));
  const r=project(rows,config,values);
  let running=0,gap=0;
  const balance=config.goals.map(g=>g.opening*100);
  for(const [idx,m] of r.months.entries()){
    running+=m.net;
    assert.equal(m.cumulative,running);
    assert.equal(m.usable-m.gap,m.net-gap);
    assert.equal(m.usable,m.fee+total(m.amounts)+m.excess);
    gap=m.gap;
    for(const [j,amount] of m.amounts.entries()){
      assert(amount>=0 && Number.isInteger(amount));
      balance[j]+=amount;
      assert.equal(m.balance[j],balance[j]);
      assert(balance[j]<=config.goals[j].target*100);
      assert.equal(balance[j]===config.goals[j].target*100,r.eta[j]!==null&&r.eta[j]<=idx+1);
    }
  }
  assert.equal(r.net,12552000-1200*total(values));
  assert.equal(total(r.end)-7300000+r.excess+r.fees,r.net+r.gap);
}
console.log('PASS 250 deterministic budget cases / 3000 monthly conservation checks (seed 8513)');
