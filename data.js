'use strict';
const {day,valid,today,plan,availability,fixed,busy,overlap}=require('./engine');
const {calculatePrice}=require('./js/config');
function check(ok,message='Datos inválidos',code=400){
  if(!ok) throw Object.assign(new Error(message),{code});
}
function clean(s){
  check(typeof s==='string'&&s.length<=180&&!/[<>\x00-\x1f]/.test(s));
  return s.trim();
}
function range(x){
  check([1,2,3].includes(x.houseId)&&valid(x.checkIn)&&valid(x.checkOut)&&x.checkIn<x.checkOut,'Revisa la unidad y las fechas de entrada y salida.');
  return {houseId:x.houseId,checkIn:x.checkIn,checkOut:x.checkOut};
}
function request(x){
  const {adults,children}=x;
  const persons=adults+children;
  check([adults,children].every(n=>Number.isSafeInteger(n)&&n>=0)&&persons>0&&persons<=10000);
  const firstName=clean(x.firstName), lastName=clean(x.lastName);
  check(firstName && lastName);
  const r=range(x);
  check((Date.parse(r.checkOut)-Date.parse(r.checkIn))/day<=3660);
  const p=calculatePrice(new Date(r.checkIn),new Date(r.checkOut),persons,r.houseId);
  return {...r,origin:r.houseId,firstName,lastName,guestName:firstName+' '+lastName,persons,adults,children,nights:p.nights,totalPrice:p.total,status:'pending',locked:false,createdAt:new Date().toISOString()};
}
const duplicate=(a,b)=>a.checkIn===b.checkIn&&a.checkOut===b.checkOut&&(a.origin===1)===(b.origin===1)&&a.guestName?.toLowerCase()===b.guestName?.toLowerCase() && a.persons===b.persons;
function handle(state,x,admin){
  const {rows}=state;
  const add=r=>{r.id=++state.seq;rows.push(r)};
  const conflict='Ya no hay disponibilidad para toda la estadía.';
  if(x.op==='calendar'){
    check(valid(x.month+'-01')&&(!x.arrival||valid(x.arrival))&&[1,2,3].includes(x.houseId));
    return {disabled:availability(rows,x.houseId,x.month,x.arrival)};
  }
  if(x.op==='request'){
    const r=request(x);
    check(r.checkIn>=today(),'Selecciona fechas vigentes.');
    check(plan(rows,r),conflict,409);
    if(!rows.some(a=>['pending','accepted'].includes(a.status)&&duplicate(a,r))) add(r);
    return {total:r.totalPrice};
  }
  check(admin,'Inicia sesión',401);
  if(x.op==='read') return {...state,rows:rows.map(r=>{
    if(r.status!=='pending') return {...r,immutable:!!fixed({...r,locked:false})};
    const p=plan(rows,r);
    return {...r,suggestion:p?.get(r.id)||0};
  })};
  check(x.version===state.version,'Hay cambios recientes. Actualiza el panel.',409);
  const r=rows.find(a=>a.id===x.id);
  if(x.op==='manual'||x.op==='payment'){
    const {totalPrice,paid,arrival,departure}=x;
    check([totalPrice,paid].every(n=>Number.isSafeInteger(n)&&n>=0&&n<=9999999999)&&paid<=totalPrice,'Revisa el total y el abono.');
    check([arrival,departure].every(t=>typeof t==='string'&&/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(t)),'Revisa los horarios.');
    let item=r;
    if(x.op==='manual'){
      const guestName=clean(x.guestName), dates=range(x);
      const nights=(Date.parse(dates.checkOut)-Date.parse(dates.checkIn))/day;
      check(guestName&&nights<=3660&&Number.isInteger(x.persons)&&x.persons>0&&x.persons<=10000,'Revisa el nombre, las fechas y los huéspedes.');
      check(!busy(rows).some(a=>a.houseId===dates.houseId&&overlap(a,{...dates,departure})),conflict,409);
      const now=new Date().toISOString();
      item={...dates,origin:dates.houseId,guestName,firstName:guestName,lastName:'',persons:x.persons,nights,status:'accepted',locked:dates.houseId!==1,assigned:true,createdAt:now,acceptedAt:now,manual:true};
    }else check(item&&['pending','accepted'].includes(item.status),'Reserva no disponible.');
    if(x.op==='payment'&&item.status==='accepted'&&departure>'12:00'&&!(item.departure>'12:00')){
      check(!busy(rows).some(a=>a!==item&&a.houseId===item.houseId&&a.checkIn===item.checkOut),'Ya hay otro ingreso o bloqueo ese día. Revisa las fechas antes de ampliar la salida.',409);
    }
    Object.assign(item,{totalPrice,paid,arrival,departure});
    if(x.op==='manual')add(item);
  }else if(x.op==='import'){
    const incoming=x.requests;
    for(const h of x.history||[]){
      const key='h'+clean(String(h.id))+'-'+h.houseId;
      if(state.imported.includes(key))continue;
      check([1,2,3].includes(h.houseId));
      (state.archive??=[]).push(h);
      state.imported.push(key);
    }
    check(Array.isArray(incoming)&&Array.isArray(x.blocks));
    for(const a of incoming){
      check(['pending','accepted','rejected'].includes(a.status));
      const item=request(a);
      const key='r'+clean(String(a.id))+'-'+a.houseId;
      if(state.imported.includes(key))continue;
      const prior=rows.find(b=>duplicate(b,item)&&b.status!=='rejected');
      if(prior && a.status==='accepted' && prior.status==='pending') rows.splice(rows.indexOf(prior),1);
      else if(prior && a.status!=='rejected'){state.imported.push(key);continue}
      add({...item,status:a.status,locked:a.status==='accepted',assigned:a.status==='accepted',createdAt:new Date(a.createdAt||Date.now()).toISOString(),totalPrice:Number.isSafeInteger(a.totalPrice)?a.totalPrice:item.totalPrice});
      state.imported.push(key);
    }
    for(const a of x.blocks){
      const key='b'+clean(String(a.id))+'-'+a.houseId;
      if(state.imported.includes(key))continue;
      const item=range(a);
      if(!rows.some(b=>b.houseId===a.houseId&&b.checkIn===a.checkIn&&b.checkOut===a.checkOut&&
        (b.status==='block'||(a.requestId&&b.status==='accepted'))))
        add({...item,status:'block',locked:true,reason:clean(a.reason||'Bloqueo anterior')});
      state.imported.push(key);
    }
    check(plan(rows.map(a=>({...a,locked:true}))),'Hay fechas superpuestas. Revisa los registros anteriores. No se guardó ningún cambio.',409);
  }else if(x.op==='block'){
    const item={...range(x),reason:clean(x.reason||'Uso personal'),status:'block',locked:true};
    check(!busy(rows).some(a=>a.houseId===item.houseId&&overlap(a,item)),conflict,409);
    add(item);
  }else if(['optimize','accept','move'].includes(x.op)){
    if(x.op==='accept'){
      check(r?.status==='pending'&&r.checkIn>=today(),'Solicitud vencida o ya procesada.');
      check(state.ready,'Primero revisa los datos anteriores en el resumen.');
      if(x.unit){check(r.houseId!==1&&[2,3].includes(x.unit));r.houseId=x.unit;r.locked=true}
    }
    if(x.op==='move'){
      check(r?.status==='accepted'&&!fixed(r)&&[2,3].includes(x.unit),'Asignación definitiva o estadía ya iniciada.');
      r.locked=true;r.houseId=x.unit;
    }
    const p=plan(rows,x.op==='accept'?r:null,x.op==='optimize');
    check(p,conflict,409);
    const changes=[];
    for(const a of rows) if(p.has(a.id)){
      const to=p.get(a.id);
      if(to!==a.houseId||a===r)changes.push({id:a.id,name:a.guestName,start:a.checkIn,end:a.checkOut,to});
      a.houseId=to;
    }
    if(!x.apply)return {changes};
    if(x.op==='accept'){r.status='accepted';r.assigned=true;r.acceptedAt=new Date().toISOString()}
    if(x.op==='move'||x.op==='accept')r.locked=false;
  }else if(x.op==='lock'){
    check(r?.status==='accepted'&&r.houseId!==1);r.locked=!r.locked;
  }else if(x.op==='reject'){
    check(r?.status==='pending');r.status='rejected';
  }else if(x.op==='delete'){
    check(r && !(r.status==='accepted'&&r.locked),'Desbloquea la asignación antes de eliminarla.');
    rows.splice(rows.indexOf(r),1);
  }else if(x.op==='ready')state.ready=true;
  else check(false);
  return {ok:true};
}
module.exports={handle,check};
