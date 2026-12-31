import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { score, analyse, validateRules } from '../lib/score.mjs';

const read = id => JSON.parse(readFileSync(new URL('../evidence/'+id+'.md', import.meta.url),'utf8')
  .split(/\x60{3}json\r?\n/)[1].split(/\r?\n/)[0]);
const book = read('scorebook'), register = read('register');
const evaluate = r => analyse(book,register,r);
const values = id => evaluate(read(id));

test('one continuous take. A and B each work, their mixture does not',() => {
  assert.deepEqual(values('tripod'),{
    id:'tripod',target:117,verdict:'EXCLUDED',lost:[],
    rows:[{presets:['A','A','A'],points:[7,20,50],total:77},
          {presets:['B','B','B'],points:[19,60,50],total:129}],
    totals:[77,129],excludedByLink:[89,117]
  });
});

test('unchanged pixels, three distinct conclusions',() => {
  const cases = ['tripod','splice','witness'].map(read);
  for (const c of cases) assert.deepEqual(c.throws.map(t=>t.at),cases[0].throws.map(t=>t.at));
  assert.deepEqual(cases.map(r=>evaluate(r).verdict),['EXCLUDED','UNRESOLVED','SUPPORTED']);
  assert.deepEqual(evaluate(cases[1]).totals,[77,89,117,129]);
  assert.deepEqual(evaluate(cases[2]).rows,[{presets:['A','B','B'],points:[7,60,50],total:117}]);
});

test('two different line items can still certify the same total',() => {
  const balance = values('balance');
  assert.equal(balance.verdict,'SUPPORTED');
  assert.deepEqual(balance.totals,[81]);
  assert.deepEqual(balance.rows.map(r=>r.points),[[7,24,50],[19,12,50]]);
  assert.deepEqual(balance.excludedByLink,[69,93]);
});

test('missing evidence never produces an empty-set proof',() => {
  const fog = values('fog');
  assert.equal(fog.verdict,'INCOMPLETE');
  assert.deepEqual(fog.lost,['ash']);
  assert.equal(fog.rows.length,0);
});

test('a later return to a take still binds the first and third shots',() => {
  const back = values('return');
  assert.equal(back.verdict,'EXCLUDED');
  assert.deepEqual(back.totals,[77,129]);
  assert.equal(back.rows.length,4);
  for (const {presets} of back.rows) assert.equal(presets[0],presets[2]);
});

test('inclusive annuli, adjacent single rings and misses',() => {
  const distances = [0,6,7,16,17,98,99,107,108,161,162,170,171];
  assert.deepEqual(distances.map(d=>score(book,[192,192],[192,192-d])),
    [50,50,25,25,20,20,60,60,20,20,40,40,0]);
});

// Different implementation. Only the test uses trigonometry. The positive
// epsilon settles exactly diagonal seams in the clockwise direction.
function polar([cx,cy],[x,y]) {
  const dx=x-cx, dy=y-cy, r=Math.hypot(dx,dy);
  if (r>170) return 0;
  if (r<=6) return 50;
  if (r<=16) return 25;
  const angle = Math.atan2(dx,-dy)*180/Math.PI;
  const sector = Math.floor(((angle+369+1e-11)%360)/18);
  const ring = r>=162 ? 2 : r>=99 && r<=107 ? 3 : 1;
  return [20,1,18,4,13,6,10,15,2,17,3,19,7,16,8,11,14,9,12,5][sector]*ring;
}

test('independent polar oracle matches all 294,912 raster/preset pairs',() => {
  let comparisons=0;
  for (const c of [[192,192],[186,196]]) {
    for (let y=0;y<384;y++) for (let x=0;x<384;x++) {
      assert.equal(score(book,c,[x,y]),polar(c,[x,y]));
      comparisons++;
    }
  }
  assert.equal(comparisons,294912);
});

test('an independent enumerator checks every grouping, domain and claimed total',() => {
  let claims=0;
  const tips = read('tripod').throws.map(t=>t.at);
  for (const layout of ['aaa','aab','aba','abb','abc']) {
    const keys = [...new Set(layout)];
    for (let state=0;state<3**keys.length;state++) {
      const choices = Object.fromEntries(keys.map((k,i)=>[k,
        [['A'],['B'],['A','B']][Math.floor(state/3**i)%3]]));
      const possible = new Set();
      // Generate all 8 triples, then *filter* incompatible choices. The
      // implementation under test expands one choice per take instead.
      for(let mask=0;mask<8;mask++) {
        const p=[0,1,2].map(i=>(mask>>i)&1 ? 'B':'A');
        if(p.some((v,i)=>v!==p[layout.indexOf(layout[i])]||!choices[layout[i]].includes(v))) continue;
        possible.add(tips.reduce((n,t,i)=>n+polar(register.centres[p[i]],t),0));
      }
      const expected=[...possible].sort((a,b)=>a-b);
      for (let target=0;target<=180;target++) {
        const got=evaluate({kind:'round',id:'trial',target,choices,
          throws:tips.map((at,i)=>({take:layout[i],at}))});
        assert.deepEqual(got.totals,expected);
        assert.equal(got.verdict, !possible.has(target) ? 'EXCLUDED' :
          possible.size===1 ? 'SUPPORTED' : 'UNRESOLVED');
        claims++;
      }
    }
  }
  assert.equal(claims,57*181);
});

test('duplicate, unknown, unused and absent domains are errors',() => {
  for(const choices of [{oak:['A','A']},{oak:[]},{oak:['C']},{oak:['A'],ash:['B']},{},
    {oak:'A'},{oak:[['A']]},{oak:['toString']}]) {
    assert.throws(()=>evaluate({...read('tripod'),choices}),TypeError);
  }
});
test('out-of-raster and fractional tips or totals are invalid',() => {
  for(const v of [-1,0.01,384,Infinity,NaN,'5',null]) {
    const r=read('tripod');
    r.throws[2].at[0]=v;
    assert.throws(()=>evaluate(r),TypeError);
    assert.throws(()=>evaluate({...read('tripod'),target:v}),TypeError);
  }
  assert.throws(()=>evaluate({...read('fog'),throws:[]}),TypeError);
});
test('invalid order, a double winding and an unsupported binding fail early',() => {
  assert.throws(()=>validateRules({...book,rays:[...book.rays].reverse()},register),TypeError);
  const twice = book.rays.filter((_,i)=>i%2===0);
  assert.throws(()=>validateRules({...book,rays:twice.concat(twice)},register),TypeError);
  assert.throws(()=>validateRules({...book,treble:[107,99]},register),TypeError);
  assert.throws(()=>validateRules(book,{...register,bind:'throw'}),TypeError);
  assert.throws(()=>validateRules(book,{...register,centres:{A:[0,0],B:[192,192]}}),TypeError);
});
