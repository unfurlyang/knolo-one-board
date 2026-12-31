const $ = id => document.getElementById(id);
const {facts, report, repo} = replay;
const ids = report.rounds.map(r=>r.id);
const pad = n => String(n).padStart(2,'0');
const ledger = ids.map(id=>analyse(facts.scorebook,facts.register,facts[id]));
const endpoint = repo+'/blob/main/';
const params = new URLSearchParams(location.search);
let lang = params.get('lang') === 'zh' ? 'zh' : 'en';
let current = Math.max(0,ids.indexOf(location.hash.slice(1)));
let chosen=0, focus=0;
const dict = () => words[lang];
const chips = ['×','?','✓','–'];
const actions = ['EXCLUDED','UNRESOLVED','SUPPORTED','INCOMPLETE'];
const centre = key => facts.register.centres[key];
const point = ([x,y]) => '('+x+', '+y+')';
function button(text,click) {
  const b=document.createElement('button');
  b.type='button'; b.textContent=text;
  b.addEventListener('click',click);
  return b;
}
function link(file,text) {
  const a=document.createElement('a');
  a.href=file==='' ? repo : endpoint+file;
  a.target='_blank';a.rel='noopener';a.textContent=text+' ↗';
  return a;
}
function segment(r1,r2,i) {
  const polar=(r,j) => {
    const [x,y]=facts.scorebook.rays[j%20], scale=r/Math.hypot(x,y);
    return (x*scale).toFixed(4)+' '+(y*scale).toFixed(4);
  };
  return 'M'+polar(r1,i)+' L'+polar(r2,i)+' A'+r2+' '+r2+' 0 0 1 '+polar(r2,i+1)
    +' L'+polar(r1,i+1)+' A'+r1+' '+r1+' 0 0 0 '+polar(r1,i)+'Z';
}

function boardArt() {
  const {numbers,inner,outer,double,treble}=facts.scorebook;
  const ink='#1f2325', red='#ec522f', green='#008269', cream='#f7ebcc';
  let s='<circle r="193" fill="#101929" opacity=".24" cy="6"/><circle r="193" fill="#161b1e" stroke="#121412" stroke-width="2.4"/>';
  s+='<circle r="190" fill="none" stroke="#454848" stroke-width=".65"/>';
  numbers.forEach((n,i)=>{
    const a=i*Math.PI/10;
    s+='<text x="'+(180*Math.sin(a))+'" y="'+(-180*Math.cos(a)+4.7)+'" fill="#faf5db" font-family="Arial,sans-serif" font-weight="700" font-size="14.5" text-anchor="middle">'+n+'</text>';
    for (const [r,R,colour] of [[outer[0],treble[0],false],[treble[0],treble[1],true],[treble[1],double[0],false],[double[0],double[1],true]]){
      const fill=colour ? (i%2 ? green:red) : (i%2 ? cream:ink);
      s+='<path fill="'+fill+'" d="'+segment(r,R,i)+'" stroke="#b8b5a8" stroke-width=".55"/>';
    }
  });
  for(const [r,c] of [[outer[0],green],[inner[0],red]]) s+='<circle r="'+r+'" fill="'+c+'" stroke="#e1dacb" stroke-width=".75"/>';
  return s;
}
const art=boardArt();

function rowsFor(row,round) {
  if (!row.excludedByLink.length) return row.rows;
  // Expose one invalid combination as a labelled contrast, never as a witness.
  const options = round.throws.map(t=>round.choices[t.take]);
  for (const a of options[0]) for (const b of options[1]) for (const c of [...options[2]].sort((x,y)=>Number(y===b)-Number(x===b))) {
    const presets=[a,b,c];
    const points=round.throws.map((t,i)=>score(facts.scorebook,centre(presets[i]),t.at));
    const total=points.reduce((x,y)=>x+y);
    if (total === (row.excludedByLink.includes(row.target) ? row.target : row.excludedByLink[0])) {
      return [...row.rows,{presets,points,total,invalid:true}];
    }
  }
  return row.rows;
}

