// Собирает data/blocks.json: геометрия + средние цвета для каждого state id (1.21.8)
const fs=require('fs'),path=require('path'),{PNG}=require('pngjs')
const A=process.argv[2]+'/assets/minecraft/'
const reg=require('prismarine-registry')('1.21.8'),Block=require('prismarine-block')(reg)
const texC={},modC={}
const strip=s=>s.replace(/^minecraft:/,'')
function tex(name){name=strip(name);if(texC[name])return texC[name]
  let r=null
  try{const p=PNG.sync.read(fs.readFileSync(A+'textures/'+name+'.png'));const w=p.width,h=Math.min(p.height,p.width)
    let R=0,G=0,B=0,S=0,n=0,x0=99,x1=-1,y0=99,y1=-1
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(y*w+x)*4,a=p.data[i+3]/255;S+=a;n++
      R+=p.data[i]*a;G+=p.data[i+1]*a;B+=p.data[i+2]*a
      if(a>.1){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}}
    const k=16/w
    r={c:S?[R/S,G/S,B/S]:[128,128,128],a:S/n,bb:[x0*k,y0*k,(x1+1)*k,(y1+1)*k]}
  }catch{r={c:[200,80,200],a:1,bb:[0,0,16,16],miss:1};console.log('no tex',name)}
  return texC[name]=r}
function model(n){n=strip(n);if(modC[n])return modC[n]
  let m;try{m=JSON.parse(fs.readFileSync(A+'models/'+n+'.json'))}catch{return modC[n]={textures:{},elements:null}}
  const p=m.parent&&!m.parent.includes('builtin')?model(m.parent):{textures:{},elements:null}
  return modC[n]={textures:{...p.textures,...m.textures},elements:m.elements||p.elements}}
const res=(m,t)=>{let i=0;while(t&&t[0]=='#'&&i++<10)t=m.textures[t.slice(1)];return t}
const DIRS=['down','up','north','south','west','east'],NV=[[0,-1,0],[0,1,0],[0,0,-1],[0,0,1],[-1,0,0],[1,0,0]]
// вершины против часовой, если смотреть снаружи
const FACE={down:b=>[[b[0],b[1],b[2]],[b[3],b[1],b[2]],[b[3],b[1],b[5]],[b[0],b[1],b[5]]],
 up:b=>[[b[0],b[4],b[5]],[b[3],b[4],b[5]],[b[3],b[4],b[2]],[b[0],b[4],b[2]]],
 north:b=>[[b[3],b[1],b[2]],[b[0],b[1],b[2]],[b[0],b[4],b[2]],[b[3],b[4],b[2]]],
 south:b=>[[b[0],b[1],b[5]],[b[3],b[1],b[5]],[b[3],b[4],b[5]],[b[0],b[4],b[5]]],
 west:b=>[[b[0],b[1],b[2]],[b[0],b[1],b[5]],[b[0],b[4],b[5]],[b[0],b[4],b[2]]],
 east:b=>[[b[3],b[1],b[5]],[b[3],b[1],b[2]],[b[3],b[4],b[2]],[b[3],b[4],b[5]]]}
function rot(p,ax,deg,o=[8,8,8],rs){const t=deg*Math.PI/180,c=Math.cos(t),s=Math.sin(t);let[x,y,z]=[p[0]-o[0],p[1]-o[1],p[2]-o[2]]
  let r=ax=='x'?[x,y*c-z*s,y*s+z*c]:ax=='y'?[x*c+z*s,y,-x*s+z*c]:[x*c-y*s,x*s+y*c,z]
  if(rs){const k=1/Math.cos(t);r=r.map((v,i)=>'xyz'[i]==ax?v:v*k)}
  return r.map((v,i)=>v+o[i])}
