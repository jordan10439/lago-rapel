'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
const {plan,availability}=require('./engine');
const {handle}=require('./data');
const date=d=>'2090-01-'+d;
const stay=(id,houseId,s,e,locked=true)=>({id,houseId,checkIn:date(s),checkOut:date(e),locked,status:'accepted',assigned:true});
const A=stay(1,2,10,15), B=stay(2,3,15,20,false), C=stay(3,2,12,17,false);
const query=(rows,id,arrival)=>availability(rows,id,'2090-01',arrival);
for(const id of [2,3]){
  assert(!query([A],id).includes(date(10)));
  assert.deepEqual(query([A],id),query([A],2));
  assert(query([A,C],id).includes(date(12)));
  assert(!query([A,C],id,date(10)).includes(date(12)));
  assert(!query([A,C],1).includes(date(12)));
  assert.equal(plan([A],{...C,assigned:false,houseId:id}).get(3),3);
  const block={...B,status:'block'};
  assert(query([A,block],id,date(12)).includes(date(17)));
  assert(!query([A,B],id,date(12)).includes(date(17)));
}
assert.deepEqual([...plan([A,B,C],null,true)].sort(),[[1,2],[2,2],[3,3]]);
assert.equal(plan([A,B],null,true).get(2),2);
assert.equal(plan([A,{...B,locked:true}],null,true).get(2),3);
assert.equal(plan([A,C,stay(4,3,13,14)]),null);
assert.equal(plan([A],stay(2,2,15,18)).get(2),2);
const blank=()=>({rows:[],seq:0,version:0,imported:[],ready:true});
const s=blank(),act=x=>handle(s,{version:0,...x},true);
const x={op:'request',houseId:2,checkIn:date(10),checkOut:date(15),firstName:'Ana',lastName:'Prueba',adults:8,children:1};
assert.equal(act(x).total,550000);
act({...x,houseId:3});assert.equal(s.rows.length,1);
act({op:'accept',id:1,apply:true});
act({op:'move',id:1,unit:3,apply:true});assert.equal(s.rows[0].houseId,3);
act({op:'lock',id:1});
assert.throws(()=>act({op:'move',id:1,unit:2,apply:true}));
act({...x,firstName:'Sol'});act({op:'accept',id:2,apply:true});
assert.equal(s.rows[1].houseId,2);
assert.throws(()=>handle(structuredClone(s),{op:'move',id:2,unit:3,version:0,apply:true},true));
assert.throws(()=>act({...x,firstName:'Max'}));
assert.equal(act({...x,houseId:1}).total,650000);
assert.throws(()=>handle(s,{op:'read'},false));
const imp=blank();
for(let i=0;i<2;i++)handle(imp,{op:'import',version:0,requests:[{...x,id:10,status:'accepted'}],blocks:[{...x,id:100,requestId:10}]},true);
assert.equal(imp.rows.length,1);assert(imp.rows[0].locked);
for(const [i,k] of ['casa1','cabana1','cabana2'].entries()){
  const page=fs.readFileSync(k+'.html','utf8');
  assert(page.includes('data-house="'+(i+1)+'"')&&page.includes('calendarContainer'));
  assert(fs.readFileSync('index.html','utf8').includes('href="'+k+'.html"'));
}
console.log('OK: shared calendars, constraints, moves, locking, imports, prices, privacy and routes');
