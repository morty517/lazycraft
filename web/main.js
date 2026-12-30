import * as T from 'three'
import {model,shade} from './mobs.js'
const $=i=>document.getElementById(i),BG=0x1a171d
T.ColorManagement.enabled=false
const R=new T.WebGLRenderer({canvas:$('c'),antialias:false,powerPreference:'high-performance'});R.outputColorSpace=T.LinearSRGBColorSpace;R.setPixelRatio(1)
const scene=new T.Scene();scene.background=new T.Color(BG);scene.fog=new T.Fog(BG,60,96)
const cam=new T.PerspectiveCamera(75,1,.05,1000);cam.rotation.order='YXZ'
const fit=()=>{R.setSize(innerWidth,innerHeight,false);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()};addEventListener('resize',fit);fit()
const mO=new T.MeshBasicMaterial({vertexColors:true}),mT=new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide})
const W=new Worker('worker.js');let data
const dataP=fetch('blocks.json').then(r=>r.json()).then(d=>{data=d;W.postMessage({t:'data',d})})
// один общий индекс на все квады
let idx=new T.BufferAttribute(new Uint32Array(0),1)
function index(n){if(idx.count<n){const q=Math.ceil(n/6*1.5),a=new Uint32Array(q*6);for(let i=0,v=0,k=0;i<q;i++,v+=4){a[k++]=v;a[k++]=v+1;a[k++]=v+2;a[k++]=v;a[k++]=v+2;a[k++]=v+3}idx=new T.BufferAttribute(a,1)}return idx}
const cols=new Map(),signs=new Map(),ents=new Map()
function geo(p,c,m){const g=new T.BufferGeometry(),n=p.length/4;g.setAttribute('position',new T.InterleavedBufferAttribute(new T.InterleavedBuffer(p,4),3,0));g.setAttribute('color',new T.BufferAttribute(c,4,true))
  g.setIndex(index(n*1.5));g.setDrawRange(0,n*1.5);const h=(m.y1-m.y0+4)*64/2,cy=(m.y0+m.y1+1)*32;g.boundingSphere=new T.Sphere(new T.Vector3(512,cy,512),Math.hypot(760,h));return g}
const drop=o=>{scene.remove(o);o.geometry.dispose()}
function killCol(k){const c=cols.get(k);if(c){c.forEach(drop);cols.delete(k)}}
W.onmessage=({data:m})=>{if(m.gen!==undefined&&m.gen!=gen)return;killCol(m.k);if(!inGame)return;const l=[]
  for(const[p,c,mat,ro]of[[m.op,m.oc,mO,0],[m.tp,m.tc,mT,1]])if(p.length){const o=new T.Mesh(geo(p,c,m),mat);o.position.set(m.cx*16,0,m.cz*16);o.scale.setScalar(1/64);o.renderOrder=ro;o.updateMatrix();o.matrixAutoUpdate=false;scene.add(o);l.push(o)}
  cols.set(m.k,l)}
let gen,inGame=false
// ---- текст ----
const COL={0:'#000',1:'#00a',2:'#0a0',3:'#0aa',4:'#a00',5:'#a0a',6:'#fa0',7:'#aaa',8:'#777',9:'#77f',a:'#5f5',b:'#5ff',c:'#f66',d:'#f7f',e:'#ff5',f:'#fff'}
function parse(s){const out=[];let c='',b=false,buf='';const fl=()=>{if(buf)out.push([buf,c,b]);buf=''}
  for(let i=0;i<s.length;i++){if(s[i]=='§'&&i+1<s.length){fl();const k=s[++i].toLowerCase();if(k=='#'){c='#'+s.slice(i+1,i+7);i+=6}else if(COL[k]){c=COL[k];b=false}else if(k=='l')b=true;else if(k=='r'){c='';b=false}}else buf+=s[i]}fl();return out}
