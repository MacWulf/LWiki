import test from 'node:test';
import assert from 'node:assert/strict';
import { conceptLinks,storedExercises,numericFeedback } from '../src/study.mjs';

const page=n=>'https://wiki.example.org/wiki/spaces/L/pages/'+n;
const article=id=>({id,head:'v',requires:'[]'});
const document=(id,n,links)=>({id,revisions:[{content:{html:links,sources:[{title:'Eredeti Confluence-oldal',url:page(n)}]}}]});
test('imported prerequisite direction and source resolution preserve an acyclic graph',()=>{
  const articles=[article('a'),article('b'),article('c')];
  const documents=[
    document('a',1,'<p><a href="'+page(3)+'">Kapcsolódik</a></p>'),
    document('b',2,'<h2>Előfeltételek</h2><ul><li><a href="'+page(1)+'/Cim">a</a></li></ul>'),
    document('c',3,'<h2>Előfeltételek</h2><p><a href="'+page(2)+'">b</a></p>')
  ];
  assert.deepEqual(conceptLinks(articles,documents),[
    {from:'a',to:'b',type:'prerequisite'},{from:'b',to:'c',type:'prerequisite'},{from:'a',to:'c',type:'reference'}
  ]);
  assert.equal(conceptLinks([{...articles[0],requires:'["c"]'},...articles.slice(1)],documents)
    .filter(edge=>edge.type==='prerequisite').length,2);
});
test('imported exercises require a solution and numeric checks accept Hungarian decimals',()=>{
  const sample=storedExercises({html:'<h2>Önellenőrzés</h2><p>Számold ki.</p><h2>Tipp</h2><p>Szorzás.</p>'+
    '<h2>Megoldás</h2><p>0,5</p><h2>Önellenőrzés</h2><p>Megoldás nélküli kérdés.</p>'});
  assert.deepEqual(sample,[{question:'Számold ki.',hint:'Szorzás.',answer:'0,5',html:'<p>0,5</p>'}]);
  assert.equal(numericFeedback(sample[0].answer,'0.5').correct,true);
  assert.equal(numericFeedback(sample[0].answer,'0.4').correct,false);
  assert.equal(numericFeedback(sample[0].answer,'üres').invalid,true);
  assert.equal(numericFeedback('A pontos válasz szöveges','0'),null);
});
