import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { lstatSync, readFileSync, writeFileSync, mkdtempSync, mkdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { buildBox } from '@knolo/box';

export const root = fileURLToPath(new URL('../', import.meta.url));
export const pack = join(root, 'pack');
export const reference = 'unfurlyang/one-board@1.0.0';
export const questions = {
  scorebook: 'singles doubles triples bulls',
  register: 'camera offsets shared between throws',
  tripod: 'uninterrupted tripod recording',
  splice: 'documented cut spliced recording',
  witness: 'settings booth log',
  balance: 'balance round determine total',
  fog: 'missing registration fog archive',
  return: 'replay return original take'
};
export const files = Object.keys(questions);
export const read = file => readFileSync(file, 'utf8');
export const json = file => JSON.parse(read(file));
export const dump = (file, value) => writeFileSync(file, JSON.stringify(value, null, 2) + '\n');
export const sha256 = buf => createHash('sha256').update(buf).digest('hex');
export const executable = (pkg, name) => join(root, 'node_modules', '@knolo', pkg, 'bin', name + '.mjs');
export const isolated = dir => ({
  HOME: dir, USERPROFILE: dir, TMPDIR: dir, TMP: dir, TEMP: dir,
  ...(process.env.SystemRoot && {SystemRoot: process.env.SystemRoot}),
  NO_COLOR: '1', LANG: 'C.UTF-8'
});

export async function temporary(fn) {
  const dir = mkdtempSync(join(tmpdir(), 'one board-'));
  try { return await fn(dir); }
  finally { rmSync(dir, { recursive: true, force: true }); }
}

export function cli(dir, ...args) {
  return execFileSync(process.execPath, [executable('cli', 'knolo'), ...args], {
    cwd:dir, env:isolated(dir), encoding:'utf8', timeout:30000, stdio:['ignore','pipe','pipe']
  }).replace(/\r\n/g, '\n').trim();
}

export function evidence(name) {
  assert(files.includes(name));
  const file = join(root, 'evidence', name + '.md');
  const st = lstatSync(file);
  assert(st.isFile() && st.size < 8192, name + ' must be a small regular file');
  return read(file).replace(/\r\n/g, '\n').trimEnd() + '\n';
}

// An explicit allowlist in an empty directory. Never discover host agent files.
export async function build(dir) {
  const source = join(dir, 'evidence'), output = join(dir, 'image');
  mkdirSync(source);
  for (const name of files) writeFileSync(join(source, name + '.md'), evidence(name));
  const pins = await buildBox({
    output, grokHome: dir, agents:['box'], agentId:'box', autoRebuild:false,
    scopes: { files:{roots:[source]}, skills:{roots:[]}, memory:{roots:[]}, transcripts:{roots:[]} }
  });
  assert.deepEqual(Object.keys(pins.scopes), ['files']);
  assert.deepEqual(pins.skipped, []);
  const {sha256:digest, stateRoot} = pins.scopes.files;
  const path = join(output, 'files.v5');
  assert.equal(sha256(readFileSync(path)), digest);
  return { path, policy:join(output,'policy.json'), pin:{sha256:digest, stateRoot} };
}

export function mount(dir, image) {
  const config = join(dir, 'mcp.json');
  const auditDir = join(dir, 'audit');
  mkdirSync(auditDir);
  dump(config, {
    agentId:'box', sessionId:'one-board', auditDir,
    mounts:[{id:'court', path:image.path, policyPath:image.policy, ...image.pin,
      agents:['box'], principal:'box:reader'}]
  });
  return config;
}
