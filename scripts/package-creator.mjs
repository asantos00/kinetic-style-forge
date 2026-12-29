import {existsSync} from 'node:fs';
import {lstat,mkdir,readFile,writeFile} from 'node:fs/promises';
import {dirname,join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

// Package only authoring instructions and tools, never repository evidence or kits.
const repo=fileURLToPath(new URL('../',import.meta.url));
if(process.argv.length!==3)throw new Error('Usage: node scripts/package-creator.mjs <new-output-directory>');
const dest=resolve(process.argv[2]);
const items=['SKILL.md',
 'scripts/blind-sheet.mjs','scripts/check-contract.mjs','scripts/check-spatial.mjs','scripts/probe.mjs',
 'scripts/scaffold-style.mjs','scripts/check-release.mjs','scripts/package-creator.mjs','scripts/interaction-checks.mjs',
 'scripts/style-release-lib.mjs',
 'templates/child-skill.md','templates/release-evidence.json','templates/style-contract.json',
 'references/distinctiveness.md','references/editorial-placement.md','references/family-tests.md',
 'references/gesture-parity.md','references/interaction-preflight.md','references/method.md',
 'references/pipeline-tests.md','references/polish.md','references/references.md','references/routing.md',
 'references/spatial-holdouts.md','references/system-tests.md','references/validation.md',
];
// A root SKILL.md would tell APM to deploy the entire repository as one skill.
const entry=existsSync(join(repo,'SKILL.md'))?'SKILL.md':'style-lathe-skill.md';
const files=await Promise.all(items.sort().map(async path=>{
 const source=join(repo,path==='SKILL.md'?entry:path);
 if(!(await lstat(source)).isFile())throw new Error(`Not a regular creator source file: ${path}`);
 return [path,await readFile(source)];
}));
await mkdir(dirname(dest),{recursive:true});
await mkdir(dest); // Fail on an existing path, including an empty directory.
for(const [path,data] of files){
 const out=join(dest,path);
 await mkdir(dirname(out),{recursive:true});
 await writeFile(out,data,{flag:'wx'});
}
console.log(`Creator-only package: ${files.length} files in ${dest}`);