function view() {
  const d=dict(), outcome=ledger[current], round=facts[outcome.id];
  const all=rowsFor(outcome,round), item=all[chosen], key=item?.presets[focus];
  const mark=key && centre(key);
  $('take-label').textContent=d.take+' '+pad(current+1)+' / 06';
  $('preset').textContent=key ? key+'  '+point(mark) : d.lost;
  $('board').setAttribute('aria-label',key ? d.board+key : d.lost);
  let svg=mark ? '<defs><g id="registered">'+art+'</g></defs><use href="#registered" transform="translate('+(mark[0]+26)+' '+(mark[1]+26)+')"/>' : '';
  svg+='<path d="M26 43V26h17 M393 26h17v17 M410 393v17h-17 M43 410H26v-17" fill="none" stroke="#fff" stroke-width="1.3" opacity=".68"/>';
  round.throws.forEach(({at},i)=>{
    const [dx,dy]=at[1]>300 ? [-72,46] : at[0]<100 ? [-43,-27] : at[1]<110 ? [43,29] : [42,24];
    const x=26+at[0],y=26+at[1];
    const hot=$('hotspots').children[i];
    hot.style.left=(x+dx)*100/436+'%';hot.style.top=(y+dy)*100/436+'%';
    hot.setAttribute('aria-pressed',String(focus===i));
    hot.setAttribute('aria-label',d.view+' '+(i+1)+' '+point(at));
    const color=i===focus ? '#e1fc62' : '#fff';
    const opacity=!item || key===item.presets[i] ? 1 : .5;
    svg+='<g transform="translate('+x+' '+y+')" opacity="'+opacity+'">';
    if(i===focus) svg+='<circle r="12" fill="none" stroke="#202022" stroke-width="3.3"/><circle r="12" fill="none" stroke="'+color+'" stroke-width="1.5"/>';
    for(const [ink,width] of [['#14191f',4], [color,1.85]]) {
      svg+='<path d="M0 0L'+dx+' '+dy+'" stroke="'+ink+'" stroke-width="'+width+'"/>';
    }
    svg+='<circle r="4.65" fill="'+color+'" stroke="#1a1a1b" stroke-width="1.85"/></g>';
  });
  if (mark) {
    // A sixfold crop keeps a dart next to a wire legible on small screens.
    const [x,y]=round.throws[focus].at;
    svg+='<g transform="translate(391 389)"><clipPath id="zoom"><circle r="39"/></clipPath>';
    svg+='<circle r="41" fill="#111620" stroke="white" stroke-width="2"/>';
    svg+='<g clip-path="url(#zoom)"><use href="#registered" transform="scale(6) translate('+(mark[0]-x)+' '+(mark[1]-y)+')"/></g>';
    svg+='<circle r="4.6" fill="#e1fc62" stroke="#141416" stroke-width="1.7"/>';
    svg+='<circle r="10" fill="none" stroke="#111" stroke-width="2.7"/><circle r="10" fill="none" stroke="#e1fc62" stroke-width="1.35"/></g>';
  }
  $('board').innerHTML=svg;
  const part=lang==='zh' ? '第'+(focus+1)+'镖' : d.throw+' '+(focus+1);
  const info=item ? item.points[focus]+' '+d.point : '—';
  $('focus').textContent=part+'  /  '+point(round.throws[focus].at)+'  /  '+info;
  [...$('rows').children].forEach((b,i)=>b.setAttribute('aria-pressed',String(i===chosen)));
  const detail=$('detail');
  detail.replaceChildren();
  if (!item) { detail.textContent=d.withheld; return; }
  const strong=document.createElement(item.invalid?'b':'strong');
  const line=document.createElement('p');
  strong.textContent=item.invalid ? d.warning : d.selected+' '+item.presets.join(' · ');
  line.append(strong);
  detail.append(line,item.invalid ? d.wrong : all.length>outcome.rows.length ? d.mixed : d.locked);
}
function showProof(id) {
  const d=dict();
  $('sources').replaceChildren();
  for (const key of ['scorebook','register',id]) {
    const src=report.links.find(l=>l.name===key);
    const el=document.createElement('article'),h=document.createElement('h3'),p=document.createElement('p');
    h.textContent=d.names[key]||d.labels[current];
    p.textContent=d.lookup+'   “'+src.query+'”  ·  '+src.objectId;
    el.append(h,p,link(src.source,d.input),link(src.bundle,d.receipt));
    $('sources').append(el);
  }
  const pin=$('pinline');
  pin.replaceChildren(link('pack/verify-cite.json',d.outputs),document.createTextNode('   /   '),link('',d.script));
  for(const [k,v] of Object.entries(report.pin)) {
    const item=document.createElement('div');
    item.textContent=k+'  '+v;
    pin.append(item);
  }
}

