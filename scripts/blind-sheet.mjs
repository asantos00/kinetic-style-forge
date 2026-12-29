import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {randomInt} from 'node:crypto';
import {pathToFileURL} from 'node:url';

const [out,...inputs]=process.argv.slice(2);
if(!out||inputs.length<3||inputs.length>12)throw new Error('usage: node blind-sheet.mjs <output-directory> <probe-output-1> <probe-output-2> <probe-output-3> [...]');
const dir=resolve(out);await mkdir(dir,{recursive:true});
const shuffled=inputs.map(resolvePath);
function resolvePath(s){return resolve(s);}
for(let i=shuffled.length-1;i>0;i--){const j=randomInt(i+1);[shuffled[i],shuffled[j]]=[shuffled[j],shuffled[i]];}
let content='';const key={};
for(const [i,input] of shuffled.entries()){
  const letter=String.fromCharCode(65+i);key[letter]=input;
  const img=[];
  for(const name of ['rest','answer']){
    const data=await readFile(join(input,`small-${name}.webp`));
    if(data.subarray(0,4).toString()!=='RIFF'||data.subarray(8,12).toString()!=='WEBP')throw new Error(`Not a WebP capture: ${input}`);
    // Re-encode without container metadata before producing a PNG in the browser, if requested.
    img.push(`data:image/webp;base64,${data.toString('base64')}`);
  }
  content+=`<section><h2>${letter}</h2><img src="${img[0]}" alt="${letter}, left view"><img src="${img[1]}" alt="${letter}, right view"></section>`;
}
const html='<!doctype html><meta charset="utf-8"><title>Illustration review</title><style>*{box-sizing:border-box}body{margin:0;padding:16px;background:#faf9f5;color:#111;display:grid;grid-template-columns:repeat(auto-fit,480px);gap:12px;font:13px monospace}h2{font:13px monospace;margin:0 0 5px}img{width:240px;height:157px;object-fit:contain;display:inline-block;vertical-align:top}</style>'+content;
const sheet=join(dir,'sheet.html');await writeFile(sheet,html);
await writeFile(join(dir,'answer-key.json'),JSON.stringify(key,null,2));
if(process.env.BLIND_PNG==='1'){
  const pw=process.env.PLAYWRIGHT_MODULE?await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE))):await import('playwright');
  const browser=await pw.chromium.launch({executablePath:process.env.CHROME_EXECUTABLE||undefined});
  try{const p=await browser.newPage({viewport:{width:1004,height:553}});await p.goto(pathToFileURL(sheet).href);await p.locator('img').evaluateAll(imgs=>Promise.all(imgs.map(i=>i.decode())));await p.screenshot({path:join(dir,'plate.png'),fullPage:true});}finally{await browser.close();}
}
console.log(`Share only ${process.env.BLIND_PNG==='1'?join(dir,'plate.png'):sheet}; do not give reviewers the answer key.`);
