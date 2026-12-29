const STEP=.02, MAX=8, CAP=5;
export const pressureRates=Object.freeze({paused:0,slow:.48,fast:2.5});
const clamp=x=>Math.max(0,Math.min(1,x));
function toward(x,target,d){return x<target?Math.min(target,x+d):Math.max(target,x-d);}
export function pressureEngine(){
 const parcels=Array.from({length:MAX},(_,i)=>({id:i+1,x:.025,lane:0,retry:0,state:'reserve',visible:false}));
 const queue=[];const history=[];
 let t=0,next=0,accepted=0,rejected=0,credit=0,blocked=false,shutter=0,diverter=0,departing=null,server=null,returning=null,residue=0,rate=pressureRates.fast;
 const log=(event,p)=>history.push({event,id:p?.id??null,t:+t.toFixed(2)});
 function minTail(x){return !queue.length||queue.at(-1).x>=x;}
 function snapshot(){return {t,rate,parcels:parcels.map(({id,x,lane,retry,visible})=>({id,x,lane,retry,visible})),shutter,diverter,busy:server?.phase==='process',queued:queue.length,active:server?.p.id??null,returning:returning?.p.id??null,backpressure:blocked,issued:next,accepted,rejected,done:accepted===MAX};}
 function accept(p){p.state='accepted';p.visible=false;accepted++;log('accept',p);}
 function update(){
  t+=STEP;
  if(rate>0)credit=Math.min(1,credit+rate*STEP);
  const headStop=server?Math.min(.476,server.p.x-.083):.476;
  for(const [i,p] of queue.entries())p.x=toward(p.x,headStop-.083*i,.29*STEP);

  // Retry has priority once it reaches the merge, but only enters with space.
  let reserveMerge=false;
  if(returning){
   const r=returning,p=r.p;
   if(r.phase==='right'){
    r.arc=clamp(r.arc+STEP/.50);
    p.x=.73+.07*Math.sin(Math.PI*r.arc);p.lane=.5-.5*Math.cos(Math.PI*r.arc);
    if(r.arc===1){r.phase='run';p.x=.73;p.lane=1;}
   }else if(r.phase==='run'){
    p.x=toward(p.x,.17,.27*STEP);
    if(p.x<=.179)reserveMerge=true;
    if(p.x===.17&&queue.length<CAP&&minTail(.255)){r.phase='left';r.arc=0;reserveMerge=true;log('merge-start',p);}
   }else{
    reserveMerge=true;r.arc=clamp(r.arc+STEP/.50);
    p.x=.17-.07*Math.sin(Math.PI*r.arc);p.lane=.5+.5*Math.cos(Math.PI*r.arc);
    if(r.arc===1){p.x=.17;p.lane=0;p.state='queue';queue.push(p);returning=null;log('retry-admitted',p);}
   }
  }
  const canAdmit=queue.length<CAP&&minTail(.109)&&!reserveMerge;
  blocked=rate>0&&next<MAX&&credit>=1&&!canAdmit;
  if(rate>0&&next<MAX&&credit>=1&&canAdmit){
   const p=parcels[next++];p.visible=true;p.state='queue';queue.push(p);credit=0;log('arrival',p);
  }

  if(departing){
   departing.x=toward(departing.x,.985,.32*STEP);
   if(departing.x===.985){accept(departing);departing=null;}
  }
  if(!server&&queue[0]?.x>=.475){
   const p=queue.shift();p.state='service';server={p,phase:'enter',left:0,isReject:false};log('enter-service',p);
  }
  if(server){
   const s=server,p=s.p;
   if(s.phase==='enter'&&shutter>=.9){
    p.x=toward(p.x,.565,.245*STEP);
    if(p.x===.565){s.phase='process';s.left=.83;log('process',p);}
   }else if(s.phase==='process'){
    s.left-=STEP;
    if(s.left<=0){
     s.isReject=p.id===2&&p.retry===0;
     if(s.isReject){p.retry=1;rejected++;log('reject',p);}
     s.phase='release';
    }
   }else if(s.phase==='release'&&shutter>=.9&&(!s.isReject||diverter>=.93)){
    const goal=s.isReject?.73:.697;
    p.x=toward(p.x,goal,.26*STEP);
    if(p.x===goal){
     if(s.isReject){p.state='return';returning={p,phase:'right',arc:0};log('loop',p);server=null;}
     else if(!departing){p.state='exit';departing=p;log('exit',p);server=null;}
    }
   }
  }
  shutter=toward(shutter,server&&(server.phase==='enter'||server.phase==='release')?1:0,STEP*5.4);
  diverter=toward(diverter,server?.isReject||returning?.phase==='right'?1:0,STEP*4.25);
 }
 return {
  frame:snapshot,
  history:()=>history.map(row=>({...row})),
  rate(value){if(!Object.values(pressureRates).includes(value))throw new Error('Invalid feed rate');rate=value;return snapshot();},
  tick(seconds){if(!Number.isFinite(seconds)||seconds<0||seconds>120)throw new Error('Invalid step duration');residue+=seconds;while(residue+1e-10>=STEP&&!snapshotDone()){update();residue-=STEP;}return snapshot();},
 };
 function snapshotDone(){return accepted===MAX;}
}