function showRecord() {
  const d=dict(),r=ledger[current],round=facts[r.id];
  $('picker').value=String(current);
  [...$('cases').children].forEach((b,i)=>b.setAttribute('aria-pressed',String(i===current)));
  $('title').innerHTML=d.questions[current]+'<em>'+r.target+'</em>'+d.titleEnd;
  document.title='One Board · '+$('title').textContent;
  document.body.dataset.verdict=r.verdict;
  $('symbol').textContent=chips[actions.indexOf(r.verdict)];
  $('verdict').textContent=d.verdict[r.verdict];
  $('why').textContent=d.why[current];
  $('columns').innerHTML=d.cols.map(t=>'<span>'+t+'</span>').join('');
  $('columns').hidden=!r.rows.length;
  $('columns').style.display=r.rows.length ? '' : 'none';
  $('rows').replaceChildren();
  rowsFor(r,round).forEach((item,i)=>{
    const b=button('',()=>{chosen=i;focus=item.invalid||new Set(item.presets).size>1 ? 1 : 0;view();});
    b.className='row'+(item.invalid?' bad':'');
    const marks=item.presets.map(p=>'<span>'+p+'</span>').join('');
    b.innerHTML='<span class="code">'+marks+(item.invalid?'<small>×</small>':'')+'</span>'+
      item.points.map(n=>'<span>'+n+'</span>').join('')+'<strong>'+item.total+'</strong>';
    b.setAttribute('aria-label',(item.invalid?d.warning+' ':'')+item.presets.join(' ')+'  '+item.points.join(' + ')+' = '+item.total);
    $('rows').append(b);
  });
  showProof(r.id);view();
}

function choose(index) {
  current=index;
  const r=ledger[index];
  chosen=Math.max(0,r.rows.findIndex(x=>x.total===r.target));
  focus=current===1||current===2 ? 1:0;
  if (location.hash.slice(1)!==r.id) location.hash=r.id;
  showRecord();
}

function translate() {
  const d=dict();
  document.documentElement.lang=lang;
  for(const el of document.querySelectorAll('[data-i]'))el.textContent=d[el.dataset.i];
  $('lang').textContent=d.lang;
  $('lang').lang=lang==='en'?'zh':'en';
  $('steps').innerHTML=d.help.map(t=>'<p>'+t+'</p>').join('');
  $('prev').setAttribute('aria-label',d.prev); $('next').setAttribute('aria-label',d.next);
  document.querySelector('.close').setAttribute('aria-label',lang==='zh'?'关闭':'Close');
  $('cases').replaceChildren();$('picker').replaceChildren();
  $('cases').setAttribute('aria-label',d.record);
  d.labels.forEach((name,i)=>{
    const br=button(name,()=>choose(i)), num=document.createElement('span');
    num.textContent=pad(i+1);br.prepend(num);
    $('cases').append(br);
    $('picker').add(new Option(pad(i+1)+'  '+name,String(i)));
  });
}
for (let i=0;i<3;i++) $('hotspots').append(button(String(i+1),()=>{focus=i;view()}));
$('lang').onclick=()=>{lang=lang==='en'?'zh':'en';translate();showRecord()};
$('about').onclick=()=>$('help').showModal();
$('prev').onclick=()=>{focus=(focus+2)%3;view()};
$('next').onclick=()=>{focus=(focus+1)%3;view()};
$('picker').onchange=()=>choose(Number($('picker').value));
addEventListener('hashchange',()=>{
  const i=Math.max(0,ids.indexOf(location.hash.slice(1)));if (i!==current) choose(i);
});
translate();
if (current) choose(current); else showRecord();