const TINT={grass:[124,189,80],leaf:[92,160,52],birch:[128,167,85],spruce:[97,153,97],lily:[32,128,48],stem:[150,190,40]}
function tint(n,pr){if(n=='redstone_wire'){const p=+pr.power;return[80+p*11,p>12?30:8,0]}
  if(n.startsWith('birch'))return TINT.birch;if(n.startsWith('spruce'))return TINT.spruce
  if(n=='lily_pad')return TINT.lily;if(n.includes('stem'))return TINT.stem
  if(n.includes('leaves')||n=='vine')return TINT.leaf;return TINT.grass}
const quads=[],qIdx=new Map(),states=[],sIdx=new Map(),sets=[]
const clamp=v=>Math.max(0,Math.min(255,Math.round(v)))
function push(out,pts,c,cull){ // pts в 1/16
  const u=pts[1].map((v,i)=>v-pts[0][i]),w=pts[3].map((v,i)=>v-pts[0][i])
  let n=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]];const l=Math.hypot(...n);if(l<1e-6)return
  n=n.map(v=>v/l);const sh=n[1]>.5?1:n[1]<-.5?.55:.62+.22*Math.abs(n[2])+.08*Math.abs(n[0])
  out.push([cull,...c.map(v=>clamp(v*sh)),...pts.flat().map(v=>Math.round(v*16))])}
function box(out,b,c,cull=true){for(const d of DIRS){const i=DIRS.indexOf(d),col=typeof c=='function'?c(d):c
  const on={down:b[1]==0,up:b[4]==16,north:b[2]==0,south:b[5]==16,west:b[0]==0,east:b[3]==16}[d]
  push(out,FACE[d](b),col,cull&&on?i:-1)}}
function bakeModel(out,v,name,pr){const m=model(v.model);if(!m.elements)return false
  for(const e of m.elements){const b=[...e.from,...e.to],ext=[0,1,2].map(i=>b[i+3]-b[i]),flat=ext.findIndex(x=>Math.abs(x)<.01)
    let seen=false
    for(const d of DIRS){const f=e.faces[d];if(!f)continue
      let bb=b;const tn=res(m,f.texture)||'x';if(tn.includes('_overlay'))continue;const t=tex(tn);if(t.a<.004)continue
      if(flat>=0){ if(seen)continue // плоскость рисуем один раз (двусторонняя)
        if(flat!=1&&!f.uv){bb=[...b];const h=flat==0?2:0;const W=b[h+3]-b[h],H=b[4]-b[1];const s=Math.min(t.bb[0],16-t.bb[2])/16
          bb[h]=b[h]+W*s;bb[h+3]=b[h+3]-W*s;bb[4]=b[4]-H*t.bb[1]/16;bb[1]=b[1]+H*(16-t.bb[3])/16}
        else if(flat!=1&&f.uv&&f.uv[0]==0&&f.uv[2]==16){bb=[...b];const h=flat==0?2:0;const W=b[h+3]-b[h],H=b[4]-b[1],s=Math.min(t.bb[0],16-t.bb[2])/16
          bb[h]=b[h]+W*s;bb[h+3]=b[h+3]-W*s;bb[4]=b[4]-H*t.bb[1]/16;bb[1]=b[1]+H*(16-t.bb[3])/16}
        if(flat!=1&&e.rotation){const h=flat==0?2:0,m=(bb[h]+bb[h+3])/2,k=.45;bb=[...bb];bb[h]=m+(bb[h]-m)*k;bb[h+3]=m+(bb[h+3]-m)*k} // трава и цветы тонкие
        seen=true}
      let pts=FACE[d](bb)
      if(e.rotation){const r=e.rotation;pts=pts.map(p=>rot(p,r.axis,r.angle,r.origin,r.rescale))}
      if(v.x)pts=pts.map(p=>rot(p,'x',-v.x));if(v.y)pts=pts.map(p=>rot(p,'y',-v.y))
      let cull=-1;if(f.cullface){let n=NV[DIRS.indexOf(f.cullface=='bottom'?'down':f.cullface=='top'?'up':f.cullface)]
        if(v.x)n=rot(n,'x',-v.x,[0,0,0]);if(v.y)n=rot(n,'y',-v.y,[0,0,0]);n=n.map(Math.round);cull=NV.findIndex(q=>q.every((x,i)=>x==n[i]))}
      let c=t.c;if(f.tintindex!==undefined){const k=tint(name,pr);c=c.map((x,i)=>x*k[i]/255*1.25)}
      push(out,pts,c,flat>=0?-2:cull)
    }}
  return true}
