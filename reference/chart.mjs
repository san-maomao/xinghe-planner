// 可视区域和按钮共用同一横向比例；纵轴留出零线，便于识别缺口。
const SVG='http://www.w3.org/2000/svg';
function el(parent,tag,attrs,content) {
  const item=document.createElementNS(SVG,tag);
  for (const [key,val] of Object.entries(attrs)) item.setAttribute(key,String(val));
  if(content!=null)item.textContent=content;
  parent.append(item);
  return item;
}
function nice(n) {
  const b=10**Math.floor(Math.log10(n));
  return [1,1.5,2,2.5,3,4,5,6,8,10].find(x=>x*b>=n)*b;
}
const teal='#137b67', amber='#b55d1a';
export function graph(container,buttons,rows,view,month) {
  const w=container.clientWidth,h=container.clientHeight;
  if(w<40||h<25)return;
  const left=parseFloat(getComputedStyle(buttons).marginLeft),top=10,bottom=h-9;
  const step=(w-left)/12;
  const key=view==='flow'?['income','spend']:['cumulative'];
  const values=rows.flatMap(row=>key.map(k=>row[k]/100));
  const hi=Math.max(0,...values), lo=Math.min(0,...values);
  const grid=nice(Math.max((hi-lo)/4,1));
  const max=hi||lo?Math.ceil(hi/grid)*grid:grid, min=Math.floor(lo/grid)*grid;
  const x=i=>left+(i+.5)*step,y=v=>bottom-(v-min)*(bottom-top)/(max-min);
  const svg=el(document.createDocumentFragment(),'svg',{width:w,height:h,viewBox:`0 0 ${w} ${h}`});
  const defs=el(svg,'defs',{});
  const grad=el(defs,'linearGradient',{id:'tint',x1:0,y1:0,x2:0,y2:1});
  el(grad,'stop',{offset:'0%','stop-color':teal,'stop-opacity':.17});
  el(grad,'stop',{offset:'100%','stop-color':teal,'stop-opacity':.012});
  const fmt=v=>Math.abs(v)>=1000?(v/1000)+'k':v;
  for(let v=min;v<=max;v+=grid){
    const zero=v===0;
    el(svg,'line',{x1:left,x2:w,y1:y(v),y2:y(v),stroke:zero?'#c6d7cc':'#deE6df','stroke-dasharray':zero?'none':'4 4'});
    el(svg,'text',{x:left-(left<40?5:11),y:y(v)+4,'text-anchor':'end'},left<40?fmt(v):v.toLocaleString('en-US'));
  }
  const pick=month-1;
  el(svg,'rect',{x:x(pick)-step*.42,y:1,width:step*.84,height:h-3,rx:6,fill:'#ecf3ec'});
  el(svg,'line',{x1:x(pick),x2:x(pick),y1:top,y2:bottom,stroke:'#92b1a4','stroke-dasharray':'3 4'});
  key.forEach((k,j)=>{
    const color=j?amber:teal;
    const p=rows.map((row,i)=>[x(i),y(row[k]/100)]);
    const d=p.map(([a,b],i)=>(i?'L':'M')+a+' '+b).join(' ');
    if(!j)el(svg,'path',{d:d+`L${x(11)} ${y(0)}L${x(0)} ${y(0)}Z`,fill:'url(#tint)'});
    el(svg,'path',{d,fill:'none',stroke:color,'stroke-width':2.65,'stroke-linejoin':'round','stroke-linecap':'round','stroke-dasharray':j?'6 5':'none'});
    for(const [i,[a,b]] of p.entries()){
      const size=i===pick?5:3;
      if(i===pick)el(svg,'circle',{cx:a,cy:b,r:9,fill:color,opacity:.15});
      const shape=j?{x:a-size,y:b-size,width:2*size,height:2*size,rx:1.2}:{cx:a,cy:b,r:size};
      el(svg,j?'rect':'circle',{...shape,stroke:i===pick?'#fff':color,'stroke-width':2,fill:i===pick?color:'#fff'});
    }
  });
  container.replaceChildren(svg);
}

export function hitMonth(event,container,buttons){
  const box=container.getBoundingClientRect(), left=parseFloat(getComputedStyle(buttons).marginLeft);
  return Math.max(1,Math.min(12,Math.floor((event.clientX-box.left-left)*12/(box.width-left))+1));
}
