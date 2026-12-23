'use strict';
const http=require('node:http'),fs=require('node:fs'),crypto=require('node:crypto');
const {DatabaseSync}=require('node:sqlite');
const {handle,check}=require('./data');
const {ADMIN_PASSWORD,ADMIN_EMAIL,RAILWAY_VOLUME_MOUNT_PATH,PORT}=process.env;
if(!ADMIN_EMAIL || !/^[a-f0-9]{32}:[a-f0-9]{64}$/.test(ADMIN_PASSWORD) || !RAILWAY_VOLUME_MOUNT_PATH) throw Error('Configure volume and admin access');
const db=new DatabaseSync(RAILWAY_VOLUME_MOUNT_PATH+'/reservas.sqlite');
db.exec('PRAGMA busy_timeout=5000; PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL; CREATE TABLE IF NOT EXISTS inventory(id INTEGER PRIMARY KEY CHECK(id=1),body TEXT NOT NULL)');
db.prepare('INSERT OR IGNORE INTO inventory VALUES(1,?)').run(JSON.stringify({version:0,seq:0,ready:false,rows:[],imported:[]}));
const read=db.prepare('SELECT body FROM inventory WHERE id=1'),write=db.prepare('UPDATE inventory SET body=? WHERE id=1');
function transact(x,admin){
  db.exec('BEGIN IMMEDIATE');
  try{
    const s=JSON.parse(read.get().body),seq=s.seq;
    const result=handle(s,x,admin);
    if(result.ok || s.seq!==seq){
      s.version++;write.run(JSON.stringify(s));
    }
    db.exec('COMMIT');
    return result;
  }catch(e){db.exec('ROLLBACK');throw e}
}
const sessions=new Map(),rates=new Map();
setInterval(()=>{rates.clear();for(const [s,t] of sessions)if(t<Date.now())sessions.delete(s)},60000).unref();
const types={html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',css:'text/css',png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',webp:'image/webp',svg:'image/svg+xml',ico:'image/x-icon',avif:'image/avif',woff2:'font/woff2'};
const [salt,hash]=ADMIN_PASSWORD.split(':');
const derive=require('node:util').promisify(crypto.scrypt);
http.createServer(async(req,res)=>{
  res.setHeader('Cache-Control','no-store');
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('Content-Security-Policy',"frame-ancestors 'none'; base-uri 'none'; object-src 'none'");
  try{
    let path=decodeURIComponent(new URL(req.url,'http://local').pathname);
    const sid=(req.headers.cookie||'').match(/(?:^|; )rapel=([a-f0-9]{64})/)?.[1];
    const admin=sessions.get(sid)>Date.now();
    if(path!=='/api'){
      check(!/^\/admin(?:\.html)?\/?$/i.test(path),'No encontrado',404);
      if(path==='/gestion-rapel'){
        res.setHeader('X-Robots-Tag','noindex, nofollow');
        path=admin?'/admin.html':'/login.html';
      }
      if(path.toLowerCase()==='/js/admin.js')check(admin,'Inicia sesión',401);
      if(path==='/')path='/index';
      if(/^\/(index|casa1|cabana[12])$/.test(path))path+='.html';
      check(/^\/(?:(?:index|login|admin|casa1|cabana[12])\.html|js\/(?:main|admin|storage|calendar|property|config)\.js|css\/[\w.-]+\.css|assets\/[\w ./ñáéíóú()-]+)$/i.test(path)&&!path.includes('..'),'No encontrado',404);
      const ext=path.split('.').pop().toLowerCase();
      check(Object.hasOwn(types,ext)&&fs.existsSync(__dirname+path),'No encontrado',404);
      res.setHeader('Content-Type',types[ext]);
      if(path.startsWith('/assets/'))res.setHeader('Cache-Control','public,max-age=3600');
      fs.createReadStream(__dirname+path).on('error',()=>res.destroy()).pipe(res);return;
    }
    res.setHeader('Content-Type','application/json');
    check(req.method==='POST'&&req.headers['content-type']==='application/json'&&(!req.headers.origin||new URL(req.headers.origin).host===req.headers.host),'Acceso denegado',403);
    let body='';req.setEncoding('utf8');
    for await(const chunk of req){body+=chunk;check(body.length<(admin?2000000:5000))}
    const x=JSON.parse(body);check(typeof x?.op==='string');
    if(!admin){
      const key=String(req.headers['x-real-ip']||req.socket.remoteAddress)+':'+x.op;
      check(['calendar','request','login','read','logout'].includes(x.op),'Inicia sesión',401);
      rates.set(key,(rates.get(key)||0)+1);
      check(rates.get(key)<=(x.op==='login'?10:x.op==='request'?30:600),'Espera un minuto.',429);
    }
    if(x.op==='login'||x.op==='logout'){
      let token='';
      if(x.op==='login'){
        check(typeof x.user==='string'&&x.user.trim().toLowerCase()===ADMIN_EMAIL&&typeof x.pass==='string'&&crypto.timingSafeEqual(await derive(x.pass,salt,32),Buffer.from(hash,'hex')),'Datos incorrectos',401);
        token=crypto.randomBytes(32).toString('hex');sessions.set(token,Date.now()+28800000);
      }
      sessions.delete(sid);
      res.setHeader('Set-Cookie','rapel='+token+'; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age='+(token?28800:0));
      return res.end('{}');
    }
    res.end(JSON.stringify(transact(x,admin)));
  }catch(e){
    const known=[400,401,403,404,409,429].includes(e.code);
    res.statusCode=known?e.code:e instanceof SyntaxError?400:500;
    res.end(JSON.stringify({error:known?e.message:'No fue posible procesar la operación.'}));
  }
}).listen(Number(PORT||8080),'0.0.0.0');
