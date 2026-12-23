'use strict';
const day = 86400000;
const iso = t => new Date(t).toISOString().slice(0,10);
const valid = d => typeof d==='string' && /^\d{4}-\d\d-\d\d$/.test(d) && Number.isFinite(Date.parse(d)) && iso(Date.parse(d))===d;
const clock=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Santiago'});
const today=()=>clock.format(new Date());
const fixed = r => r.locked || r.status==='block' || r.houseId===1 || r.checkIn<=today() && r.status==='accepted' && r.assigned;
const busy = rows => rows.filter(r=>['accepted','block'].includes(r.status));
const endDay = r=>Date.parse(r.checkOut)/day + Number(r.departure>'12:00');
const overlap = (a,b)=>Date.parse(a.checkIn)/day<endDay(b) && Date.parse(b.checkIn)/day<endDay(a);

// Sweep half-open stays. The last departure on each unit is sufficient
// for feasibility and scoring. Equal states keep the cheapest predecessor.
function plan(rows, candidate=null, optimize=false){
  const list=busy(rows);
  if(candidate) list.push(candidate);
  const homes=list.filter(r=>r.houseId===1).sort((a,b)=>a.checkIn.localeCompare(b.checkIn));
  if(homes.some((r,i)=>i && overlap(r,homes[i-1]))) return null;
  const stays=list.filter(r=>r.houseId!==1).sort((a,b)=>a.checkIn.localeCompare(b.checkIn)||a.id-b.id);
  let states=[{ends:[-Infinity,-Infinity],cost:0,moves:0}];
  for(const r of stays){
    const start=Date.parse(r.checkIn)/day, end=endDay(r);
    const next=new Map();
    const units=fixed(r)?[r.houseId]:[2,3];
    for(const prev of states) for(const unit of units){
      const gap=start-prev.ends[unit-2];
      if(gap<0) continue;
      const ends=prev.ends.slice();
      ends[unit-2]=end;
      const cost=prev.cost+(gap===1?4:gap===0?-1:0);
      const moves=prev.moves+Number(!!r.assigned && unit!==r.houseId);
      const rank= optimize ? cost*(stays.length+1)+moves : moves*(6*stays.length+1)+cost;
      const key=ends.map(d=>Math.max(start-2,d)).join(',');
      if(!next.has(key)||rank<next.get(key).rank)
        next.set(key,{ends,prev,unit,id:r.id,cost,moves,rank});
    }
    if(!next.size) return null;
    states=[...next.values()];
  }
  const result=new Map(homes.map(r=>[r.id,1]));
  let node=states.sort((a,b)=>a.rank-b.rank)[0];
  while(node.prev){result.set(node.id,node.unit);node=node.prev}
  return result;
}
function availability(rows,houseId,month,arrival){
  const disabled=[];
  for(let n=1;n<=31;n++){
    const date=month+'-'+String(n).padStart(2,'0');
    if(!valid(date)) break;
    const exit=arrival && arrival<date;
    const checkIn=exit?arrival:date, checkOut=exit?date:iso(Date.parse(date)+day);
    if(!plan(rows,{id:-1,houseId,checkIn,checkOut})) disabled.push(date);
  }
  return disabled;
}
module.exports={day,valid,today,plan,availability,fixed,busy,overlap};
