import assert from 'node:assert/strict';
import { join } from 'node:path';
import { mkdirSync, writeFileSync } from 'node:fs';
import { files, evidence, json, root, read, pack } from '../lib/pack.mjs';
import { analyse } from '../lib/score.mjs';

const viewer = join(root,'viewer');
const out = join(root,'dist');
const facts = Object.fromEntries(files.map(key => {
  const block = /^\x60{3}json\n([^\n]+)\n\x60{3}$/m.exec(evidence(key));
  return [key,JSON.parse(block[1])];
}));
const report = json(join(pack,'report.json'));
for (const {evidence:refs,...row} of report.rounds) {
  assert.deepEqual(row,analyse(facts.scorebook,facts.register,facts[row.id]));
  assert.deepEqual(refs,['scorebook','register',row.id]);
}
const repo = 'https://github.com/unfurlyang/knolo-one-board';
const saved = JSON.stringify({facts,report,repo}).replaceAll('<','\\u003c');
const src = read(join(root,'lib','score.mjs')).replace(/^export function /gm,'function ');
const js = ["'use strict';", '(() => {','const replay = '+saved+';',src,
  read(join(viewer,'copy.mjs')),read(join(viewer,'app.mjs')),'})();'].join('\n');
const html = read(join(viewer,'index.html'));
const css = read(join(viewer,'board.css'));
assert(!/<\/script/i.test(js));
const inline = html.replace('<link rel="stylesheet" href="./board.css">',()=>'<style>'+css+'</style>')
  .replace('<script src="./board.js" defer></script>',()=>'<script>'+js+'</script>');
mkdirSync(out,{recursive:true});
for (const [name,body] of Object.entries({'one-board.html':inline,'index.html':html,'board.js':js,'board.css':css})) {
  writeFileSync(join(out,name),body);
}
console.log('Open dist/one-board.html directly, or serve dist/index.html with its two local assets.');