const match=(w,pr)=>w.OR?w.OR.some(x=>match(x,pr)):w.AND?w.AND.every(x=>match(x,pr)):Object.entries(w).every(([k,v])=>String(v).split('|').includes(String(pr[k])))
const T=n=>tex('block/'+n).c
const YR={south:0,west:90,north:180,east:270}
const turn=(qs,deg)=>{const o=[];for(const q of qs){const P=[0,1,2,3].map(i=>q.slice(4+i*3,7+i*3).map(v=>v/16)).map(p=>rot(p,'y',-deg));o.push([-1,...q.slice(1,4),...P.flat().map(v=>Math.round(v*16))])}return o}
function special(n,pr){const o=[];const col=n.match(/^(white|orange|magenta|light_blue|yellow|lime|pink|gray|light_gray|cyan|purple|blue|brown|green|red|black)_/)?.[1]
  const wood=n.match(/^(dark_oak|pale_oak|oak|spruce|birch|jungle|acacia|mangrove|cherry|bamboo|crimson|warped)_/)?.[1]
  const wall=x=>turn(x,YR[pr.facing]??0)
  if(n=='water')return[]; if(n=='lava')return[]
  if(n.endsWith('chest')){const c=n=='ender_chest'?[44,62,64]:[164,114,39],l=[70,66,60];let a=1,b=15;if(pr.type=='left')a=0;if(pr.type=='right')b=16
    box(o,[a,0,1,b,14,15],c,false);if(!pr.type||pr.type=='single')box(o,[7,7,15,9,11,16],l,false);return wall(o)}
  if(n.endsWith('_bed')){box(o,[0,3,0,16,9,16],T(col+'_wool'),false);if(pr.part=='head')box(o,[1,9,8,15,10.5,15],[235,235,235],false)
    const z=pr.part=='head'?13:0;box(o,[0,0,z,3,3,z+3],T('oak_planks'),false);box(o,[13,0,z,16,3,z+3],T('oak_planks'),false);return wall(o)}
  if(n.endsWith('shulker_box')){box(o,[0,0,0,16,16,16],T(n));return o}
  if(n.endsWith('hanging_sign')){const c=T(wood+'_planks');box(o,[1,0,7,15,10,9],c,false);box(o,[2,10,7.5,3,16,8.5],[90,90,95],false);box(o,[13,10,7.5,14,16,8.5],[90,90,95],false)
    if(n.includes('wall'))box(o,[0,14,6,16,16,10],c,false);return pr.facing?wall(o):turn(o,pr.rotation*22.5)}
  if(n.endsWith('wall_sign')){box(o,[0,4.5,0,16,12.5,1.5],T(wood+'_planks'),false);return wall(o)}
  if(n.endsWith('_sign')){const c=T(wood+'_planks');box(o,[0,8,7,16,16,9],c,false);box(o,[7.3,0,7.3,8.7,8,8.7],T(wood=='bamboo'?'bamboo_planks':wood+'_planks'),false);return turn(o,pr.rotation*22.5)}
  if(n.endsWith('wall_banner')){box(o,[1,-12,1,15,14,2],T(col+'_wool'),false);return wall(o)}
  if(n.endsWith('_banner')){box(o,[1,2,8.7,15,28,9.7],T(col+'_wool'),false);box(o,[7.3,0,7.3,8.7,28,8.7],T('oak_planks'),false);return turn(o,pr.rotation*22.5)}
  if(/_(head|skull)$/.test(n)&&n!='piston_head'){const c={skeleton:[190,190,190],wither_skeleton:[45,45,45],zombie:[80,130,60],creeper:[95,175,85],piglin:[230,160,110],dragon:[30,28,32],player:[190,140,105]}[n.replace(/_wall/,'').replace(/_(head|skull)$/,'')]||[180,180,180]
    if(n.includes('wall')){box(o,[4,4,0,12,12,8],c,false);return wall(o)}box(o,[4,0,4,12,8,12],c,false);return turn(o,pr.rotation*22.5)}
  if(n=='decorated_pot'){box(o,[1,0,1,15,16,15],T('terracotta'),false);box(o,[4,16,4,12,20,12],T('terracotta'),false);return o}
  if(n=='conduit'){box(o,[5,5,5,11,11,11],[150,130,110],false);return o}
  if(n=='end_portal'){box(o,[0,6,0,16,12,16],[12,40,48],false);return o}
  if(n=='end_gateway'){box(o,[0,0,0,16,16,16],[12,40,48]);return o}
  return null}
