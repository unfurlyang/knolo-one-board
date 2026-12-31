import test from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { readFileSync } from 'node:fs';
import { files, json, pack, evidence, sha256, temporary, build } from '../lib/pack.mjs';
import { bindHit, parseSource } from '../lib/ledger.mjs';

const recorded = json(join(pack,'verify-cite.json'));
const pin = json(join(pack,'pin.json'));
const policy = json(join(pack,'policy.json'));
const report = json(join(pack,'report.json'));
const receipt = name => readFileSync(join(pack,'receipts', name+'.json'));
function check(slot, original=slot, verification=original, citation=original, expected=pin) {
  const bytes=receipt(original);
  return bindHit(slot,JSON.parse(bytes),recorded[verification].verify,
    recorded[citation].cite,expected,bytes,policy);
}

test('a clean build matches the published file byte for byte',async () => {
  await temporary(async dir => {
    const image=await build(dir);
    assert.deepEqual(image.pin,pin);
    assert.deepEqual(readFileSync(image.path),readFileSync(join(pack,'board.v5')));
    assert.deepEqual(json(image.policy),policy);
  });
});

test('every stored object is bound to its own bundle, query and citation',() => {
  assert.equal(sha256(readFileSync(join(pack,'board.v5'))),pin.sha256);
  assert.deepEqual(report.links.map(l=>l.name),files);
  for (const name of files) {
    const request=check(name);
    assert.equal(request.objectId,report.links.find(l=>l.name===name).objectId);
  }
});

test('each of the 56 wrong-slot placements fails even with matching verify and cite',() => {
  let count=0;
  for (const a of files) for (const b of files) if (a!==b) {
    assert.throws(()=>check(a,b),/wrong question/);
    count++;
  }
  assert.equal(count,56);
});

test('do not pair a good shot query with another valid proof or citation',() => {
  assert.throws(()=>check('splice','splice','witness'));
  assert.throws(()=>check('splice','splice','splice','witness'));
  assert.throws(()=>check('splice','splice','splice','splice',{...pin,stateRoot:'other'}));
});

test('no scoring from a bare snippet or a hit for another case',() => {
  const text=evidence('tripod');
  const full='source: evidence/tripod.md\nlocator: lines 1-'+text.split('\n').length+'\n\n'+text.trim();
  assert.equal(parseSource('tripod',full).id,'tripod');
  assert.throws(()=>parseSource('witness',full));
  assert.throws(()=>parseSource('tripod',text));
  assert.throws(()=>parseSource('tripod',full.slice(0,-1)));
});

test('the report carries the two rules and the observation for every round',() => {
  const ids = new Set(report.links.map(l=>l.name));
  assert.equal(report.rounds.length,files.length-2);
  for (const row of report.rounds) {
    assert.deepEqual(row.evidence,['scorebook','register',row.id]);
    assert(row.evidence.every(k=>ids.has(k)));
  }
});