const rich=(el,s)=>{for(const[t,c,b]of parse(s)){const e=document.createElement('span');e.textContent=t;if(/^#[0-9a-f]{3,6}$/i.test(c))e.style.color=c;if(b)e.style.fontWeight=700;el.append(e)}return el}
const plain=s=>parse(s).map(x=>x[0]).join('')
function textTex(lines,{px=16,bg=null,w=0,fg='#fff'}={}){const c=document.createElement('canvas'),x=c.getContext('2d'),F=px+'px ui-monospace,Consolas,monospace';x.font=F
  const L=lines.map(parse),lw=L.map(l=>l.reduce((a,s)=>a+x.measureText(s[0]).width,0));c.width=w||Math.max(8,Math.ceil(Math.max(...lw))+10);c.height=Math.ceil(lines.length*px*1.25)+4
  if(bg){x.fillStyle=bg;x.fillRect(0,0,c.width,c.height)}x.font=F;x.textBaseline='middle'
  L.forEach((l,i)=>{const k=Math.min(1,(c.width-4)/Math.max(1,lw[i]));x.save();x.translate(c.width/2-lw[i]*k/2,(i+.5)*px*1.25+2);x.scale(k,1);let o=0;for(const[s,col]of l){x.fillStyle=col||fg;x.fillText(s,o,0);o+=x.measureText(s).width}x.restore()})
  const t=new T.CanvasTexture(c);t.colorSpace=T.NoColorSpace;t.magFilter=T.NearestFilter;t.minFilter=T.LinearFilter;t.generateMipmaps=false;return[t,c.width,c.height]}
function label(s){const[t,w,h]=textTex(s.split('\n'),{px:20,bg:'#0f0d12b0'}),m=new T.Sprite(new T.SpriteMaterial({map:t,transparent:true,depthWrite:false}));m.scale.set(w/80,h/80,1);return m}
const freeTex=o=>o.traverse(c=>{if(c.material?.map){c.material.map.dispose();c.material.dispose()}})
// таблички: рисуем текст только у близких
const sg=new T.PlaneGeometry(.94,.46),sgH=new T.PlaneGeometry(.82,.56)
function signMesh(s){const g=new T.Group();const a=-s.deg*Math.PI/180;g.position.set(s.p[0]+.5,s.p[1]+(s.hang?.3125:s.wall?.53:.75),s.p[2]+.5);g.rotation.y=a
  const add=(l,z,r)=>{if(!l.some(t=>t.trim()))return;const[t]=textTex(l,{px:22,w:180,fg:'#1b1420',bg:'#efe6d2'});const m=new T.Mesh(s.hang?sgH:sg,new T.MeshBasicMaterial({map:t,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4}));m.position.z=z;m.rotation.y=r;g.add(m)}
  const d=.0725;if(s.wall)add(s.f,-.5+1.5/16+.01,0);else{add(s.f,d,0);add(s.b,-d,Math.PI)}return g}
function signLod(){for(const l of signs.values())for(const s of l){const d=Math.hypot(s.p[0]-cam.position.x,s.p[1]-cam.position.y,s.p[2]-cam.position.z);if(d<28&&!s.o)scene.add(s.o=signMesh(s));else if(d>34&&s.o){scene.remove(s.o);freeTex(s.o);s.o=null}}}
const dropSigns=k=>{for(const s of signs.get(k)||[])if(s.o){scene.remove(s.o);freeTex(s.o)}signs.delete(k)}
// ---- мобы ----
function entMeta(id,m){let e=ents.get(id);if(e)scene.remove(e.o),freeTex(e.o);const o=new T.Group();let body,head
  if(m.n=='text_display'){const s=m.l&&label(m.l);if(s){s.scale.multiplyScalar(m.x?.s?.x||1);o.add(s)}}
  else if(m.n=='block_display'){const st=data?.sets[data.states[m.x?.b]],q=st&&data.quads[st[2]];if(q){const v=m.x.s||{x:1,y:1,z:1},t=m.x.o||{x:0,y:0,z:0};body=new T.Mesh(shade([[0,0,0,1,1,1,[q[1],q[2],q[3]]]]),mO);body.scale.set(v.x||.001,v.y||.001,v.z||.001);body.position.set(t.x,t.y,t.z);o.add(body)}}
  else{const g=model(m);body=new T.Mesh(g.body,mO);o.add(body);if(g.head){head=new T.Mesh(g.head,mO);head.position.set(...g.pivot);head.rotation.order='YXZ';body.add(head)}if(m.l){const s=label(m.l);s.position.y=m.h+.35;o.add(s)}}
  if(e){o.position.copy(e.o.position)}else{e={to:null}}e.o=o;e.body=body;e.head=head;e.m=m;ents.set(id,e);scene.add(o)}
const dropEnt=id=>{const e=ents.get(id);scene.remove(e.o);freeTex(e.o);ents.delete(id)}
// ---- состояние ----
let ws,cfg,worlds=[],local=false,yaw=0,pitch=0,keys={},ghost=false,info={},me=[0,0,0],prev=[0,0,0],tMe=0,dim='',fps=0,curDim='overworld',canPos=false
const send=(t,o)=>ws?.readyState==1&&ws.send(JSON.stringify({t,...o}))
function conn(){ws=new WebSocket('ws://'+location.host);ws.binaryType='arraybuffer'
  ws.onmessage=e=>{if(typeof e.data!='string'){W.postMessage({t:'col',b:e.data},[e.data]);return}const m=JSON.parse(e.data);on[m.t]?.(m)}
  ws.onclose=()=>{exit('LazyCraft закрылся. Запусти его снова.');setTimeout(conn,2000)}}
const on={cfg(m){cfg=m.cfg;worlds=m.worlds;$('err').textContent='';menu()},
  spawn(m){inGame=true;canPos=!!m.p;local=!!m.local;ghost=local;if(m.p){cam.position.set(m.p[0],m.p[1]+1.6,m.p[2])}$('menu').hidden=true;$('err').textContent='';for(const i of['hud','cross','log'])$(i).hidden=false;$('c').requestPointerLock?.()},
  pos(m){prev=canPos?curMe():m.p;me=m.p;canPos=true;tMe=performance.now()},tp(){prev=me},
  unload(m){W.postMessage(m);killCol(m.k);dropSigns(m.k)},upd(m){W.postMessage(m)},
  signs(m){dropSigns(m.k);signs.set(m.k,m.l)},
  ent(m){entMeta(m.id,m.m)},
  ents(m){const s=new Set();for(let i=0;i<m.l.length;i+=7){const id=m.l[i],e=ents.get(id);s.add(id);if(!e)continue;const p=[m.l[i+1],m.l[i+2],m.l[i+3],m.l[i+4],m.l[i+5],m.l[i+6]];if(!e.to){e.o.position.set(p[0],p[1],p[2]);e.by=p[3];e.hy=p[5];e.hp=p[4]}else{e.vx=p[0]-e.to[0];e.vz=p[2]-e.to[2]}e.to=p}for(const id of ents.keys())if(!s.has(id))dropEnt(id)},
  info(m){info=m;if(!$('tab').hidden)tab()},
  chat(m){if(m.bar){$('bar').replaceChildren(rich(document.createElement('span'),m.m));clearTimeout(on.b);on.b=setTimeout(()=>$('bar').replaceChildren(),3500);return}
    const d=rich(document.createElement('div'),m.m);$('log').append(d);while($('log').children.length>200)$('log').firstChild.remove();setTimeout(()=>d.classList.add('old'),9000);$('log').scrollTop=1e9},
  win(m){const w=$('win');w.replaceChildren(Object.assign(document.createElement('b'),{textContent:m.title||'Сундук'}));for(const[i,n,c]of m.l){const b=document.createElement('button');b.textContent=(c>1?c+'x ':'')+plain(n);b.disabled=m.ro;b.onclick=()=>send('click',{i});w.append(b)}if(!m.l.length)w.append(Object.assign(document.createElement('div'),{textContent:'пусто'}));w.append(Object.assign(document.createElement('button'),{textContent:'Закрыть (Esc)',onclick:closeWin}));w.hidden=false;document.exitPointerLock()},
  winclose(){$('win').hidden=true},end(m){exit(plain(m.why||'Отключился'))}}
function closeWin(){$('win').hidden=true;send('winclose');$('c').requestPointerLock?.()}
function exit(why){inGame=false;for(const i of['hud','cross','log','pause','tab','win','say'])$(i).hidden=true;$('menu').hidden=false;$('err').textContent=why||'';document.exitPointerLock?.();$('bar').replaceChildren();clearAll();menu()}
function clearAll(){W.postMessage({t:'clear'});for(const k of[...cols.keys()])killCol(k);for(const k of[...signs.keys()])dropSigns(k);for(const k of[...ents.keys()])dropEnt(k);$('log').replaceChildren();info={};keys={}}
const curMe=()=>{const k=Math.min(1,(performance.now()-tMe)/50);return me.map((v,i)=>Math.abs(v-prev[i])>8?v:prev[i]+(v-prev[i])*k)}
// ---- меню ----
function menu(){if(!cfg)return;$('nick').value=cfg.nick;$('view').value=cfg.view;const s=$('servers');s.replaceChildren()
  cfg.servers.forEach((v,i)=>{const r=document.createElement('div');r.className='row srv';const b=document.createElement('button');b.className='g';b.textContent=v.name||v.host;const sm=document.createElement('small');sm.textContent=(v.name&&v.name!=v.host?v.host:'')+(v.cmd?' + автовход':'');b.append(sm);b.onclick=()=>join(v)
    const a=document.createElement('button');a.className='q';a.textContent='автовход';a.onclick=()=>{$('host').value=v.host;$('cmd').focus()}
    const x=document.createElement('button');x.className='q';x.textContent='×';x.ariaLabel='Удалить '+v.host;x.onclick=()=>{cfg.servers.splice(i,1);save();menu()};r.append(b,a,x);s.append(r)})
  const w=$('worlds');w.replaceChildren();for(const v of worlds){const r=document.createElement('div');r.className='row srv';const b=document.createElement('button');b.className='g q';b.textContent=v.name;b.onclick=()=>open(v.dir);r.append(b);w.append(r)}
  if(!worlds.length)w.textContent='В .minecraft/saves пусто, кинь путь руками.'}
function save(){cfg.nick=$('nick').value.trim()||cfg.nick;cfg.view=Math.max(2,Math.min(16,+$('view').value||6));send('save',{cfg})}
function fog(){const r=cfg.view*16;scene.fog.near=r*.7;scene.fog.far=r*1.02;cam.far=r*2+400;cam.updateProjectionMatrix()}
async function join(v){save();clearAll();fog();canPos=false;$('err').textContent='Захожу на '+v.host+'...';await dataP;send('join',{host:v.host,nick:cfg.nick,view:cfg.view,cmd:v.cmd})}
async function open(dir){save();clearAll();fog();curDim=$('dim').value;$('err').textContent='Открываю...';await dataP;send('open',{dir,view:cfg.view,dim:curDim})}
$('add').onsubmit=e=>{e.preventDefault();const h=$('host').value.trim(),c=$('cmd').value,o=cfg.servers.find(s=>s.host==h);if(o)o.cmd=c;else cfg.servers.push({name:h,host:h,cmd:c});$('host').value=$('cmd').value='';save();menu()}
$('openw').onsubmit=e=>{e.preventDefault();open($('dir').value.trim().replace(/^"|"$/g,''))}
$('back').onclick=()=>$('c').requestPointerLock();$('leave').onclick=()=>{send('leave');exit()}
// ---- управление ----
const lock=()=>document.pointerLockElement==$('c')
$('c').onclick=()=>{if(inGame&&!lock())$('c').requestPointerLock()}
document.addEventListener('pointerlockchange',()=>{const l=lock();$('pause').hidden=l||!inGame||!$('say').hidden||!$('win').hidden;if(!l){keys={};pushKeys()}})
let lookD=false;document.addEventListener('mousemove',e=>{if(!lock())return;yaw-=e.movementX*.0023;pitch=Math.max(-1.57,Math.min(1.57,pitch-e.movementY*.0023));lookD=true})
$('c').addEventListener('contextmenu',e=>e.preventDefault());$('c').addEventListener('mousedown',e=>{if(e.button==2&&lock()&&!ghost){flush();send('use')}})
const MAP={KeyW:'w',KeyS:'s',KeyA:'a',KeyD:'d',Space:'jump',ShiftLeft:'sneak',ControlLeft:'sprint'}
let wUp=0
const pushKeys=()=>{if(inGame&&!local)send('keys',{k:ghost?{}:keys})},flush=()=>{if(lookD&&inGame&&!local&&!ghost){lookD=false;send('look',{y:yaw,p:pitch})}}
function say(p){$('say').hidden=false;$('say').value=p;$('log').classList.add('open');$('say').focus();document.exitPointerLock()}
function unsay(){$('say').hidden=true;$('log').classList.remove('open');$('c').requestPointerLock()}
$('say').onkeydown=e=>{e.stopPropagation();if(e.key=='Enter'){if($('say').value.trim())send('chat',{m:$('say').value});unsay()}else if(e.key=='Escape')unsay()}
function tab(){const l=info.players||[];$('tab').replaceChildren(...[['Онлайн: '+l.length],...l].map(([n,p])=>Object.assign(document.createElement('div'),{textContent:p==null?n:n+'  '+p+' мс'})))}
addEventListener('keydown',e=>{if(!inGame)return;if(e.key=='Escape'&&!$('win').hidden)return closeWin();if(!lock())return
  if(e.code=='Tab'){e.preventDefault();$('tab').hidden=false;tab();return}
  if(MAP[e.code]){e.preventDefault();if(e.code=='KeyW'&&!e.repeat&&performance.now()-wUp<280)keys.dash=keys.sprint=true;if(!keys[MAP[e.code]]){keys[MAP[e.code]]=true;pushKeys()}return}if(e.repeat)return
  if(e.code=='KeyT'||e.code=='Enter'){e.preventDefault();if(!local)say('')}else if(e.code=='Slash'||e.key=='/'){e.preventDefault();if(!local)say('/')}
  else if(e.code=='KeyF')send('fly');else if(e.code=='KeyG'&&!local){ghost=!ghost;pushKeys();if(!ghost)lookD=true}})
addEventListener('keyup',e=>{if(e.code=='Tab')$('tab').hidden=true;if(MAP[e.code]&&keys[MAP[e.code]]){delete keys[MAP[e.code]];if(e.code=='KeyW'){wUp=performance.now();if(keys.dash){delete keys.dash;if(!e.ctrlKey)delete keys.sprint}}pushKeys()}})
// Ctrl+W браузер не отдаёт странице: в обычной вкладке хотя бы переспросит
addEventListener('beforeunload',e=>{if(inGame)e.preventDefault()})
addEventListener('keydown',e=>{if(inGame&&e.ctrlKey&&/^Key[WSADNTFGPOHJRUE]$/.test(e.code))e.preventDefault()},true)
setInterval(()=>{flush();if(!inGame)return;const p=cam.position;W.postMessage({t:'cam',c:[p.x>>4,p.z>>4]});if(local)send('cam',{p:p.toArray()})},50)
setInterval(()=>{if(!inGame)return;signLod();const p=cam.position,mb=n=>(n/1048576).toFixed(2)
  $('hud').textContent=`${p.x.toFixed(1)} ${(p.y-1.62).toFixed(1)} ${p.z.toFixed(1)}   ${fps} фпс`+(local?'\nмир с диска, только смотреть':`\n${info.gm||''} ${info.hp!=null?'хп '+Math.ceil(info.hp):''}${info.fly?'  полёт':''}\nтрафик ${mb(info.rx||0)} МБ`)+(ghost&&!local?'\nкамера-призрак (G: вернуться)':'')},250)
// как в ваниле: сервер шлёт только взгляд, а туловище клиент доворачивает сам
const wrap=a=>a-Math.round(a/(2*Math.PI))*2*Math.PI
function turn(e,dt){const[,,,yaw,pitch,hy]=e.to;if(!e.head){e.body.rotation.y=yaw;return}
  const r=1-Math.exp(-dt*14);e.hy+=wrap(hy-e.hy)*r;e.hp+=(pitch-e.hp)*r
  let want=e.by;if(e.m.n!='player')want=yaw
  else if(e.vx*e.vx+e.vz*e.vz>.01){want=Math.atan2(-e.vx,-e.vz);if(Math.abs(wrap(want-hy))>1.66)want+=Math.PI} // задом: ноги назад, лицо вперёд
  e.by+=wrap(want-e.by)*(1-Math.pow(.7,dt*20));const d=wrap(e.hy-e.by),M=.873;if(Math.abs(d)>M)e.by+=d-Math.sign(d)*M
  e.body.rotation.y=e.by;e.head.rotation.set(e.hp,wrap(e.hy-e.by),0)}
let last=performance.now(),fc=0,ft=last
function frame(now){requestAnimationFrame(frame);const dt=Math.min(.1,(now-last)/1000);last=now;fc++;if(now-ft>1000){fps=fc;fc=0;ft=now}
  if(!inGame)return;cam.rotation.set(pitch,yaw,0)
  if(ghost){const f=(keys.w?1:0)-(keys.s?1:0),r=(keys.d?1:0)-(keys.a?1:0),u=(keys.jump?1:0)-(keys.sneak?1:0),s=(keys.sprint?60:16)*dt;cam.position.x+=(-Math.sin(yaw)*f+Math.cos(yaw)*r)*s;cam.position.z+=(-Math.cos(yaw)*f-Math.sin(yaw)*r)*s;cam.position.y+=u*s}
  else{const p=curMe();cam.position.set(p[0],p[1]+1.62,p[2])}
  const k=1-Math.exp(-dt*14);for(const e of ents.values()){if(!e.to)continue;const q=e.o.position;if(Math.hypot(q.x-e.to[0],q.y-e.to[1],q.z-e.to[2])>6)q.set(e.to[0],e.to[1],e.to[2]);else{q.x+=(e.to[0]-q.x)*k;q.y+=(e.to[1]-q.y)*k;q.z+=(e.to[2]-q.z)*k}
    if(e.body&&e.m.n!='block_display')turn(e,dt)}
  R.render(scene,cam)}
requestAnimationFrame(frame);conn()
// для проверок из консоли
window.lazy={cam,stat:()=>({cols:cols.size,ents:ents.size,signs:[...signs.values()].flat().length,tris:R.info.render.triangles,calls:R.info.render.calls}),on:m=>on[m.t](m),look(y,p){yaw=y;pitch=p;lookD=true;flush()},key(k){keys=k;pushKeys()},ghost(v){ghost=v},ents}