const nothing=new Set(['air','cave_air','void_air','barrier','light','structure_void','moving_piston'])
const none=new Set()
const N=reg.blocksArray.reduce((m,b)=>Math.max(m,b.maxStateId),0)+1
const occ=[],flags=[],names=[],nameOf=[]
for(const b of reg.blocksArray){names[b.id]=b.name
  let bs=null;try{bs=JSON.parse(fs.readFileSync(A+'blockstates/'+b.name+'.json'))}catch{}
  for(let id=b.minStateId;id<=b.maxStateId;id++){const pr=Block.fromStateId(id,0).getProperties();let out=[]
    nameOf[id]=b.id
    if(!nothing.has(b.name)){const sp=special(b.name,pr)
      if(sp)out=sp
      else if(bs){let any=false
        if(bs.variants){for(const[k,v]of Object.entries(bs.variants)){if(k&&!k.split(',').every(s=>{const[a,c]=s.split('=');return String(pr[a])==c}))continue
            any=bakeModel(out,Array.isArray(v)?v[0]:v,b.name,pr);break}}
        else for(const p of bs.multipart)if(!p.when||match(p.when,pr))any=bakeModel(out,Array.isArray(p.apply)?p.apply[0]:p.apply,b.name,pr)||any
        if(!any&&!bs.multipart)none.add(b.name)}}
    let fl=0;const glass=/glass|^ice$|slime_block|honey_block/.test(b.name)
    if(glass)fl|=1
    if(b.name=='water'||pr.waterlogged||/^(seagrass|tall_seagrass|kelp|kelp_plant|bubble_column)$/.test(b.name))fl|=2
    if(b.name=='lava')fl|=4
    if(b.name=='water'||b.name=='lava')fl|=(Math.min(+pr.level||0,8)<<4)
    let o=0;if(!glass)for(const q of out)if(q[0]>=0){const P=q.slice(4);const mn=[0,1,2].map(i=>Math.min(P[i],P[i+3],P[i+6],P[i+9])),mx=[0,1,2].map(i=>Math.max(P[i],P[i+3],P[i+6],P[i+9]))
      if([0,1,2].filter(i=>mn[i]==0&&mx[i]==256).length==2)o|=1<<q[0]}
    if(b.name.includes('leaves')||b.name=='spawner'||b.name.includes('grate'))o=o
    const list=out.map(q=>{const k=q.join();let i=qIdx.get(k);if(i===undefined){i=quads.length;quads.push(q);qIdx.set(k,i)}return i})
    const k=o+'|'+fl+'|'+list.join();let s=sIdx.get(k);if(s===undefined){s=sets.length;sets.push([o,fl,...list]);sIdx.set(k,s)}
    states[id]=s}}
const bad=quads.findIndex(q=>q.some(v=>!Number.isFinite(v)));if(bad>=0)throw new Error('кривая геометрия: '+names[nameOf[states.findIndex(s=>sets[s]?.indexOf(bad,2)>=2)]])
console.log('states',N,'sets',sets.length,'quads',quads.length,'no model:',[...none].join(' '))
fs.mkdirSync('data',{recursive:true});fs.writeFileSync('data/blocks.json',JSON.stringify({quads,sets,states}))
console.log((fs.statSync('data/blocks.json').size/1e6).toFixed(2)+'MB')
