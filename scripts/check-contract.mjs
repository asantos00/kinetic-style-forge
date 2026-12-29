import { readFileSync } from 'node:fs';
import { knownInteraction } from './interaction-checks.mjs';
const file = process.argv[2];
if (!file) { console.error('usage: node check-contract.mjs style-contract.json'); process.exit(2); }
let doc;
try { doc = JSON.parse(readFileSync(file, 'utf8')); } catch (error) { console.error(error.message); process.exit(1); }
const errors = [];
const get = key => key.split('.').reduce((value, part) => value?.[part], doc);
const text = value => typeof value === 'string' && value.trim().length > 0;
const fields = (...names) => item => names.every(name => text(item?.[name]));
const list = (key, min, valid) => {
  const values = get(key);
  if (!Array.isArray(values) || values.length < min || !values.every(valid)) errors.push(`${key}: expected at least ${min} valid entries`);
};
if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(String(doc?.name ?? ''))) errors.push('name: use a lowercase slug');
if (!['audition','selected','validated'].includes(doc?.status)) errors.push('status: audition, selected or validated');
for (const key of ['render.medium','render.plane','render.occlusion','composition.rest','motion.hitSpace','motion.limits','motion.reduced','motion.offscreen','input.pointer','input.keyboard','input.touch']) {
  if (!text(get(key))) errors.push(`${key}: expected a nonempty string`);
}
list('references', 2, fields('source','observed','provenance'));
for (const [key, count] of [['render.primitives',3],['render.paintRoles',2],['render.forbidden',2],['composition.telltales',2]]) list(key,count,text);
list('motion.playbooks',2,fields('name','input','clock','answer'));
if (doc?.status !== 'audition' && !text(get('motion.stageEntry'))) errors.push('motion.stageEntry: declare the shared stage entry file');
const playbooks = Array.isArray(doc?.motion?.playbooks) ? doc.motion.playbooks : [];
const names = playbooks.map(playbook => typeof playbook?.name === 'string' ? playbook.name.trim() : null);
if (new Set(names).size !== names.length) errors.push('motion.playbooks: use distinct names');
for (const [index, playbook] of playbooks.entries()) {
  const kinds = playbook?.interactionKinds;
  if ((doc.status !== 'audition' || kinds !== undefined) && (!Array.isArray(kinds) || !kinds.length || !kinds.every(knownInteraction) || new Set(kinds).size !== kinds.length)) {
    errors.push(`motion.playbooks[${index}].interactionKinds: expected a nonempty list of distinct supported kinds (see interaction-preflight.md)`);
  }
}
list('fixtures',3,fields('brief','object','gesture','rest'));
const width = get('composition.smallWidth');
if (!Number.isInteger(width) || width < 100 || width > 320) errors.push('composition.smallWidth: expected pixel width in 100..320');
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
console.log(`Shape OK (${doc.status}); visual fidelity and runtime behavior are not checked.`);
