// Pure scoring and joint inference. The register is part of the evidence.
// Coordinates are pixel centres. No trig, floating point tolerances or ML.
const object = x => x !== null && typeof x === 'object' && !Array.isArray(x);
const label = x => typeof x === 'string' && /^[a-z][a-z0-9-]{0,23}$/.test(x);
const pair = x => Array.isArray(x) && x.length === 2 && x.every(Number.isSafeInteger);
const cross = ([a,b], [x,y]) => a*y - b*x;
function expect(ok, what) {
  if (!ok) throw new TypeError('Invalid ' + what);
}

export function validateRules(book, register) {
  expect(book?.kind === 'scorebook' && book.size === 384, 'raster');
  const {numbers, rays, inner, outer, double, treble} = book;
  expect([inner,outer,double,treble].every(pair), 'ring data');
  const radii = [0, inner[0], outer[0], ...treble, ...double, book.size/2];
  expect(radii.every((r,i) => i === 0 || r > radii[i-1]), 'annulus order');
  expect(inner[1] === 50 && outer[1] === 25, 'bull values');
  expect(Array.isArray(numbers) && numbers.length === 20 && new Set(numbers).size === 20 &&
    numbers.every(n => Number.isInteger(n) && n > 0 && n <= 20), 'sector numbers');
  expect(Array.isArray(rays) && rays.length === 20 && rays.every(r => pair(r) &&
    r.every(n => Math.abs(n) <= 1000000)), 'ray table');
  // Clockwise adjacent pairs, exactly one traversal of the positive x axis.
  let crossings = 0;
  rays.forEach((ray,i) => {
    const next = rays[(i+1)%rays.length];
    expect(cross(ray,next) > 0, 'ray order');
    if (ray[1] < 0 && next[1] >= 0) crossings++;
  });
  expect(crossings === 1, 'ray winding');
  expect(register?.kind === 'register' && register.bind === 'take' &&
    register.lost === 'stop' && object(register.centres), 'register');
  const entries = Object.entries(register.centres);
  expect(entries.length === 2 && entries.every(([k,p]) => /^[AB]$/.test(k) && pair(p)
    && p.every(n => n >= double[1] && n + double[1] < book.size)), 'preset centres');
}

// Facing a ray as you move clockwise, the sector on its right owns the seam.
// On a 384 px raster the largest product is below 384 million. All integers
// in the distance and cross-product comparisons are exact in JS.
export function score(book, centre, at) {
  const v = [at[0]-centre[0], at[1]-centre[1]];
  const d = v[0]**2 + v[1]**2;
  if (d <= book.inner[0]**2) return book.inner[1];
  if (d <= book.outer[0]**2) return book.outer[1];
  if (d > book.double[1]**2) return 0;
  const i = book.rays.findIndex((ray,i,all) =>
    cross(ray,v) >= 0 && cross(all[(i+1)%all.length],v) < 0);
  expect(i >= 0, 'sector coverage');
  const times = d >= book.double[0]**2 ? 2 :
    d >= book.treble[0]**2 && d <= book.treble[1]**2 ? 3 : 1;
  return book.numbers[i] * times;
}

function validateRound(round, book, register) {
  expect(round?.kind === 'round' && label(round.id), 'round');
  expect(Number.isInteger(round.target) && round.target >= 0 && round.target <= 180, 'target');
  expect(Array.isArray(round.throws) && round.throws.length === 3, 'throw count');
  expect(object(round.choices), 'choices');
  const takes = new Set();
  for (const t of round.throws) {
    expect(label(t?.take) && Object.hasOwn(round.choices,t.take), 'take binding');
    expect(pair(t.at) && t.at.every(x => x >= 0 && x < book.size), 'tip coordinates');
    takes.add(t.take);
  }
  expect(Object.keys(round.choices).length === takes.size, 'unused take');
  for (const take of takes) {
    const options = round.choices[take];
    if (options === null) continue;
    expect(Array.isArray(options) && options.length > 0 &&
      options.every(p => typeof p === 'string' && Object.hasOwn(register.centres,p))
      && new Set(options).size === options.length, 'preset list');
  }
  return [...takes];
}

function product(domains) {
  return domains.reduce((rows,options) =>
    rows.flatMap(row => options.map(p => [...row,p])), [[]]);
}
const sorted = xs => [...new Set(xs)].sort((a,b) => a-b);
const sum = xs => xs.reduce((a,b) => a+b,0);

// Reuse for other discrete calibration problems. Each item has a group key,
// a list of presets per group, and a value conditional on a preset. This
// bounded example never enumerates more than eight assignments.
export function linkedAlternatives(groups, domains, valueAt) {
  const keys = [...new Set(groups)];
  return product(keys.map(k => domains[k])).map(row => {
    const byKey = new Map(keys.map((k,i) => [k,row[i]]));
    const presets = groups.map(k => byKey.get(k));
    const points = presets.map((p,i) => valueAt(i,p));
    return {presets, points, total:sum(points)};
  });
}

export function analyse(book, register, round) {
  validateRules(book,register);
  const takes = validateRound(round,book,register);
  const {id, choices, target} = round;
  const lost = takes.filter(k => choices[k] === null);
  if (lost.length) return {id,target,verdict:'INCOMPLETE',lost,rows:[],totals:[],excludedByLink:[]};

  const groups = round.throws.map(t => t.take);
  const pointsAt = (i,p) => score(book,register.centres[p],round.throws[i].at);
  const rows = linkedAlternatives(groups, choices, pointsAt);
  const totals = sorted(rows.map(r => r.total));
  const verdict = !totals.includes(target) ? 'EXCLUDED' :
    totals.length === 1 ? 'SUPPORTED' : 'UNRESOLVED';

  // Comparison only. Forgetting the group key admits imaginary replays.
  const unbound = product(groups.map(k => choices[k]));
  const loose = sorted(unbound.map(row => sum(row.map((p,i) => pointsAt(i,p)))));
  const excludedByLink = loose.filter(n => !totals.includes(n));
  return {id,target,verdict,lost,rows,totals,excludedByLink};
}
