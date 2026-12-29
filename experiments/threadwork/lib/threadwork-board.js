const NS='http://www.w3.org/2000/svg';
const colors=Object.freeze({
 ivory:['#c9b788','#eadcb2','#7f6d4a'],teal:['#588b83','#80bcb0','#284f4f'],verdigris:['#3e7565','#67a791','#21473e'],
 ochre:['#ad7843','#dcaa65','#6e482b'],rose:['#a36062','#d6978c','#623d3e'],shadow:['#34525a','#55737b','#1d3239']
});
function put(tag,attrs,parent){const n=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,String(v));parent?.append(n);return n;}
function path(d){if(typeof d!=='string'||/NaN|Infinity|undefined/.test(d))throw new Error('Invalid embroidery path');return d.trim()?d:'M0 0';}

// A flat sample board. The stitch texture and edge hierarchy are kernel-owned.
export function threadworkBoard(art){
 const svg=put('svg',{viewBox:'0 0 640 420','aria-hidden':'true',xmlns:NS},art),defs=put('defs',{},svg);
 const id=`th-${document.querySelectorAll('svg').length}`;
 const cloth=put('pattern',{id:`${id}-cloth`,patternUnits:'userSpaceOnUse',width:12,height:13},defs);
 put('rect',{width:12,height:13,fill:'#183139'},cloth);
 put('path',{d:'M1 0v13m3-13v13m4-13v13m3-13v13',stroke:'#76a39a',opacity:.12,'stroke-width':.62},cloth);
 put('path',{d:'M0 2h12m-12 3h12m-12 4h12m-12 3h12',stroke:'#06191f',opacity:.40,'stroke-width':.74},cloth);
 put('rect',{width:640,height:420,fill:`url(#${id}-cloth)`},svg);
 const root=put('g',{},svg),shapes=new WeakMap(),boundsPaths=new Set();
 const group=(parent=root,transform='')=>put('g',transform?{transform}:{},parent);
 for(const [role,[fill,glint,shade]] of Object.entries(colors)){
  const satin=put('pattern',{id:`${id}-${role}`,patternUnits:'userSpaceOnUse',width:8,height:11,patternTransform:`rotate(${role==='ivory'?-16:role==='ochre'?22:-28})`},defs);
  put('rect',{width:8,height:11,fill},satin);
  put('path',{d:'M1-1L.2 12M3-1L2.4 12M5-1L4.6 12M7-1L6.6 12',stroke:glint,opacity:.58,'stroke-width':.7},satin);
  put('path',{d:'M2-1L1.2 12M6.3-1L5.8 12',stroke:shade,opacity:.45,'stroke-width':.85},satin);
 }
 function cut(d,role,{parent=root,height=1}={}){
  d=path(d);if(!Object.hasOwn(colors,role))throw new Error(`Unknown thread: ${role}`);
  const [fill,glint,shade]=colors[role],g=group(parent),w=[.8,1.3,1.95][height]??1.3;
  const seam=put('path',{d,fill:'none',stroke:'#091d23','stroke-width':w+2.25,transform:'translate(0 1.65)',opacity:.78,'stroke-linejoin':'round','fill-rule':'evenodd'},g);
  const face=put('path',{d,fill:`url(#${id}-${role})`,stroke:shade,'stroke-width':w+1.1,'stroke-linejoin':'round','fill-rule':'evenodd'},g);
  const thread=put('path',{d,fill:'none',stroke:glint,'stroke-width':w*.7,'stroke-dasharray':'3.3 2.45','stroke-linecap':'round','stroke-linejoin':'round',opacity:.88},g);
  const handle=Object.freeze({g});shapes.set(handle,[seam,face,thread]);boundsPaths.add(face);return handle;
 }
 function crease(d,role='ivory',parent=root){
  if(!Object.hasOwn(colors,role))throw new Error(`Unknown stitch: ${role}`);
  const n=put('path',{d:path(d),fill:'none',stroke:colors[role][1],'stroke-width':1.68,'stroke-dasharray':'2.8 2.0','stroke-linecap':'round',opacity:.93},parent);boundsPaths.add(n);return n;
 }
 function pin(x,y,parent=root){
  const g=group(parent,`translate(${x} ${y})`);
  cut('M6.7 0a6.7 6.7 0 1 1-13.4 0 6.7 6.7 0 1 1 13.4 0z','ochre',{parent:g,height:2});
  crease('M-3-1.6l6 3.2m-6 0 6-3.2','shadow',g);return g;
 }
 const recut=(handle,d)=>{const a=shapes.get(handle);if(!a)throw new Error('Expected a cloth shape');for(const n of a)n.setAttribute('d',path(d));};
 const transform=(g,fmt)=>{if(/NaN|Infinity|undefined/.test(fmt))throw new Error('Invalid embroidery transform');g.setAttribute('transform',fmt);};
 const turn=(g,a,x=0,y=0)=>transform(g,`rotate(${a} ${x} ${y})`);
 const shift=(g,x,y)=>transform(g,`translate(${x} ${y})`);
 const matrix=(g,a,b,c,d,e,f)=>transform(g,`matrix(${a} ${b} ${c} ${d} ${e} ${f})`);
 function bounds(){
  const output={min:[Infinity,Infinity],max:[-Infinity,-Infinity]},orig=root.getScreenCTM().inverse();
  for(const node of boundsPaths){
   const b=node.getBBox(),m=orig.multiply(node.getScreenCTM());
   if(!(b.width||b.height)||Math.abs(m.a*m.d-m.b*m.c)<1e-10)continue;
   for(const x of [b.x,b.x+b.width])for(const y of [b.y,b.y+b.height]){
    const p=new DOMPoint(x,y).matrixTransform(m);const q=[p.x/320-1,p.y/210-1];q.forEach((v,i)=>{output.min[i]=Math.min(output.min[i],v);output.max[i]=Math.max(output.max[i],v);});
   }
  }
  return output;
 }
 const kit=Object.freeze({root,group,cut,crease,pin,turn,shift,matrix,recut,lift(){}});
 return {kit,surface:svg,resize:()=>false,draw:()=>{},bounds,snapshot:()=>({svg:new XMLSerializer().serializeToString(svg),bounds:bounds()})};
}
