import * as T from '../vendor/three.module.min.js';

export function mountFoundry({art,slider,button:demo,fallback,model,closed,open,progress,reverseDrag=false}) {
  const less = matchMedia('(prefers-reduced-motion: reduce)');
  const limit = (v, a=0, b=1) => Math.min(b,Math.max(a,v));
  const root = new T.Scene();
  root.background=new T.Color('#eae0d2');
  const capture=new URLSearchParams(location.search).has('capture');
  function useFallback(){
    slider.disabled=demo.disabled=true;
    if(fallback) fallback.hidden=false;
  }
  let renderer;
  try {renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:capture});}
  catch {useFallback();return;}
  renderer.setPixelRatio(Math.min(2,window.devicePixelRatio || 1));
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFShadowMap;
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.15;
  art.append(renderer.domElement);
  const camera = new T.OrthographicCamera();
  camera.position.set(6.6,4.35,7.8);
  camera.lookAt(.06,1.08,0);
  const rig=new T.Group(); root.add(rig);

  function mat(color, roughness, metalness=0, extras={}){return new T.MeshStandardMaterial({color,roughness,metalness,...extras});}
  function grain(type){
    const c=document.createElement('canvas');c.width=c.height=256;
    const ctx=c.getContext('2d');const data=ctx.createImageData(256,256);
    let seed=37416, previous=128;
    for(let i=0;i<256*256;i++){
      seed=(Math.imul(seed,1664525)+1013904223)|0;
      const rand=(seed>>>0)/4294967296;
      previous=.56*previous+.44*(80+rand*114);
      const v=type==='mill'?((i%256<1)?145:previous*.62+(i%11)*4+37):91+rand*110;
      data.data.set([v,v,v,255],i*4);
    }
    ctx.putImageData(data,0,0);
    const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(type==='mill'?1:1.55,1.55);return t;
  }
  const castBump=grain('cast'), millBump=grain('mill');
  const enamel=mat('#9f3426',.53,.20,{bumpMap:castBump,bumpScale:.036});
  const lip=mat('#b4492f',.49,.22,{bumpMap:castBump,bumpScale:.020});
  const foot=mat('#713123',.53,.21,{bumpMap:castBump,bumpScale:.033});
  const steel=mat('#a5a9a0',.29,.72,{bumpMap:millBump,bumpScale:.011});
  const bright=mat('#d1c9b8',.22,.72,{bumpMap:millBump,bumpScale:.005});
  const dark=mat('#434843',.39,.64);
  const black=mat('#282d2a',.63,.18);
  const groove=mat('#73756a',.51,.59);

  // Reflections from broad, off-camera studio cards, not painted streaks.
  const env = new T.Scene();env.background=new T.Color('#79766b');
  function card(color, strength, w,h,x,y,z){
    const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(color).multiplyScalar(strength),side:T.DoubleSide}));
    m.position.set(x,y,z);m.lookAt(0,0,0);env.add(m);
  }
  card('#fff1dd',3.3,12,8,-4,9,6);card('#d7e8f4',2.4,6,9,6,4,-6);card('#fff5dd',1.25,2,7,-4,1,-7);
  const pmrem=new T.PMREMGenerator(renderer);
  const environment=pmrem.fromScene(env,.12,.1,30);root.environment=environment.texture;root.environmentIntensity=.67;pmrem.dispose();
  const key=new T.DirectionalLight('#fff1db',3.2);key.position.set(-3.5,7,5);key.target.position.set(.4,0,0);root.add(key,key.target);
  key.castShadow=true;key.shadow.mapSize.set(2048,2048);Object.assign(key.shadow.camera,{left:-5,right:5,top:4.7,bottom:-4.7,near:.5,far:23});key.shadow.normalBias=.019;key.shadow.bias=-.00013;key.shadow.radius=3.0;
  const fill=new T.DirectionalLight('#d7e8fa',1.07);fill.position.set(4,4,-5);root.add(fill,new T.HemisphereLight('#fff1dd','#8f7764',1.25));
  const plane=new T.Mesh(new T.PlaneGeometry(200,200),mat('#d9c7af',.99));plane.rotation.x=-Math.PI/2;plane.position.y=-.018;plane.receiveShadow=true;root.add(plane);

  const add=(g,m,p=rig)=>{const o=new T.Mesh(g,m);o.castShadow=o.receiveShadow=true;p.add(o);return o;};
  function cyl(rt,rb,h,m,{axis='y',x=0,y=0,z=0,n=48,p=rig}={}){
    const o=add(new T.CylinderGeometry(rt,rb,h,n),m,p);o.position.set(x,y,z);
    if(axis==='x')o.rotation.z=-Math.PI/2;
    if(axis==='z')o.rotation.x=Math.PI/2;
    return o;
  }
  function sphere(r,m,x,y,z,p=rig){const o=add(new T.SphereGeometry(r,28,18),m,p);o.position.set(x,y,z);return o;}
  function pathShape(draw){const s=new T.Shape();draw(s);return s;}
  function extrude(shape,d,bevel,material,p=rig){
    const geo=new T.ExtrudeGeometry(shape,{depth:d,bevelEnabled:bevel>0,bevelThickness:bevel,bevelSize:bevel,bevelSegments:7,steps:1,curveSegments:56});
    geo.translate(0,0,-d/2);return add(geo,material,p);
  }
  function block(x,y,z,a,b,c,bevel,m,p=rig){
    const ex=a*.5-bevel,ey=b*.5-bevel;
    const s=pathShape(s=>{s.moveTo(-ex,-ey);s.lineTo(ex,-ey);s.lineTo(ex,ey);s.lineTo(-ex,ey);s.closePath();});
    const o=extrude(s,c-2*bevel,bevel,m,p);o.position.set(x,y,z);return o;
  }
  function torus(radius,tube,m,x,y,z,p=rig){const mesh=add(new T.TorusGeometry(radius,tube,12,56),m,p);mesh.position.set(x,y,z);return mesh;}
  function washer(x,y,z,m,p=rig, axis='y',r=.12){return cyl(r,r,.025,m,{axis,x,y,z,p,n:36});}
  function bolt(x,y,z,p=rig){
    washer(x,y,z,dark,p,'y',.145);cyl(.105,.11,.075,steel,{x,y:y+.043,z,n:6,p});cyl(.08,.095,.016,bright,{x,y:y+.086,z,n:6,p});
  }
  const materials=Object.freeze({enamel,lip,foot,steel,bright,dark,black,groove});
  const pose=model(Object.freeze({T,rig,materials,add,cyl,sphere,block,pathShape,extrude,torus,washer,bolt}));
  if(typeof pose!=='function') throw new TypeError('Foundry model must return pose(v)');
  let width=0,height=0,x=0,target=0,speed=0,raf=0,stamp=0,visible=true,dirty=true,drag=null,tween=null,measurement;
  function paint(){measurement=pose(x);renderer.render(root,camera);dirty=false;}
  function wake(){if(visible&&!raf){stamp=0;raf=requestAnimationFrame(run);}}
  function run(now){
    raf=0;if(!visible)return;
    const dt=stamp?Math.min(.039,(now-stamp)/1000):1/60;stamp=now;
    if(less.matches){x=target;speed=0;tween=null;}
    else if(tween){
      const p=limit((now-tween.time)/1430);
      x=tween.from+(target-tween.from)*(p*p*(3-2*p));
      if(p===1)tween=null;
    }
    else{speed+=(135*(target-x)-22*speed)*dt;x=limit(x+dt*speed);}
    if(Math.abs(x-target)<.0008&&Math.abs(speed)<.009){x=target;speed=0;}
    paint();
    if(tween||x!==target||speed)raf=requestAnimationFrame(run);
  }
  function move(raw,animate=false){
    target=limit(raw);slider.value=Math.round(target*100);
    tween=animate&&!less.matches?{from:x,time:performance.now()}:null;
    if(tween)speed=0;
    slider.setAttribute('aria-valuetext',target===0?open:target===1?closed:`${Math.round(target*100)}% ${progress}`);
    demo.textContent=target>.55?demo.dataset.reverse:demo.dataset.forward;wake();
  }
  function resize(){
    const w=art.clientWidth,h=art.clientHeight;if(!w||!h||w===width&&h===height)return;
    width=w;height=h;renderer.setSize(w,h,false);
    const ratio=w/h,scale=3.36;camera.left=-scale*ratio/2;camera.right=scale*ratio/2;camera.top=scale/2;camera.bottom=-scale/2;camera.near=.1;camera.far=100;camera.updateProjectionMatrix();dirty=true;
    if(visible)paint();
  }
  new ResizeObserver(resize).observe(art);resize();
  new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting;if(visible&&(dirty||x!==target||speed))wake();
    if(!visible&&raf){cancelAnimationFrame(raf);raf=0;}
  }).observe(art);
  less.addEventListener('change',wake);
  const canvas=renderer.domElement;
  canvas.addEventListener('pointerdown',e=>{drag={id:e.pointerId,x:e.clientX,from:target};canvas.setPointerCapture(e.pointerId);});
  canvas.addEventListener('pointermove',e=>{if(drag?.id===e.pointerId)move(drag.from+(reverseDrag?e.clientX-drag.x:drag.x-e.clientX)/Math.min(width*.55,310));});
  canvas.addEventListener('lostpointercapture',()=>drag=null);
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();canvas.hidden=true;canvas.style.display='none';useFallback();});
  slider.addEventListener('input',()=>move(Number(slider.value)/100));
  demo.addEventListener('click',()=>move(target>.55?0:1,true));
  if(capture)Object.defineProperty(art,'foundryCapture',{value:(v)=>{
    const saved={x,target,speed,tween,measurement};
    x=target=limit(v);paint();
    const min=[Infinity,Infinity], max=[-Infinity,-Infinity], pt=new T.Vector3();
    rig.traverse(object=>{
      const attr=object.geometry?.attributes.position;
      if(!attr)return;
      for(let i=0;i<attr.count;i++){
        pt.fromBufferAttribute(attr,i).applyMatrix4(object.matrixWorld).project(camera);
        min[0]=Math.min(min[0],pt.x);min[1]=Math.min(min[1],pt.y);
        max[0]=Math.max(max[0],pt.x);max[1]=Math.max(max[1],pt.y);
      }
    });
    const result={src:canvas.toDataURL('image/webp',.94),measurement,bounds:{min,max}};
    ({x,target,speed,tween,measurement}=saved);paint();return result;
  }});
}
