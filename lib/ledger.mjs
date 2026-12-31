import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { cli, evidence, files, json, questions, reference, sha256 } from './pack.mjs';
import { analyse } from './score.mjs';

// Keep the documentary claim (query + exact hit) separate from the arithmetic.
// An intact bundle for a different question must not fill this slot.
export function bindHit(name, bundle, verify, cite, pin, bytes, policy) {
  assert(files.includes(name));
  const {receipt:r} = bundle;
  const pack = {byteSha256:pin.sha256, stateRoot:pin.stateRoot, reference};
  assert.equal(bundle.type,'openclaw-knolo-query-v1');
  assert.equal(bundle.principal,'box:reader');
  assert.deepEqual(bundle.policy,policy);
  assert.deepEqual(bundle.pack,pack);
  assert.equal(verify.ok,true);
  assert.equal(verify.integrity,'record-and-replay');
  assert.equal(verify.decision,'allow');
  assert.equal(verify.principal,bundle.principal);
  assert.equal(verify.receiptId,r.receiptId);
  assert.equal(verify.stateRoot,pin.stateRoot);
  assert.equal(verify.byteSha256,pin.sha256);
  assert.equal(cite.version,'knolo-verified-answer-v1');
  assert.equal(cite.bundleSha256,'sha256-' + sha256(bytes));
  assert.deepEqual(cite.pack,pack);
  assert.equal(r.imageId,'court');
  assert.equal(r.stateRoot,pin.stateRoot);
  assert.equal(r.query,questions[name], 'wrong question for ' + name);
  assert.equal(r.match,'all');
  assert.equal(r.hitCount,1);
  assert.equal(r.queryResult.plan.limit,1);
  assert.equal(r.queryResult.hits.length,1);
  const hit = r.queryResult.hits[0];
  assert.equal(hit.kind,'chunk');
  return {imageId:r.imageId, objectId:hit.objectId, stateRoot:r.stateRoot};
}

export function parseSource(name, content) {
  const source = evidence(name);
  const expected = 'source: evidence/' + name + '.md\nlocator: lines 1-' +
    source.split('\n').length + '\n\n' + source.trim();
  assert.equal(content,expected,'wrong or partial object for ' + name);
  const blocks = [...content.matchAll(/^\x60{3}json\n([^\n]+)\n\x60{3}$/gm)];
  assert.equal(blocks.length,1);
  const data = JSON.parse(blocks[0][1]);
  if (name === 'scorebook' || name === 'register') {
    assert.equal(data.kind,name);
  } else {
    assert.equal(data.kind,'round');
    assert.equal(data.id,name);
  }
  return data;
}

export async function capture(call, dir, config, name, dest) {
  const answer = await call('knolo_search',{query:questions[name],imageIds:['court'],limit:1});
  assert.equal(answer.hits.length,1, 'expected one hit for ' + name);
  assert.equal(answer.receipts.length,1);
  const [hit] = answer.hits, [receipt] = answer.receipts;
  for (const k of ['imageId','stateRoot','receiptId','resultRoot','planRoot','match']) {
    assert.equal(hit[k],receipt[k], 'mismatched search ' + k);
  }
  assert.match(receipt.receiptId,/^qr_[a-f0-9]+$/);
  cli(dir, 'receipt','export',receipt.receiptId,'--config',config,'--pack-ref',reference,'--out',dest);
  const record = json(dest).receipt;
  assert.equal(record.receiptId,receipt.receiptId);
  assert.equal(record.queryResult.hits[0].objectId,hit.objectId);
  assert.equal(record.queryResult.resultRoot,hit.resultRoot);
}

export async function audit(call, dir, image, receiptDir, freshConfig) {
  const facts = {}, outputs = {}, links = [];
  for (const name of files) {
    const file = join(receiptDir, name + '.json');
    if (freshConfig) await capture(call,dir,freshConfig,name,file);
    const run = command => JSON.parse(cli(dir,'receipt',command,file,'--pack',image.path));
    const verify = run('verify'), cite = run('cite');
    const bundle = json(file);
    const request = bindHit(name,bundle,verify,cite,image.pin,readFileSync(file),json(image.policy));
    const source = await call('knolo_get',request);
    for (const key of Object.keys(request)) assert.equal(source[key],request[key]);
    assert.equal(source.kind,'chunk');
    assert.equal(source.start,0);
    assert.equal(source.end,Buffer.byteLength(source.content));
    facts[name] = parseSource(name,source.content);
    outputs[name] = {verify,cite};
    links.push({name,query:questions[name],objectId:request.objectId,
      source:'evidence/' + name + '.md',bundle:'pack/receipts/' + name + '.json'});
  }
  assert.equal(new Set(links.map(l => l.objectId)).size,files.length);
  const rounds = files.slice(2).map(name => ({
    evidence:['scorebook','register',name],
    ...analyse(facts.scorebook,facts.register,facts[name])
  }));
  return { outputs, report:{pin:image.pin,links,rounds},facts };
}
