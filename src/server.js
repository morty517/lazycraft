const http=require('http'),fs=require('fs'),path=require('path'),os=require('os'),{spawn}=require('child_process')
const {WebSocketServer}=require('ws'),mineflayer=require('mineflayer'),nbtLib=require('prismarine-nbt'),{Vec3}=require('vec3')
const {WorldFile}=require('./worldfile')
const ASSETS=require('./assets')
const VER='1.21.8',reg=require('prismarine-registry')(VER),Block=require('prismarine-block')(reg)
const LOGIN=require('minecraft-data')(VER).loginPacket
const argv=process.argv.slice(2),PACKED=ASSETS.packed
const PORT=+(process.env.PORT||5177),NOOPEN=argv.includes('--no-open')
const CFG=path.join(PACKED?path.dirname(process.execPath):process.cwd(),'lazycraft.json')
let cfg={nick:'LazyCat',view:6,servers:[{name:'mortyac',host:'mortyac.playit.plus',cmd:''}],worlds:[]}
try{cfg={...cfg,...JSON.parse(fs.readFileSync(CFG))}}catch{}
const saveCfg=()=>{try{fs.writeFileSync(CFG,JSON.stringify(cfg,null,1))}catch(e){console.log('конфиг не сохранился:',e.message)}}

function listWorlds(){const a=[],roots=[process.env.APPDATA&&path.join(process.env.APPDATA,'.minecraft','saves'),path.join(os.homedir(),'.minecraft','saves')].filter(Boolean)
  for(const r of roots)try{for(const d of fs.readdirSync(r))if(fs.existsSync(path.join(r,d,'level.dat')))a.push({name:d,dir:path.join(r,d),t:fs.statSync(path.join(r,d,'level.dat')).mtimeMs})}catch{}
  a.sort((x,y)=>y.t-x.t);for(const d of cfg.worlds)if(!a.some(x=>x.dir==d))a.unshift({name:path.basename(d),dir:d});return a}

// ---- тексты ----
function flat(v){if(v==null)return'';if(typeof v=='string')return v;if(typeof v!='object')return String(v);if(Array.isArray(v))return v.map(flat).join('')
  return(v['']!==undefined?flat(v['']):'')+(v.text??(v.fallback??v.translate??''))+(v.extra?flat(v.extra):'')}
