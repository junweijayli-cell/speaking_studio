'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const C=require('../app.js'),D=require('../scenarios.js');
test('60 complete, uniquely identified scenarios: 30 per pack',()=>{
  assert.equal(D.scenarios.length,60);assert.equal(new Set(D.scenarios.map(s=>s.id)).size,60);
  for(const pack of ['built','generic'])assert.equal(D.scenarios.filter(s=>s.pack===pack).length,30);
  for(const s of D.scenarios)for(const key of ['title','role','audience','ask','stakes','constraint','duration','difficulty'])assert.ok(s[key],s.id+' '+key);
});
test('word tokenisation preserves contractions, normalises apostrophes and supports Unicode',()=>assert.deepEqual(C.tokens('We’re ready, café team!'),["we're",'ready','café','team']));
test('filler matching respects word boundaries',()=>assert.deepEqual(C.countTerms('Human numbers, um, UH. Album. Erm!',D.fillers),{um:1,uh:1,erm:1,er:0,ah:0}));
test('counts repeated and overlapping real-word crutches correctly',()=>{
  const r=C.countTerms('I think, I think: it is basically, basically, just fine. Sort of.',D.crutches);
  assert.equal(r['i think'],2);assert.equal(r.basically,2);assert.equal(r['sort of'],1);assert.equal(r.just,1);
});
test('120 words in 60 seconds gives exactly 120 WPM',()=>{
  const m=C.metrics(Array(120).fill('word').join(' '),60);assert.equal(m.wpm,120);assert.equal(m.paceBand,'Clear');assert.equal(m.subScores.pace,100);
});
test('pace boundaries are inclusive at 110 and 160',()=>{
  for(const n of [110,160])assert.equal(C.metrics(Array(n).fill('a').join(' '),60).paceBand,'Clear');
  assert.equal(C.metrics(Array(161).fill('a').join(' '),60).paceBand,'Fast');
});
test('empty take never receives a positive composite score',()=>{
  const m=C.metrics('',0);assert.equal(m.score,0);assert.equal(m.words,0);assert.ok(Number.isFinite(m.wpm));
});
test('calibration switches the primary tic measure and denominator',()=>{
  const m=C.metrics('um uh basically we should approve the design',60,[],{fillerMode:'stripped'});assert.equal(m.ticLabel,'Crutch phrases');assert.equal(m.ticRate,12.5);
  const f=C.metrics('um uh basically we should approve the design',60,[],{fillerMode:'detectable'});assert.equal(f.ticRate,25);assert.equal(f.ticLabel,'Fillers');
});
test('unknown filler survival uses real-word crutches',()=>assert.equal(C.metrics('um basically ready',10).ticLabel,'Crutch phrases'));
test('hedges, long runs, repeated openers and variety are deterministic',()=>{
  const m=C.metrics('I think maybe we should start. I think hopefully we can finish. '+Array(30).fill('work').join(' ')+'.',30);
  assert.equal(m.hedges['i think'],2);assert.equal(m.longest,30);assert.equal(m.repeated[0].text,'i think');assert.equal(m.repeated[0].count,2);assert.ok(m.ttr<50);
});
test('opening heuristics identify warm-ups without claiming semantic directness',()=>{
  assert.equal(C.opening('So, I recommend this option.').direct,false);assert.equal(C.opening('I recommend approval today.').direct,true);assert.equal(C.opening('There is a building.').direct,false);
});
test('flags acronyms that were undefined on first use',()=>{
  assert.deepEqual(C.acronymFlags('BCA needs the GFA and M&E review.','built'),['BCA','GFA','M&E']);
  assert.deepEqual(C.acronymFlags('The Building and Construction Authority (BCA) needs an update.','built'),[]);
  assert.deepEqual(C.acronymFlags('BCA (Building and Construction Authority) needs an update.','built'),[]);
  assert.ok(C.acronymFlags('BCA needs an update. The Building and Construction Authority reviewed it.','built').includes('BCA'));
});
test('phrase rhythm uses sorted settled delivery timestamps and rejects invalid stamps',()=>{
  const m=C.metrics('one two three',10,[{at:5000},{at:1000},{at:2500},{at:-1},{at:99000}]);
  assert.deepEqual(m.rhythm.gaps,[1.5,2.5]);assert.equal(m.rhythm.longest,2.5);
});
test('typed input has no invented phrase timing',()=>assert.deepEqual(C.metrics('My answer',10,[]).rhythm,{gaps:[],count:0,longest:null}));
test('score weights are normalised and zero weights are safe',()=>{
  const m=C.metrics('I recommend approval.',10,[],{weights:{pace:0,tics:0,sentence:0,opening:10,variety:0}});assert.equal(m.score,95);
  assert.equal(C.metrics('A',10,[],{weights:{}}).score,0);
});
test('word alignment: exact, substitution, deletion, insertion and empty sequences',()=>{
  assert.equal(C.alignWords('red leather','Red leather.').accuracy,100);
  assert.equal(C.alignWords('a b c','a x c').distance,1);
  assert.equal(C.alignWords('a b c','a c').operations.filter(o=>o.type==='delete').length,1);
  assert.equal(C.alignWords('a b','a b c').operations.filter(o=>o.type==='insert').length,1);
  assert.equal(C.alignWords('a b','').accuracy,0);assert.equal(C.alignWords('','a b').accuracy,0);
});
test('articulation score is word accuracy multiplied by pace factor',()=>{
  const target={text:'one two three four',min:100,max:120};
  const m=C.metrics(target.text,2,[],{target});assert.equal(m.articulation.accuracy,100);assert.equal(m.articulation.score,100);
  const slow=C.metrics(target.text,4,[],{target});assert.equal(slow.articulation.score,60);
});
test('take machine rejects impossible transitions',()=>{
  const m=new C.TakeMachine();assert.throws(()=>m.move('review'));for(const step of ['brief','prep','speaking','review','brief','speaking','review'])assert.equal(m.move(step),step);
});
test('streak includes yesterday and handles an absent current day',()=>{
  const takes=['2026-11-17T12:00:00','2026-11-18T12:00:00','2026-11-19T12:00:00'].map(createdAt=>({createdAt}));assert.equal(C.streak(takes,new Date('2026-11-20T12:00:00')),3);assert.equal(C.streak(takes,new Date('2026-11-21T12:00:00')),0);
});
test('streak uses calendar dates across year boundaries',()=>{
  const takes=['2025-12-31T12:00:00','2026-01-01T12:00:00'].map(createdAt=>({createdAt}));assert.equal(C.streak(takes,new Date('2026-01-01T20:00:00')),2);
});
test('CSV quotes newlines, neutralises formula fields and retains transcript',()=>{
  const data=C.csv([{createdAt:'2026-01-01',mode:'scenario',title:'=HYPERLINK("test")',input:'typed',metrics:{duration:60,score:70,wpm:120,ticRate:1},transcript:'First line\n"Second" line'}]);
  assert.ok(data.startsWith('\uFEFF'));assert.ok(data.includes('"\'=HYPERLINK(""test"")"'));assert.ok(data.includes('First line\n""Second"" line'));assert.ok(data.includes('Diction accuracy'));
});
test('weakest dimension routes into a useful drill',()=>{
  const m=C.metrics('I recommend approval.',2);m.subScores.opening=0;const route=C.weakest([{metrics:m}]);assert.equal(route.mode,'pressure');assert.equal(route.dimension,'opening');assert.equal(C.weakest([]).mode,'scenario');
});
test('pressure: small secondary text has at least 4.5:1 contrast on light surfaces',()=>{
  const css=require('node:fs').readFileSync(require.resolve('../styles.css'),'utf8');const color=key=>css.match(new RegExp('--'+key+':(#[0-9a-fA-F]{6})'))[1];
  const luminance=hex=>hex.slice(1).match(/../g).map(v=>parseInt(v,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((total,v,i)=>total+v*[.2126,.7152,.0722][i],0);
  for(const surface of ['bg','paper','sidebar']){const a=luminance(color('muted')),b=luminance(color(surface)),ratio=(Math.max(a,b)+.05)/(Math.min(a,b)+.05);assert.ok(ratio>=4.5,surface+' contrast '+ratio.toFixed(2)+':1');}
});
