export function model({T,rig,materials,cyl,sphere,block,pathShape,extrude,torus,washer,bolt,add}) {
  const { enamel,lip,foot,steel,bright,dark,black,groove }=materials;
  // Swivel base and three slotted mounting ears. Their holes are geometry.
  const ears=[[-.99,1.29,-.15],[-1.28,-.85,.56],[.74,-1.03,-.57]];
  for(const [x,z,r] of ears){
    const s=pathShape(p=>{p.moveTo(-.53,-.25);p.lineTo(.18,-.25);p.quadraticCurveTo(.47,-.25,.47,0);p.quadraticCurveTo(.47,.25,.18,.25);p.lineTo(-.53,.25);p.closePath();});
    const hole=new T.Path();hole.absarc(.19,0,.115,0,Math.PI*2,true);s.holes.push(hole);
    const m=extrude(s,.11,.029,foot);m.rotation.set(-Math.PI/2,0,r);m.position.set(x,.087,z);
    const ring=torus(.121,.014,lip,x+Math.cos(r)*.19,.176,z-Math.sin(r)*.19);ring.rotation.x=-Math.PI/2;
  }
  for(const [rt,rb,h,y,m] of [[1.24,1.29,.12,.09,foot],[1.27,1.31,.082,.177,lip],[1.2,1.25,.05,.241,dark],[1.11,1.2,.15,.336,enamel],[1.05,1.1,.035,.43,lip]]){
    const o=cyl(rt,rb,h,m,{x:-.39,y,n:96});o.scale.z=.91;
  }
  bolt(-1.25,.286,.69);bolt(.43,.285,-.64);
  // Cast, concave fixed body: low anvil to the left, reinforced jaw to the right.
  const body=pathShape(s=>{
    s.moveTo(-1.64,.42);s.bezierCurveTo(-1.72,.59,-1.73,.91,-1.6,1.02);
    s.lineTo(-1.53,1.28);s.bezierCurveTo(-1.5,1.37,-1.46,1.47,-1.31,1.5);
    s.bezierCurveTo(-1.12,1.52,-1.05,1.62,-.99,1.8);s.bezierCurveTo(-.95,1.93,-.9,2.1,-.77,2.15);
    s.lineTo(-.3,2.15);s.quadraticCurveTo(-.24,2.12,-.24,1.99);s.lineTo(-.3,1.48);
    s.bezierCurveTo(-.32,1.28,-.04,1.21,.06,1.03);s.quadraticCurveTo(.17,.61,-.04,.48);
    s.lineTo(-.39,.43);s.closePath();
  });
  extrude(body,1.02,.087,enamel);
  const rib=pathShape(s=>{
    s.moveTo(-1.48,.57);s.quadraticCurveTo(-1.57,.79,-1.42,.97);s.bezierCurveTo(-1.12,1.19,-1.05,1.55,-.87,1.84);
    s.quadraticCurveTo(-.76,1.96,-.55,1.95);s.lineTo(-.6,1.62);
    s.bezierCurveTo(-.8,1.22,-.78,.85,-.37,.6);s.quadraticCurveTo(-.98,.49,-1.48,.57);s.closePath();
  });
  for(const z of [-.536,.536]){const r=extrude(rib,.03,.021,lip);r.position.z=z;}
  block(-1.31,1.504,0,.65,.085,.99,.028,dark);
  block(-1.31,1.55,0,.66,.055,1,.022,steel);
  const slideCase=block(-.13,.888,0,.57,.61,1.05,.08,foot);
  slideCase.rotation.z=-.035;
  block(-.02,.958,0,.53,.44,.77,.048,black);

  const mobile=new T.Group();rig.add(mobile);
  const movingShape=pathShape(s=>{
    s.moveTo(-.25,2.12);s.lineTo(.21,2.12);s.quadraticCurveTo(.38,2.08,.38,1.94);s.lineTo(.43,1.64);
    s.bezierCurveTo(.47,1.48,.66,1.38,.73,1.26);s.quadraticCurveTo(.88,1.04,.76,.78);
    s.quadraticCurveTo(.71,.63,.54,.56);s.lineTo(.06,.61);s.bezierCurveTo(-.12,.66,-.16,.85,-.13,1.05);
    s.lineTo(-.22,1.55);s.lineTo(-.28,1.93);s.quadraticCurveTo(-.29,2.07,-.25,2.12);s.closePath();
  });
  extrude(movingShape,.991,.086,enamel,mobile);
  block(-.68,.93,0,2.08,.37,.69,.048,steel,mobile);
  block(-.78,.93,.35,1.72,.131,.035,.012,dark,mobile);
  block(-.7,1.12,0,1.67,.041,.65,.012,bright,mobile);
  const fiche=pathShape(s=>{s.moveTo(-.05,1.21);s.quadraticCurveTo(-.12,1.57,-.15,1.85);s.quadraticCurveTo(.08,1.91,.24,1.79);s.lineTo(.27,1.54);s.quadraticCurveTo(.3,1.42,.58,1.19);s.quadraticCurveTo(.3,1.08,-.05,1.21);s.closePath();});
  for(const z of [-.52,.52]){const r=extrude(fiche,.04,.019,lip,mobile);r.position.z=z;}

  // Replaceable jaws with face crosshatch and socket screws on their ends.
  function jaw(x, face, p){
    block(x,2.135,0,.28,.317,1.49,.045,dark,p);
    block(x+face*.066,2.142,0,.2,.29,1.477,.029,steel,p);
    const pos=x+face*.164;
    block(x+face*.104,2.284,0,.065,.016,1.395,.005,steel,p);
    for(let i=0;i<4;i++)block(pos+face*.004,2.05+i*.055,0,.022,.018,1.35,.005,bright,p);
    for(let i=0;i<22;i++){
      const zz=(i-10.5)*.057;
      const wire=block(pos+face*.013,2.129,zz,.009,.202,.012,.002,groove,p);wire.rotation.x=-.38;
      const top=block(x+face*.085,2.286,zz,.108,.008,.01,.002,groove,p);top.rotation.y=.27;
    }
    for(const z of [-.744,.744]){
      cyl(.058,.058,.013,dark,{axis:'z',x,y:2.141,z,p});
      cyl(.031,.031,.016,black,{axis:'z',x,y:2.141,z:z+Math.sign(z)*.006,n:6,p});
    }
  }
  jaw(-.29,1,rig);jaw(-.245,-1,mobile);

  // Nose collar and crossbar. The screw advances along X as the handle rotates around X.
  cyl(.258,.28,.095,lip,{x:.744,y:.897,axis:'x',p:mobile});
  cyl(.216,.255,.093,steel,{x:.808,y:.897,axis:'x',p:mobile});
  cyl(.164,.175,.092,dark,{x:.875,y:.897,axis:'x',p:mobile});
  const handle=new T.Group();handle.position.set(.92,.897,0);mobile.add(handle);
  cyl(.154,.143,.24,steel,{x:.066,axis:'x',p:handle});
  cyl(.124,.15,.044,bright,{x:.205,axis:'x',p:handle});
  cyl(.047,.047,1.29,bright,{x:.075,y:.095,p:handle});
  for(const y of [-.583,.772]){
    cyl(.091,.091,.065,steel,{x:.075,y,p:handle});
    const s=sphere(.095,bright,.075,y,0,handle);s.scale.y=.7;
  }
  const screw=new T.Group();screw.position.set(-.21,.707,0);mobile.add(screw);
  cyl(.095,.095,1.65,dark,{x:-.62,axis:'x',p:screw});
  const points=[];
  for(let i=0;i<=420;i++){
    const f=i/420,a=f*Math.PI*2*6;points.push(new T.Vector3(-1.38+f*1.52,Math.cos(a)*.101,Math.sin(a)*.101));
  }
  add(new T.TubeGeometry(new T.CatmullRomCurve3(points),280,.014,8,false),steel,screw);


  const travel=.945, pitch=1.52/6;
  function pose(v){
    mobile.position.x=1.26-travel*v;
    handle.rotation.x=-.91+v*travel/pitch*Math.PI*2;
    screw.rotation.x=handle.rotation.x;
    return { jawGap: (1-v)*travel, screwAngle: handle.rotation.x };
  }
  return pose;
}
