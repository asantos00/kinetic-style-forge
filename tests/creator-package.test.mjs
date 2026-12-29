import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtemp,readdir,readFile,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import test from 'node:test';

const pack=fileURLToPath(new URL('../scripts/package-creator.mjs',import.meta.url));
const cli=(file,args,cwd)=>spawnSync(process.execPath,[file,...args],{cwd,encoding:'utf8'});

test('creator-only package works outside the repository and does not ship a drawing kit',async()=>{
 const clean=await mkdtemp(join(tmpdir(),'style-lathe-creator-package-'));
 try{
  const pkg=join(clean,'style-lathe'),child=join(clean,'new-style');
  const build=cli(pack,[pkg],clean);
  assert.equal(build.status,0,build.stderr);
  assert.deepEqual((await readdir(pkg)).sort(),['SKILL.md','references','scripts','templates'].sort());
  const skill=await readFile(join(pkg,'SKILL.md'),'utf8');
  assert.match(skill,/^---\nname: style-lathe\n/);
  assert.match(skill,/^# Style Lathe$/m);
  const contents=await readdir(pkg,{recursive:true});
  assert.ok(contents.every(path=>!/\.webp$|\.png$|(?:^|\/)(?:labs|experiments|models|vendor)(?:\/|$)/.test(path)));
  assert.ok(!contents.includes('scripts/stage-pages-experiments.mjs'),'the showcase builder is not a creator tool');
  assert.ok(!contents.includes('scripts/stage-pages.sh'),'the Pages builder is not a creator tool');
  const spatialDoc=await readFile(join(pkg,'references','spatial-holdouts.md'),'utf8');
  const spatialEvidence=join(clean,'spatial-evidence.json');
  await writeFile(spatialEvidence,spatialDoc.match(/```json\n([\s\S]*?)\n```/)[1]);
  const spatial=cli(join(pkg,'scripts','check-spatial.mjs'),[spatialEvidence],clean);
  assert.equal(spatial.status,0,spatial.stderr);
  assert.match(spatial.stdout,/Spatial witnesses passed \(projection: 3; overlap: 3; contact: 2\)/);
  const scaffold=cli(join(pkg,'scripts','scaffold-style.mjs'),['new-style',child],clean);
  assert.equal(scaffold.status,0,scaffold.stderr);
  const draft=JSON.parse(await readFile(join(child,'style-contract.json'),'utf8'));
  assert.equal(draft.name,'new-style');
  assert.equal(draft.status,'audition');
  const release=cli(join(pkg,'scripts','check-release.mjs'),[child],clean);
  assert.equal(release.status,1,'a draft cannot pass release');
  assert.match(release.stderr,/release requires status selected or validated/);
  const valid={
   ...draft,status:'selected',references:['one','two'].map(source=>({source,observed:'shape',provenance:'test'})),
   render:{medium:'SVG',plane:'front',primitives:['arc','slab','pivot'],paintRoles:['body','insert'],occlusion:'depth order',forbidden:['glow','drift']},
   composition:{rest:'closed',telltales:['body','pivot'],smallWidth:240},
   motion:{stageEntry:'renderer/stage.mjs',hitSpace:'fixed',limits:'bounded',reduced:'snap',offscreen:'sleep',playbooks:[['push','bounded'],['flip','toggle']].map(([name,kind])=>({name,interactionKinds:[kind],input:'press',clock:'direct',answer:'opens'}))},
   input:{pointer:'click',keyboard:'enter',touch:'tap'},fixtures:['one','two','three'].map(brief=>({brief,object:'test',gesture:'press',rest:'closed'})),
  };
  const contract=join(child,'style-contract.json');
  await writeFile(contract,JSON.stringify(valid));
  const checked=cli(join(pkg,'scripts','check-contract.mjs'),[contract],clean);
  assert.equal(checked.status,0,checked.stderr);
  assert.match(checked.stdout,/Shape OK \(selected\)/);
  const installer=fileURLToPath(new URL('../pages/install-skill.py',import.meta.url));
  const zip=join(clean,'style-lathe-creator.zip'), skills=join(clean,'skills');
  const zipResult=spawnSync('python3',['-m','zipfile','-c',zip,'style-lathe'],{cwd:clean,encoding:'utf8'});
  assert.equal(zipResult.status,0,zipResult.stderr);
  const install=()=>spawnSync('python3',[installer,zip,skills],{cwd:clean,encoding:'utf8'});
  const installed=install();
  assert.equal(installed.status,0,installed.stderr);
  const entry=join(skills,'style-lathe','SKILL.md');
  assert.equal(await readFile(entry,'utf8'),skill);
  assert.match(install().stderr,/Installation refused/);
  assert.equal(await readFile(entry,'utf8'),skill);
  const otherZip=join(clean,'other-creator.zip');
  const otherRoot=cli(pack,[join(clean,'other-creator')],clean);
  assert.equal(otherRoot.status,0,otherRoot.stderr);
  const otherArchive=spawnSync('python3',['-m','zipfile','-c',otherZip,'other-creator'],{cwd:clean,encoding:'utf8'});
  assert.equal(otherArchive.status,0,otherArchive.stderr);
  const wrongRoot=spawnSync('python3',[installer,otherZip,skills],{cwd:clean,encoding:'utf8'});
  assert.equal(wrongRoot.status,1,wrongRoot.stderr);
  assert.match(wrongRoot.stderr,/unsafe archive entry: 'other-creator\//);
  const malformed=spawnSync('python3',['-c',"import sys, zipfile; z=zipfile.ZipFile(sys.argv[1], 'a'); z.writestr('style-lathe/../escape.txt', 'test'); z.close()",zip],{encoding:'utf8'});
  assert.equal(malformed.status,0,malformed.stderr);
  const refused=spawnSync('python3',[installer,zip,join(clean,'new-skills')],{cwd:clean,encoding:'utf8'});
  assert.equal(refused.status,1,refused.stderr);
  assert.match(refused.stderr,/unsafe archive entry/);
  await writeFile(join(pkg,'do-not-clobber.txt'),'keep me');
  assert.notEqual(cli(pack,[pkg],clean).status,0,'existing packages must not be overwritten');
  assert.equal(await readFile(join(pkg,'do-not-clobber.txt'),'utf8'),'keep me');
 }finally{await rm(clean,{recursive:true,force:true});}
});
