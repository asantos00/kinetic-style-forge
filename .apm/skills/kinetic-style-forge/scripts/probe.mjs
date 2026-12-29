import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';

const [artifact,manifest,dest]=process.argv.slice(2);
if(!artifact||!manifest||!dest)throw new Error('usage: node probe.mjs <artifact.html or URL> <figure.json> <output>');
const doc=JSON.parse(await readFile(manifest,'utf8'));
const url=new URL(/^https?:\/\//.test(artifact)?artifact:pathToFileURL(resolve(artifact)).href);
url.searchParams.set('capture','1');
const dir=resolve(dest);await mkdir(dir,{recursive:true});
const pw=process.env.PLAYWRIGHT_MODULE?await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE))):await import('playwright');
const browser=await pw.chromium.launch({executablePath:process.env.CHROME_EXECUTABLE||undefined,args:process.env.SOFTWARE_WEBGL==='1'?['--use-angle=swiftshader','--enable-unsafe-swiftshader']:[]});
const levels=[0,.25,.5,.75,1];const seen=[];const errors=[];
try {
  const page=await browser.newPage({viewport:{width:950,height:880},reducedMotion:'reduce'});
  page.on('pageerror',err=>errors.push(err.message));
  page.on('console',message=>{if(message.type()==='error')errors.push(message.text());});
  await page.goto(url.href);
  const stage=page.locator('#scene');
  await page.waitForFunction(()=>{const s=document.querySelector('#scene');return typeof(s?.figureProbe||s?.foundryCapture)==='function';},undefined,{timeout:12000});
  const adapter=await stage.evaluate(node=>node.figureProbe?'figureProbe':'foundryCapture');
  const snap=v=>stage.evaluate((node,v)=>node[node.figureProbe?'figureProbe':'foundryCapture'](v),v);
  const faces=['rest','quarter','mid','three-quarter','answer'];
  async function image(name,shot,width){
    const src=shot.src??await page.evaluate(async({svg,width})=>{
      const node=new DOMParser().parseFromString(svg,'image/svg+xml').documentElement;
      const view=node.getAttribute('viewBox').split(/\s+/).map(Number);
      node.setAttribute('width',width);node.setAttribute('height',Math.round(width*view[3]/view[2]));
      const url=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(node)],{type:'image/svg+xml'}));
      try{const img=new Image();img.src=url;await img.decode();const c=document.createElement('canvas');c.width=img.width;c.height=img.height;c.getContext('2d').drawImage(img,0,0);return c.toDataURL('image/webp',.94);}finally{URL.revokeObjectURL(url);}
    },{svg:shot.svg,width});
    const [prefix,data]=src.split(',');assert.equal(prefix,'data:image/webp;base64');await writeFile(join(dir,name+'.webp'),Buffer.from(data,'base64'));
  }
  for(const [i,v] of levels.entries()){
    const shot=await snap(v);
    assert.ok([...shot.bounds.min,...shot.bounds.max].every(x=>Number.isFinite(x)&&Math.abs(x)<.994),`geometry clips in ${faces[i]} pose`);
    seen.push({metrics:shot.metrics??shot.measurement,bounds:shot.bounds});
    if(i%2===0)await image(faces[i],shot,760);
  }
  const first=await snap(0),last=await snap(1);
  assert.notEqual(first.src??first.svg,last.src??last.svg,'pose has no visible change');
  assert.deepEqual(await snap(0),first,'rest pose depends on incoming state');
  for(const [key,{direction,minChange}] of Object.entries(doc.mechanics)){
    assert.ok(direction===1||direction===-1);
    const values=seen.map(sample=>sample.metrics?.[key]);
    assert.ok(values.every(Number.isFinite),`${key}: each pose must report a finite measurement`);
    assert.ok((values.at(-1)-values[0])*direction>=minChange,`${key}: insufficient motion`);
    assert.ok(values.every((v,i)=>!i||((v-values[i-1])*direction)>=-.0001),`${key}: reverses direction across the gesture`);
  }
  const slider=page.getByRole('slider');const button=page.locator('#demo');
  const live=adapter==='figureProbe'?'svg':'canvas';
  const surface=stage.locator(live);
  const liveAt=async(v,image)=>{
    if(adapter==='figureProbe')await page.waitForFunction(v=>Number(document.querySelector('#scene').dataset.pose)===v,v,{timeout:6000});
    else await page.waitForFunction(src=>document.querySelector('#scene canvas').toDataURL('image/webp',.94)===src,image,{timeout:7000});
  };
  await slider.focus();await page.keyboard.press('End');assert.equal(await slider.inputValue(),'100');
  assert.equal(await slider.getAttribute('aria-valuetext'),doc.closed);await liveAt(1,last.src);
  await button.click();assert.equal(await slider.inputValue(),'0');await liveAt(0,first.src);
  await page.emulateMedia({reducedMotion:'no-preference'});await button.click();await liveAt(1,last.src);
  await button.click();
  const box=await surface.boundingBox();const start=doc.reverseDrag ? .3 : .7, end=doc.reverseDrag ? .65 : .35;
  await page.mouse.move(box.x+box.width*start,box.y+box.height*.52);await page.mouse.down();
  await page.mouse.move(box.x+box.width*end,box.y+box.height*.52,{steps:5});await page.mouse.up();
  assert.ok(+await slider.inputValue()>50,'direct drag did not actuate the figure');
  await page.setViewportSize({width:375,height:812});
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'mobile layout overflows');
  await stage.evaluate(node=>node.style.width='240px');
  if(adapter==='foundryCapture')await page.waitForFunction(()=>document.querySelector('#scene canvas')?.width===240);
  await image('small-rest',await snap(0),240);await image('small-answer',await snap(1),240);
  const mobile=await browser.newPage({viewport:{width:375,height:812},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
  await mobile.goto(url.href);await mobile.locator('#demo').tap();assert.equal(await mobile.getByRole('slider').inputValue(),'100');await mobile.close();
  assert.deepEqual(errors,[]);
  await writeFile(join(dir,'report.json'),JSON.stringify({result:'pass',adapter,levels,samples:seen,checks:['frame at five states','repeatable rest','declared motion','240px strip','drag','keyboard','button','touch-emulated button','mobile layout','reduced motion','console']},null,2));
} finally {await browser.close();}
const rows=[['rest','mid','answer'],['small-rest','small-answer']];
await writeFile(join(dir,'look.html'),`<!doctype html><meta charset="utf-8"><title>Illustration contact sheet</title><style>body{background:#f6f2e9;font:13px monospace}section{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0}figure{margin:0}img{display:block;width:360px}.small img{width:240px}</style><h1>Illustration contact sheet</h1>${rows.map((row,i)=>`<section class="${i?'small':''}">${row.map(name=>`<figure><img src="${name}.webp" alt=""><figcaption>${name}</figcaption></figure>`).join('')}</section>`).join('')}`);
console.log(`Passed browser checks. Inspect the drawings at ${join(dir,'look.html')}; software did not judge artistic quality.`);
