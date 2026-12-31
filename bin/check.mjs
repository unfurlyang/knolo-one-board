import assert from 'node:assert/strict';
import { join } from 'node:path';
import { readFileSync } from 'node:fs';
import { build, temporary, mount, cli, json, pack, files } from '../lib/pack.mjs';
import { session } from '../lib/stdio.mjs';
import { audit } from '../lib/ledger.mjs';

await temporary(async dir => {
  const rebuilt = await build(dir);
  const image = {path:join(pack,'board.v5'),policy:join(pack,'policy.json'),pin:json(join(pack,'pin.json'))};
  assert.deepEqual(rebuilt.pin, image.pin);
  assert.deepEqual(readFileSync(rebuilt.path),readFileSync(image.path),'image drift');
  assert.deepEqual(json(rebuilt.policy),json(image.policy));
  const verification = JSON.parse(cli(dir,'verify',image.path));
  assert.equal(verification.stateRoot,image.pin.stateRoot);
  const config = mount(dir,image);
  const {report,outputs} = await session(dir,config,
    call => audit(call,dir,image,join(pack,'receipts')));
  assert.deepEqual(outputs,json(join(pack,'verify-cite.json')));
  assert.deepEqual(report,json(join(pack,'report.json')));
  console.log('Rebuilt the exact image. Replayed and cited %d bundled queries.', files.length);
  for (const {id, target, verdict, totals, lost} of report.rounds) {
    console.log(id.padEnd(9),target,verdict,totals.length ? totals.join('/') : 'missing '+lost.join('/'));
  }
});