const line=v=>{if(typeof v=='string'&&/^\s*[{["]/.test(v))try{return flat(JSON.parse(v))}catch{}return flat(v)}
function signOf(x,y,z,data,state){const f=(data.front_text?.messages||[]).map(line),b=(data.back_text?.messages||[]).map(line)
  if(!f.some(s=>s.trim())&&!b.some(s=>s.trim()))return null
  const bl=Block.fromStateId(state,0);if(!/sign$/.test(bl.name))return null
  const p=bl.getProperties(),hang=bl.name.includes('hanging'),wall=bl.name.includes('wall')
  const deg=p.facing?{south:0,west:90,north:180,east:270}[p.facing]:(+p.rotation||0)*22.5
  return{p:[x,y,z],deg,wall:wall&&!hang,hang,f,b,glow:data.front_text?.color}}

const S=(ws,o)=>ws.readyState==1&&ws.send(JSON.stringify(o))
function sendCol(ws,x,z,secs){const b=Buffer.alloc(12+secs.length*8196);b.writeInt32LE(x,0);b.writeInt32LE(z,4);b.writeInt32LE(secs.length,8)
  let o=12;for(const[y,d]of secs){b.writeInt32LE(y,o);Buffer.from(d.buffer,d.byteOffset,8192).copy(b,o+4);o+=8196}ws.send(b)}

// ---- сессия на серваке ----
function online(ws,q){
  const host=String(q.host||'').trim(),m=host.match(/^(.*?)(?::(\d+))?$/)
  const view=Math.max(2,Math.min(16,q.view|0||6))
  const bot=mineflayer.createBot({host:m[1],port:m[2]?+m[2]:undefined,username:String(q.nick||'LazyCraft').slice(0,16),auth:'offline',version:VER,viewDistance:view,hideErrors:true,checkTimeoutInterval:60000})
  let alive=true,ready=false,canFly=false,flying=false,keys={},vel=[0,0,0],why='',openedByClick=0
  const queue=new Map(),sent=new Set(),upd=[],known=new Map(),dirtySigns=new Set()
  // bareiron и друзья не шлют тела реестров (думают, что клиент ванильный): берём из встроенных данных
  bot._client.prependListener('registry_data',p=>{if(!p.entries)return;const st=LOGIN.dimensionCodec?.[p.id]?.entries||[],full=k=>'minecraft:'+k.replace('minecraft:','')
    p.entries=p.entries.map(e=>e.value?e:{...e,value:st.find(x=>full(x.key)==full(e.key))?.value}).map(e=>e.value?e:{...e,value:{type:"compound",value:{}}})})
  const say=(t,o={})=>S(ws,{t,...o})
  const colSigns=(cx,cz)=>{const c=bot.world?.getColumn(cx,cz);if(!c)return;const l=[]
    for(const[k,v]of Object.entries(c.blockEntities||{})){try{const[a,y,b]=k.split(',').map(Number),d=nbtLib.simplify(v);if(!d.front_text)continue
      const st=c.getBlockStateId(new Vec3(a&15,y,b&15));const s=signOf(cx*16+(a&15),y,cz*16+(b&15),d,st);if(s)l.push(s)}catch{}}
    say('signs',{k:cx+','+cz,l})}
  bot.on('chunkColumnLoad',p=>{const x=p.x>>4,z=p.z>>4;queue.set(x+','+z,[x,z])})
  bot.on('chunkColumnUnload',p=>{const k=(p.x>>4)+','+(p.z>>4);queue.delete(k);sent.delete(k);say('unload',{k})})
  bot.on('blockUpdate',(a,b)=>{const p=b?.position||a?.position;if(!p)return;if(/sign$/.test(a?.name)||/sign$/.test(b?.name))dirtySigns.add((p.x>>4)+','+(p.z>>4));if(b&&(!a||a.stateId!==b.stateId))upd.push(p.x,p.y,p.z,b.stateId)})
  bot._client.on('tile_entity_data',p=>dirtySigns.add((p.location.x>>4)+','+(p.location.z>>4)))
  const pump=()=>{if(!bot.entity||!queue.size||ws.bufferedAmount>4e6)return
    const px=bot.entity.position.x>>4,pz=bot.entity.position.z>>4
    const l=[...queue.values()].sort((a,b)=>Math.hypot(a[0]-px,a[1]-pz)-Math.hypot(b[0]-px,b[1]-pz)).slice(0,6)
    for(const[x,z]of l){queue.delete(x+','+z);const c=bot.world.getColumn(x,z);if(!c)continue
      const secs=[];c.sections.forEach((s,i)=>{if(!s||(s.data.constructor.name.startsWith('Single')&&s.data.get(0)==0))return
        const d=new Uint16Array(4096);let any=0;for(let j=0;j<4096;j++)any|=d[j]=s.data.get(j);if(any)secs.push([i+(c.minY>>4),d])})
      sendCol(ws,x,z,secs);sent.add(x+','+z);if(Object.keys(c.blockEntities||{}).length)colSigns(x,z)}}
  const hits=(p)=>{for(let x=Math.floor(p.x-.3);x<=Math.floor(p.x+.3);x++)for(let y=Math.floor(p.y);y<=Math.floor(p.y+1.8);y++)for(let z=Math.floor(p.z-.3);z<=Math.floor(p.z+.3);z++){
      const b=bot.blockAt(new Vec3(x,y,z),false);if(b)for(const s of b.shapes)if(p.x+.3>x+s[0]&&p.x-.3<x+s[3]&&p.y+1.8>y+s[1]&&p.y<y+s[4]&&p.z+.3>z+s[2]&&p.z-.3<z+s[5])return true}return false}
  const setFly=v=>{if(bot.game?.gameMode=='spectator')v=true;flying=v&&(canFly||bot.game?.gameMode=='spectator');bot.physicsEnabled=!flying;vel=[0,0,0];if(bot.entity)bot.entity.velocity.set(0,0,0)}
  bot._client.on('abilities',p=>{canFly=!!(p.flags&4);setFly(!!(p.flags&2))})
  const tick=setInterval(()=>{if(!alive||!bot.entity?.position)return
    if(flying&&bot.blockAt(bot.entity.position)){const e=bot.entity,f=(keys.w?1:0)-(keys.s?1:0),r=(keys.d?1:0)-(keys.a?1:0),u=(keys.jump?1:0)-(keys.sneak?1:0),sp=keys.sprint?1:.5,n=Math.hypot(f,r)||1
      const want=[(-Math.sin(e.yaw)*f+Math.cos(e.yaw)*r)/n*sp,u*.4*(keys.sprint?1.6:1),(-Math.cos(e.yaw)*f-Math.sin(e.yaw)*r)/n*sp]
      const ghost=bot.game.gameMode=='spectator'
      ;['x','y','z'].forEach((a,i)=>{vel[i]+=(want[i]-vel[i])*.45;if(Math.abs(vel[i])<.003){vel[i]=0;return}
        e.position[a]+=vel[i];if(!ghost&&hits(e.position)){e.position[a]-=vel[i];if(a=='y'&&vel[i]<0&&bot.game.gameMode!='spectator'&&keys.sneak){api.fly(false)}vel[i]=0}})}
    const p=bot.entity.position;if(Number.isFinite(p.x))say('pos',{p:[p.x,p.y,p.z]})
    pump()
    if(upd.length){say('upd',{l:upd.splice(0)})}
    if(dirtySigns.size){for(const k of dirtySigns)if(sent.has(k))colSigns(...k.split(',').map(Number));dirtySigns.clear()}
  },50)
  const meta=e=>{let label='',extra=null
    const M=e.metadata||[]
    if(e.type=='player')label=e.username||''
    else if(e.name=='text_display'){const t=M[23];try{label=t?new Chat(t).toMotd():''}catch{}extra={s:M[12]}}
    else if(e.name=='block_display')extra={b:M[23],o:M[11],s:M[12]}
    else{try{const c=e.getCustomName?.();if(c)label=c.toMotd()}catch{}}
    return{n:e.name||'?',l:label,w:e.width||.6,h:e.height||1,x:extra}}
  const Chat=require('prismarine-chat')(reg)
  const ents=setInterval(()=>{if(!alive||!bot.entity?.position)return
    const l=[],c=bot.entity.position,now=new Set()
    for(const id in bot.entities){const e=bot.entities[id];if(e===bot.entity||!e.position||!e.isValid&&e.isValid!==undefined)continue
      if(e.position.distanceTo(c)>view*16)continue;now.add(e.id)
      const m=meta(e),j=JSON.stringify(m);if(known.get(e.id)!==j){known.set(e.id,j);say('ent',{id:e.id,m})}
      l.push(e.id,+e.position.x.toFixed(2),+e.position.y.toFixed(2),+e.position.z.toFixed(2),+(e.yaw||0).toFixed(2),+(e.pitch||0).toFixed(2),+(e.headYaw??e.yaw??0).toFixed(2))}
    for(const id of known.keys())if(!now.has(id))known.delete(id)
    say('ents',{l})},100)
  const slow=setInterval(()=>{if(!alive)return
    const s=bot._client.socket;say('info',{players:Object.values(bot.players||{}).map(p=>[p.username,p.ping]),rx:s?.bytesRead||0,tx:s?.bytesWritten||0,hp:bot.health,food:bot.food,gm:bot.game?.gameMode,dim:bot.game?.dimension,fly:flying,canFly,time:bot.time?.timeOfDay})},1000)
  bot.once('spawn',()=>{ready=true;say('spawn');if(q.cmd)setTimeout(()=>alive&&bot.chat(q.cmd),1200)})
  bot.on('message',(msg,pos)=>say('chat',{m:msg.toMotd(),bar:pos=='game_info'}))
  bot.on('title',(t,k)=>{let s=t;try{s=new Chat(typeof t=='string'?JSON.parse(t):t).toMotd()}catch{}say('chat',{m:String(s),bar:true})})
  bot.on('forcedMove',()=>say('tp'))
  bot.on('resourcePack',()=>{try{bot.acceptResourcePack()}catch{}})
  bot.on('windowOpen',w=>{const ro=Date.now()-openedByClick<2500;const dump=()=>{if(bot.currentWindow!==w)return
      let title='';try{title=typeof w.title=='string'?line(w.title):line(nbtLib.simplify(w.title))}catch{}
      const l=[];for(let i=0;i<w.inventoryStart;i++){const it=w.slots[i];if(!it)continue;let n=it.displayName;try{if(it.customName)n=line(it.customName)||n}catch{}l.push([i,n,it.count])}
      say('win',{title,l,ro})}
    dump();setTimeout(dump,300);w.on('updateSlot',()=>{clearTimeout(w._d);w._d=setTimeout(dump,80)})})
  bot.on('windowClose',()=>say('winclose'))
  bot.on('kicked',r=>{try{why=new Chat(typeof r=='string'?JSON.parse(r):r).toMotd()}catch{why=String(r)}})
  bot.on('error',e=>{if(!why)why=e.code=='ECONNREFUSED'?'Сервак не отвечает (ECONNREFUSED)':e.code=='ENOTFOUND'?'Нет такого адреса':String(e.message||e.code||e);if(!ready)setTimeout(()=>api.stop(true),50);else console.log('ошибка:',e.message)})
  bot.on('end',r=>{if(!why)why=String(r);api.stop(true)})
  const USE=/(door|button|lever|chest|barrel|shulker_box|fence_gate|crafting_table|furnace|smoker|bell|lectern|anvil|enchanting_table|hopper|dispenser|dropper|loom|stonecutter|grindstone|cartography_table|smithing_table|beacon|brewing_stand|repeater|comparator|note_block|daylight_detector)$/
  const api={
    look:o=>{if(bot.entity&&Number.isFinite(o.y)&&Number.isFinite(o.p))bot.look(o.y,o.p,true)},
    keys:o=>{keys=o.k||{};if(!bot.entity)return;const mp={forward:'w',back:'s',left:'a',right:'d',jump:'jump',sneak:'sneak',sprint:'sprint'}
      for(const k in mp)bot.setControlState(k,!!keys[mp[k]]&&(!flying||k=='sprint'))},
    fly:v=>{const on=typeof v=='boolean'?v:!flying;if(!canFly)return;setFly(on);try{bot._client.write('abilities',{flags:flying?2:0})}catch{}},
    chat:o=>{const s=String(o.m||'').slice(0,256);if(s&&ready)try{bot.chat(s)}catch(e){say('chat',{m:'§c'+e.message})}},
    use:()=>{if(!ready)return;const e=bot.entityAtCursor?.(3.5);if(e){bot.activateEntity(e).catch(()=>{});return}
      const b=bot.blockAtCursor(4.5);if(!b)return;if(!USE.test(b.name))return say('chat',{m:'§7'+b.displayName,bar:true})
      openedByClick=Date.now();bot.activateBlock(b).catch(()=>{})},
    click:o=>{if(bot.currentWindow)bot.simpleClick.leftMouse(o.i|0).catch(()=>{})},
    winclose:()=>{if(bot.currentWindow)bot.closeWindow(bot.currentWindow)},
    stop:ended=>{if(!alive)return;alive=false;clearInterval(tick);clearInterval(ents);clearInterval(slow);try{bot.quit()}catch{}try{bot._client.end()}catch{}if(ended===true)say('end',{why});ws.sess=null}}
  return api}

// ---- локальный мир ----
function offline(ws,q){const w=new WorldFile(q.dir,q.dim||'overworld',reg);const R=Math.max(2,Math.min(20,q.view|0||8))
  let p=w.spawn();if(q.at)p=q.at;let alive=true;const have=new Set()
  if(!cfg.worlds.includes(q.dir)&&!listWorlds().some(x=>x.dir==q.dir)){cfg.worlds.push(q.dir);saveCfg()}
  S(ws,{t:'spawn',p:[p[0],p[1],p[2]],local:true,dim:q.dim||'overworld'})
  let warned=0
  const tick=setInterval(()=>{if(!alive||ws.bufferedAmount>4e6)return
    const cx=Math.floor(p[0]/16),cz=Math.floor(p[2]/16)
    for(const k of have){const[x,z]=k.split(',').map(Number);if(Math.max(Math.abs(x-cx),Math.abs(z-cz))>R+3){have.delete(k);S(ws,{t:'unload',k})}}
    const l=[];for(let x=-R-1;x<=R+1;x++)for(let z=-R-1;z<=R+1;z++)if(!have.has((cx+x)+','+(cz+z)))l.push([x*x+z*z,cx+x,cz+z])
    l.sort((a,b)=>a[0]-b[0]);const t0=Date.now()
    for(const[,x,z]of l){if(Date.now()-t0>30)break;have.add(x+','+z);const c=w.chunk(x,z);sendCol(ws,x,z,c?c.secs:[])
      if(c?.be.length){const L=[];for(const[bx,by,bz,d]of c.be){const s=c.secs.find(s=>s[0]==by>>4);const st=s?s[1][((by&15)<<8)|((bz&15)<<4)|(bx&15)]:0;const g=signOf(bx,by,bz,d,st);if(g)L.push(g)}S(ws,{t:'signs',k:x+','+z,l:L})}}
    if(w.unknown.size>warned){warned=w.unknown.size;S(ws,{t:'chat',m:'§7Незнакомых блоков (новее 1.21.8 или модовые): '+warned+', заменил похожими',bar:true})}
    if(w.lastError){S(ws,{t:'chat',m:'§c'+w.lastError});w.lastError=null}
  },40)
  return{cam:o=>{if(Array.isArray(o.p)&&o.p.every(Number.isFinite))p=o.p},stop(){alive=false;clearInterval(tick);w.close();ws.sess=null}}}

// ---- http/ws ----
const MIME={html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',json:'application/json'}
const okHost=h=>/^(127\.0\.0\.1|localhost)(:\d+)?$/.test(h||'')
const srv=http.createServer((q,r)=>{if(!okHost(q.headers.host)){r.writeHead(403);return r.end()}
  const f=q.url.split('?')[0].slice(1)||'index.html',a=ASSETS.get(f);if(!a){r.writeHead(404);return r.end()}
  r.writeHead(200,{'content-type':MIME[f.split('.').pop()],'cache-control':'no-store'});r.end(a)})
// чужие сайты в браузере не должны рулить клиентом: сверяем Origin
const wss=new WebSocketServer({server:srv,verifyClient:i=>okHost(i.req.headers.host)&&i.origin=='http://'+i.req.headers.host})
let quitT
wss.on('connection',ws=>{clearTimeout(quitT);S(ws,{t:'cfg',cfg,worlds:listWorlds()})
  ws.on('message',d=>{let o;try{o=JSON.parse(d)}catch{return}
    try{if(o.t=='join'||o.t=='open'){ws.sess?.stop();ws.sess=(o.t=='join'?online:offline)(ws,o)}
      else if(o.t=='leave')ws.sess?.stop()
      else if(o.t=='save'){for(const k of['nick','view','servers','worlds'])if(o.cfg?.[k]!==undefined)cfg[k]=o.cfg[k];saveCfg()}
      else if(o.t=='fly')ws.sess?.fly?.()
      else if(['look','keys','chat','use','click','winclose','cam'].includes(o.t))ws.sess?.[o.t]?.(o)
    }catch(e){console.log(e);S(ws,{t:'end',why:e.message})}})
  ws.on('close',()=>{ws.sess?.stop();if(PACKED&&!NOOPEN)quitT=setTimeout(()=>{if(!wss.clients.size)process.exit(0)},8000)})})
process.on('uncaughtException',e=>{console.log('упс:',e.message);if(e.code=='EADDRINUSE'){openUI();setTimeout(()=>process.exit(1),1500)}})
process.on('unhandledRejection',e=>console.log('упс:',e?.message))
function openUI(){const u=`http://127.0.0.1:${PORT}/`;console.log('LazyCraft: '+u+(PACKED?'\nЗакрой вкладку, и он сам вырубится.':'\nCtrl+C, чтобы вырубить.'));if(NOOPEN)return
  const run=(c,a)=>{const p=spawn(c,a,{detached:true,stdio:'ignore'});p.on('error',()=>{});p.unref()}
  // отдельное окно без вкладок: там Ctrl+W достаётся игре, а не браузеру
  if(process.platform=='win32'&&!argv.includes('--tab')){const E=process.env,roots=[E.ProgramFiles,E['ProgramFiles(x86)'],E.LOCALAPPDATA].filter(Boolean)
    for(const b of['Google/Chrome/Application/chrome.exe','Microsoft/Edge/Application/msedge.exe','BraveSoftware/Brave-Browser/Application/brave.exe'])for(const r of roots){const f=path.join(r,b);if(fs.existsSync(f))return run(f,['--app='+u])}}
  if(process.platform=='win32')run('cmd',['/c','start','""',u]);else run('xdg-open',[u])}
srv.listen(PORT,'127.0.0.1',openUI)
