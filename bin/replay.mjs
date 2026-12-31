import assert from 'node:assert/strict';
import { join, resolve } from 'node:path';
import { copyFileSync, mkdirSync, existsSync } from 'node:fs';
import { build, temporary, mount, dump, json, pack, files } from '../lib/pack.mjs';
import { session } from '../lib/stdio.mjs';
import { audit } from '../lib/ledger.mjs';

const args = process.argv.slice(2);
assert(args.length === 0 || (args.length === 2 && args[0] === '--save'),
  'Usage: node bin/replay.mjs [--save new-directory]');
const out = args.length ? resolve(args[1]) : undefined;
if (out) assert(!existsSync(out), 'Choose a new directory for the audit');

await temporary(async dir => {
  const image = await build(dir);
  const receipts = join(dir,'receipts');
  mkdirSync(receipts);
  const config = mount(dir,image);
  const {report,outputs} = await session(dir,config,
    call => audit(call,dir,image,receipts,config));
  if (out) {
    mkdirSync(out);
    mkdirSync(join(out,'receipts'));
    for (const key of files) copyFileSync(join(receipts,key+'.json'), join(out,'receipts',key+'.json'));
    copyFileSync(image.path, join(out,'board.v5'));
    copyFileSync(image.policy, join(out,'policy.json'));
    dump(join(out,'pin.json'),image.pin);
    dump(join(out,'verify-cite.json'),outputs);
    dump(join(out,'report.json'),report);
  } else {
    assert.deepEqual(report,json(join(pack,'report.json')), 'fresh audit differs');
    assert.deepEqual(image.pin,json(join(pack,'pin.json')));
  }
  console.log('Fresh local audit. %d searches, exports, verifies, cites and object reads.',files.length);
  console.table(report.rounds.map(({id,verdict,totals}) => ({id,verdict,totals:totals.join(' ')})));
  console.log(image.pin);
});
