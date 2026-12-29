import { createHash } from 'node:crypto';
import { readFileSync, realpathSync, statSync } from 'node:fs';
import { isAbsolute, relative, resolve, sep } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const contractChecker = fileURLToPath(new URL('./check-contract.mjs', import.meta.url));

export const draftMarker = '<!-- scaffold: draft -->';
export const text = value => typeof value === 'string' && value.trim().length > 0;

function within(root, target) {
  const part = relative(root, target);
  return part !== '..' && !part.startsWith(`..${sep}`) && !isAbsolute(part);
}

export function childPath(root, path, kind = 'file') {
  if (!text(path) || /[\\:\u0000-\u001f]/u.test(path) || path.split('/').some(part => !part || part === '.' || part === '..')) {
    throw new Error(`expected a safe child-relative ${kind} path: ${JSON.stringify(path)}`);
  }
  let target = root;
  try {
    for (const part of path.split('/')) {
      target = realpathSync(resolve(target, part));
      if (!within(root, target)) throw new Error('path escapes the child directory');
    }
    const info = statSync(target);
    if (kind === 'directory' ? !info.isDirectory() : !info.isFile() || !info.size) {
      throw new Error(`expected a ${kind === 'file' ? 'nonempty regular file' : 'directory'}`);
    }
  } catch (error) {
    throw new Error(`${path}: ${error.message}`);
  }
  return target;
}

export function readJson(file) {
  try {
    return JSON.parse(readFileSync(file, 'utf8'));
  } catch (error) {
    throw new Error(`${file}: ${error.message}`);
  }
}

const sha256 = content => createHash('sha256').update(content).digest('hex');
export const fileDigest = file => sha256(readFileSync(file));

function canonicalJson(value) {
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(',')}]`;
  if (value !== null && typeof value === 'object') {
    return `{${Object.keys(value).sort().map(key => `${JSON.stringify(key)}:${canonicalJson(value[key])}`).join(',')}}`;
  }
  return JSON.stringify(value);
}

export function releaseContract(root) {
  const file = childPath(root, 'style-contract.json');
  const contract = readJson(file);
  if (!['selected', 'validated'].includes(contract?.status)) {
    throw new Error('style-contract.json: release requires status selected or validated');
  }
  const result = spawnSync(process.execPath, [contractChecker, file], { encoding: 'utf8' });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`style-contract.json: ${result.stderr.trim() || 'contract checker failed'}`);
  const { status, ...content } = contract;
  const themes = contract.render.themes;
  if (themes !== undefined && (!Array.isArray(themes) || !themes.every(text) || new Set(themes.map(theme => theme.trim())).size !== themes.length)) {
    throw new Error('style-contract.json: render.themes must be a list of distinct nonempty theme names');
  }
  return { contract, digest: sha256(canonicalJson(content)) };
}
