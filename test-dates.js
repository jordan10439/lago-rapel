const assert=require('node:assert/strict');
const Calendar=new Function('document','setInterval','bookingAPI',require('fs').readFileSync(__dirname+'/js/calendar.js','utf8')+';return Calendar');
const noop=()=>{};
(async()=>{
for(const id of [1,2,3]){
const clear={},note={},wrap={children:[],removeAttribute:noop,setAttribute:noop,querySelectorAll:()=>[]};
const container={id:"cal",querySelector:k=>k==='.cal-clear'?clear:note};
const doc={getElementById:k=>k==='cal'?container:k==='cal_wrap'?wrap:{addEventListener:noop},addEventListener:noop};
let arrival,selected=false;
const C=Calendar(doc,noop,async x=>{arrival=x.arrival;return {disabled:[]}});
const c=new C('cal',id,{onStart:()=>selected=false,onSelect:()=>selected=true});
const click=async(n,blocked=false)=>{c.handleDayClick({dataset:{date:'2032-01-'+n},classList:{contains:k=>blocked&&k==='blocked-day'}});await Promise.resolve()};
await Promise.resolve();
await click(10);await click(10);assert(!c.checkIn&&!arrival);
await click(10);await click(13);assert(selected);
await click(13);assert(!selected&&c.selecting&&arrival==='2032-01-13');
await click(16);assert(selected);clear.onclick();await Promise.resolve();
assert(!selected&&!c.checkIn&&!c.checkOut&&!arrival&&clear.disabled);
await click(17,true);assert(!c.checkIn);
await click(23);await click(25);
await click(25);await click(26);
assert.equal(c.checkIn.getDate(),25);assert.equal(c.checkOut.getDate(),26);
await click(26);await click(27);
assert.equal(c.checkIn.getDate(),26);assert.equal(c.checkOut.getDate(),27);
await click(23);await click(25);await click(26);await click(27);
assert.equal(c.checkIn.getDate(),26);assert.equal(c.checkOut.getDate(),27);
c.viewYear=2032;c.viewMonth=0;
wrap.querySelector=key=>({dataset:{date:key.split('"')[1]},classList:{contains:()=>false}});
c.renderMonth();click(23);click(25);click(25);click(26);
await new Promise(resolve=>setImmediate(resolve));
assert.equal(c.checkIn.getDate(),25);assert.equal(c.checkOut.getDate(),26);
}
})();