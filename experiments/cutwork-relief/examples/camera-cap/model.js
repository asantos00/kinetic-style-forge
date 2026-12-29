const lensX=275,lensY=234,pivotX=373,pivotY=234;
function ring(x,y,r){return `M${x-r} ${y}a${r} ${r} 0 1 0 ${2*r} 0a${r} ${r} 0 1 0-${2*r} 0z`;}
const body='M111 119H208Q217 119 224 111L246 77Q251 69 261 69H313Q323 69 330 78L355 111Q361 119 372 119H521Q553 119 553 151V337Q553 369 522 369H112Q86 369 86 343V145Q86 119 111 119Z';

export function model({root,group,cut,crease,pin,turn,lift}){
  const backing=group(root,'translate(4 6)');
  cut(body,'cream',{parent:backing,height:0});
  cut('M111 123V108Q111 99 118 99H153Q163 99 163 108V123ZM460 122V108Q460 102 469 102H497Q505 102 505 110V122Z','blueShade',{height:1});
  cut(body,'blue',{height:1});
  cut('M479 137Q493 132 516 137Q545 142 545 171V331Q545 355 521 357H453Q470 332 470 292V188Q470 161 458 148Z','blueShade',{height:1});
  cut('M267 85H305Q316 85 316 96V104Q316 115 305 115H267Q256 115 256 104V96Q256 85 267 85Z','cream',{height:1});
  cut('M269 91H303Q309 91 309 97V103Q309 109 303 109H269Q263 109 263 103V97Q263 91 269 91Z','ink',{height:0});
  cut(ring(lensX,lensY,98),'blueShade',{height:1});
  cut(ring(lensX,lensY,84),'cream',{height:1});
  cut(ring(lensX,lensY,69),'ink',{height:0});
  cut(ring(lensX,lensY,58)+' '+ring(lensX,lensY,50),'red',{height:0});
  cut(ring(lensX,lensY,43),'blueShade',{height:0});
  cut('M240 229Q244 203 271 194Q255 206 252 225Q247 232 240 229Z','cream',{height:0});
  crease('M282 266Q297 260 303 246','cream');
  cut('M343 222Q358 215 376 221Q391 226 389 238Q387 249 374 251H346Z','blueShade',{height:1});
  const cap=group();
  const arm=cut('M313 215L373 223Q383 225 383 234Q383 242 373 245L313 253Z','blue',{parent:cap,height:1});
  const lid=cut(ring(lensX,lensY,71),'blue',{parent:cap,height:1});
  cut(ring(lensX,lensY,59),'blueShade',{parent:cap,height:1});
  cut('M247 231Q250 224 257 224H293Q300 224 302 231L303 238Q302 244 294 244H255Q247 244 247 238Z','cream',{parent:cap,height:1});
  for(let i=0;i<5;i++){const x=257+i*8;crease(`M${x} 228v12`,'blueShade',cap);}
  pin(pivotX,pivotY);
  return v=>{
    const angle=-144*v;
    turn(cap,angle,pivotX,pivotY);
    lift(arm,1);lift(lid,1+.65*v);
    const displacement=2*(pivotX-lensX)*Math.sin(-angle*Math.PI/360);
    return {capSweep:-angle,exposedLensDiameter:Math.min(138,Math.max(0,displacement-2))};
  };
}
