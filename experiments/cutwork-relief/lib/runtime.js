const NS='http://www.w3.org/2000/svg';
const palette=Object.freeze({blue:['#284b78','#1b365b'],blueShade:['#203a5d','#172c48'],red:['#ba4d37','#823725'],redShade:['#943b2b','#733025'],saffron:['#ce9f43','#9b6b27'],cream:['#f4db9f','#ba985e'],leaf:['#466752','#324b3e'],leafShade:['#345443','#263f33'],ink:['#343335','#242326']});
const el=(tag,attrs,parent)=>{
  const node=document.createElementNS(NS,tag);
  for(const [k,v] of Object.entries(attrs))node.setAttribute(k,String(v));
  parent?.append(node);return node;
};
const requirePath=d=>{if(typeof d!=='string'||!d.trim()||/NaN|Infinity|undefined/i.test(d))throw new Error('Invalid paper path');return d;};
const clamp=x=>Math.max(0,Math.min(1,x));

export function mountCutwork({art,slider,button,config,model}){
  const svg=el('svg',{viewBox:'0 0 640 420','aria-hidden':'true',xmlns:NS},art);
  const prefix=`cw-${[...document.querySelectorAll('svg')].indexOf(svg)}`;
  const defs=el('defs',{},svg);
  const shadow=el('filter',{id:`${prefix}-shadow`,x:'-22%',y:'-22%',width:'150%',height:'160%'},defs);
  el('feGaussianBlur',{stdDeviation:2.6},shadow);
  const grain=el('pattern',{id:`${prefix}-grain`,patternUnits:'userSpaceOnUse',width:103,height:107},defs);
  let seed=11943;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)|0;return (seed>>>0)/4294967296;};
  let light='',dark='';
  for(let i=0;i<580;i++){
    const x=(rnd()*103).toFixed(2),y=(rnd()*107).toFixed(2),dx=(.11+rnd()*.62).toFixed(2),dy=(.05+rnd()*.62).toFixed(2);
    if(i%3===0)light+=`M${x} ${y}l${dx} ${dy}`;else dark+=`M${x} ${y}l${dx} ${dy}`;
  }
  el('path',{d:light,stroke:'#ffedd7',opacity:.36,'stroke-width':.67},grain);
  el('path',{d:dark,stroke:'#453929',opacity:.35,'stroke-width':.57},grain);
  el('rect',{width:640,height:420,fill:'#f0e5cf'},svg);
  el('rect',{width:640,height:420,fill:`url(#${prefix}-grain)`,opacity:.38},svg);
  const root=el('g',{},svg);const paths=new Set();
  const group=(parent=root,transform='')=>el('g',transform?{transform}:{},parent);
  function cut(d,role,{parent=root,height=1}={}){
    requirePath(d);
    if(!Object.hasOwn(palette,role)||![0,1,2].includes(height))throw new Error(`Unknown paper role/layer: ${role}/${height}`);
    const [paint,edge]=palette[role];const g=group(parent);
    const drop=el('path',{d,fill:'#443322',filter:`url(#${prefix}-shadow)`,'fill-rule':'evenodd'},g);
    const lip=el('path',{d,fill:edge,'fill-rule':'evenodd'},g);
    const face=el('path',{d,fill:paint,'fill-rule':'evenodd'},g);
    const fiber=el('path',{d,fill:`url(#${prefix}-grain)`,opacity:.36,'fill-rule':'evenodd'},g);
    const handle=Object.freeze({g});paths.add(face);
    cutPaths.set(handle,[drop,lip,face,fiber]);
    lift(handle,height);return handle;
  }
  const cutPaths=new WeakMap();
  function crease(d,role='ink',parent=root){
    requirePath(d);
    if(!Object.hasOwn(palette,role))throw new Error(`Unknown crease role: ${role}`);
    const p=el('path',{d,fill:'none',stroke:palette[role][0],'stroke-width':1.5,opacity:.67,'stroke-linecap':'round','stroke-linejoin':'round'},parent);
    paths.add(p);return p;
  }
  function pin(x,y,parent=root){
    const p=group(parent,`translate(${x} ${y})`);
    cut('M6.7 0a6.7 6.7 0 1 1-13.4 0 6.7 6.7 0 1 1 13.4 0z','ink',{parent:p,height:0});
    cut('M4.6-.7a4.6 4.6 0 1 1-9.2 0 4.6 4.6 0 1 1 9.2 0z','saffron',{parent:p,height:0});
    crease('M-2.4 .45l4.8-2.25','ink',p);
    return p;
  }
  function recut(shape,d){requirePath(d);const list=cutPaths.get(shape);if(!list)throw new Error('recut expects a paper shape');for(const p of list)p.setAttribute('d',d);}
  function lift(shape,value){
    const list=cutPaths.get(shape);
    if(!list||!Number.isFinite(value)||value<0||value>2)throw new Error('lift needs a sheet handle and relative lift 0..2');
    const [drop,lip]=list;
    drop.setAttribute('transform',`translate(${1.8+value*2.7} ${2.8+value*3.1})`);
    drop.setAttribute('opacity',String(.26+value*.042));
    lip.setAttribute('transform','translate(.8 2.05)');
  }
  const set=(g,t)=>{if(/NaN|Infinity|undefined/.test(t))throw new Error('Invalid paper transform');g.setAttribute('transform',t);};
  const turn=(g,a,x=0,y=0)=>set(g,`rotate(${a} ${x} ${y})`);
  const shift=(g,x,y)=>set(g,`translate(${x} ${y})`);
  const matrix=(g,a,b,c,d,e,f)=>set(g,`matrix(${a} ${b} ${c} ${d} ${e} ${f})`);
  const api=Object.freeze({root,group,cut,crease,pin,turn,shift,matrix,recut,lift});
  const pose=model(api);
  if(typeof pose!=='function')throw new Error('model() must return pose(v)');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let current=0,target=0,raf=0,visible=true,start=null,drag=null,metrics=pose(0);
  art.dataset.pose='0';
  function apply(v){current=v;metrics=pose(v);art.dataset.pose=String(v);}
  function wake(){if(visible&&!raf)raf=requestAnimationFrame(tick);}
  function tick(now){
    raf=0;if(!visible)return;
    if(reduced.matches){start=null;apply(target);return;}
    if(start){
      const p=clamp((now-start.time)/850);
      if(p===1){start=null;apply(target);}
      else apply(start.v+(target-start.v)*p*p*(3-2*p));
    }else{
      const next=current+(target-current)*.28;
      apply(Math.abs(next-target)<.0008?target:next);
    }
    if(current!==target)wake();
  }
  function seek(v,fromButton=false){
    target=clamp(v);slider.value=Math.round(target*100);
    slider.setAttribute('aria-valuetext',target===0?config.open:target===1?config.closed:`${Math.round(target*100)}% ${config.progress}`);
    button.textContent=target>.55?config.reverse:config.forward;
    start=fromButton?{v:current,time:performance.now()}:null;
    if(reduced.matches){start=null;apply(target);}else wake();
  }
  new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting;if(visible&&current!==target)wake();
    if(!visible&&raf){cancelAnimationFrame(raf);raf=0;}
  }).observe(art);
  reduced.addEventListener('change',wake);
  slider.addEventListener('input',()=>seek(Number(slider.value)/100));
  button.addEventListener('click',()=>seek(target>.55?0:1,true));
  svg.addEventListener('pointerdown',e=>{drag={id:e.pointerId,x:e.clientX,from:target};svg.setPointerCapture(e.pointerId);});
  svg.addEventListener('pointermove',e=>{
    if(drag?.id===e.pointerId)seek(drag.from+(config.reverseDrag?e.clientX-drag.x:drag.x-e.clientX)/Math.min(svg.clientWidth*.55,310));
  });
  svg.addEventListener('lostpointercapture',()=>drag=null);
  if(new URLSearchParams(location.search).has('capture'))Object.defineProperty(art,'figureProbe',{value:v=>{
    const saved=current;apply(clamp(v));
    const result={metrics,svg:new XMLSerializer().serializeToString(svg),bounds:{min:[Infinity,Infinity],max:[-Infinity,-Infinity]}};
    const inverse=root.getScreenCTM()?.inverse();
    if(!inverse)throw new Error('Stage is not measurable');
    for(const node of paths){
      const m=inverse.multiply(node.getScreenCTM());const b=node.getBBox();
      for(const x of [b.x,b.x+b.width])for(const y of [b.y,b.y+b.height]){
        const p=new DOMPoint(x,y).matrixTransform(m);const coords=[p.x/320-1,p.y/210-1];
        coords.forEach((value,i)=>{result.bounds.min[i]=Math.min(result.bounds.min[i],value);result.bounds.max[i]=Math.max(result.bounds.max[i],value);});
      }
    }
    apply(saved);return result;
  }});
}
