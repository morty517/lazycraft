import * as T from 'three'
// модельки из коробок, смотрят в -Z. shade(boxes) -> геометрия с запечённым цветом
export function shade(B){const p=[],c=[],ix=[];const F=[[[0,0,0],[1,0,0],[1,0,1],[0,0,1],.55],[[0,1,1],[1,1,1],[1,1,0],[0,1,0],1],[[1,0,0],[0,0,0],[0,1,0],[1,1,0],.84],[[0,0,1],[1,0,1],[1,1,1],[0,1,1],.84],[[0,0,0],[0,0,1],[0,1,1],[0,1,0],.7],[[1,0,1],[1,0,0],[1,1,0],[1,1,1],.7]]
  for(const b of B)for(const f of F){const n=p.length/3;for(let i=0;i<4;i++){p.push(f[i][0]?b[3]:b[0],f[i][1]?b[4]:b[1],f[i][2]?b[5]:b[2]);c.push(...b[6].map(v=>v*f[4]/255),1)}ix.push(n,n+1,n+2,n,n+2,n+3)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(c,4));g.setIndex(ix);return g}
const H=s=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16))
// имя: [тип, цвет тела, цвет головы/акцент]
const M={creeper:['creep','#5fb055','#2f6a2c'],zombie:['hum','#3a8f93','#5c8a45'],husk:['hum','#8a7a55','#a8966c'],drowned:['hum','#4a8a86','#6fb0a4'],skeleton:['thin','#c4c4c4','#dcdcdc'],stray:['thin','#8fa3a8','#cfdadc'],bogged:['thin','#7d8a62','#b8bf98'],wither_skeleton:['thin','#333333','#4a4a4a'],
 zombie_villager:['hum','#6e4a34','#5c8a45'],villager:['hum','#7a5236','#c99a78'],wandering_trader:['hum','#3b5fa8','#c99a78'],witch:['hum','#4a2c60','#c9a488'],pillager:['hum','#4b4038','#959c98'],vindicator:['hum','#3a3f42','#959c98'],evoker:['hum','#2e2b30','#959c98'],illusioner:['hum','#2f4d8a','#959c98'],piglin:['hum','#7a5230','#e8a488'],piglin_brute:['hum','#3c3226','#e8a488'],zombified_piglin:['hum','#7a5a3c','#b6826e'],
 enderman:['thin','#1d1a22','#2a2432'],iron_golem:['hum','#d3cbc2','#c4b6a8'],snow_golem:['hum','#f3f7f7','#e08a2a'],warden:['hum','#12343c','#1f5660'],armor_stand:['thin','#a47c4c','#b98f5b'],player:['hum','#5b1f80','#d9a883'],
 cow:['quad','#4a3526','#5e4634'],mooshroom:['quad','#a01f22','#c23a3c'],pig:['quad','#e89a96','#f0aca8'],sheep:['quad','#e9e6e1','#c9a894'],goat:['quad','#d9d2c4','#c4bba8'],horse:['quad','#8a5a34','#6e4526'],donkey:['quad','#7a6a5c','#6a5a4c'],mule:['quad','#5c3a26','#4c2e1e'],skeleton_horse:['quad','#cfcfcf','#dddddd'],zombie_horse:['quad','#4f7a48','#5c8a54'],llama:['quad','#d8c49c','#c8b288'],trader_llama:['quad','#d8c49c','#3b5fa8'],camel:['quad','#d9a657','#c8944a'],wolf:['quad','#d5d0cc','#c0b8b0'],cat:['quad','#e08a3c','#f0b070'],ocelot:['quad','#e8c860','#d8b850'],fox:['quad','#e07a28','#f2e8dc'],panda:['quad','#ececec','#222222'],polar_bear:['quad','#f2f2ee','#e4e4de'],hoglin:['quad','#b0654e','#d9a070'],zoglin:['quad','#c07868','#d8a898'],ravager:['quad','#5c5650','#7a726a'],sniffer:['quad','#a03a2a','#4a8a5c'],armadillo:['quad','#a8605a','#d09a90'],turtle:['quad','#3f8a48','#a8a850'],frog:['quad','#c87840','#d88850'],axolotl:['quad','#f0a8c8','#f8c0d8'],rabbit:['quad','#a08060','#b09070'],
 spider:['spid','#38302c','#8a1c1c'],cave_spider:['spid','#1c4a50','#8a1c1c'],silverfish:['box','#8a8f92'],endermite:['box','#4a3060'],slime:['box','#6fbf5c'],magma_cube:['box','#5c1e0a'],ghast:['box','#f2f2f2'],happy_ghast:['box','#f2f2f2'],blaze:['thin','#f0b428','#f8d048'],breeze:['thin','#8a9ad8','#b0bcf0'],shulker:['box','#97699a'],guardian:['box','#5c9488'],elder_guardian:['box','#b8b4a0'],
 chicken:['quad','#f2f2f2','#e8c030'],parrot:['box','#d82020'],bat:['box','#4c3a2c'],bee:['box','#ecc040'],allay:['box','#50c8f0'],vex:['box','#8aa4c0'],phantom:['box','#4a5a9a'],cod:['box','#b89a70'],salmon:['box','#b04038'],tropical_fish:['box','#f08020'],pufferfish:['box','#e8c030'],squid:['box','#3a5470'],glow_squid:['box','#30a098'],dolphin:['box','#8a9cb0'],tadpole:['box','#5a4430'],
 item:['box','#ffd23c'],experience_orb:['box','#9cf03c'],arrow:['box','#d8d0c4'],tnt:['box','#d8402c'],minecart:['cart','#6c6c74'],lightning_bolt:['box','#ffffff'],end_crystal:['box','#e060e0'],item_frame:['frame','#a87848'],glow_item_frame:['frame','#d8a850'],painting:['frame','#8a5a34'],ender_dragon:['box','#1d1a22'],wither:['box','#2a2a2a'],leash_knot:['box','#6a4a30']}
const cache=new Map(),SKIP=new Set(['item_display','interaction','marker','area_effect_cloud'])
export function model(m){const key=m.n+m.w+'|'+m.h+(m.n=='player'?m.l:'');if(cache.has(key))return cache.get(key)
  let[k,a,b]=M[m.n]||(m.n.includes('boat')||m.n.includes('raft')?['cart','#9a7444']:m.n.includes('minecart')?['cart','#6c6c74']:['box','#b080d0']);a=H(a);b=b?H(b):a
  if(m.n=='player'){let h=0;for(const c of m.l)h=(h*31+c.charCodeAt(0))>>>0;const c=new T.Color().setHSL(h%360/360,.55,.5);a=[c.r*255,c.g*255,c.b*255]}
  const w=m.w,h=m.h,d=a.map(v=>v*.72),e=[24,20,28];let B
  if(SKIP.has(m.n))B=[]
  else if(k=='hum'||k=='thin'){const r=k=='thin'?.09:.13,u=h/2,s=k=='thin'?.17:.25,hd=.25*Math.min(1.6,h/1.8)
    B=[[-r*2+.01,0,-r*.9,-.01,u*.75,r*.9,d],[.01,0,-r*.9,r*2-.01,u*.75,r*.9,d],[-s,u*.75,-r,s,h-hd*2,r,a],[-s-r*1.6,u*.8,-r*.8,-s,h-hd*2,r*.8,b],[s,u*.8,-r*.8,s+r*1.6,h-hd*2,r*.8,b],[-hd,h-hd*2,-hd,hd,h,hd,b],[-hd*.65,h-hd*1.1,-hd-.01,-hd*.25,h-hd*.8,-hd,e],[hd*.25,h-hd*1.1,-hd-.01,hd*.65,h-hd*.8,-hd,e]]}
  else if(k=='quad'){const L=w*.75,l=h*.38,q=w*.13,x=w*.3,hh=h*.36,z=-L
    B=[[-w*.4,l,-L*.8,w*.4,h*.85,L*.8,a],[-hh/2,h-hh,z-hh*.55,hh/2,h,z+hh*.35,b],[-hh*.36,h-hh*.5,z-hh*.55-.01,-hh*.14,h-hh*.28,z,e],[hh*.14,h-hh*.5,z-hh*.55-.01,hh*.36,h-hh*.28,z,e]];for(const i of[-x,x])for(const j of[-L*.6,L*.6])B.push([i-q,0,j-q,i+q,l,j+q,d])}
  else if(k=='creep')B=[[-.25,0,-.36,.25,.36,-.12,d],[-.25,0,.12,.25,.36,.36,d],[-.24,.36,-.12,.24,1.15,.12,a],[-.25,1.15,-.25,.25,1.65,.25,a],[-.17,1.38,-.26,-.05,1.5,-.25,b],[.05,1.38,-.26,.17,1.5,-.25,b],[-.08,1.2,-.26,.08,1.38,-.25,b]]
  else if(k=='spid'){B=[[-w*.28,h*.35,0,w*.28,h,w*.55,a],[-w*.2,h*.35,-w*.45,w*.2,h*.9,0,a],[-w*.12,h*.62,-w*.46,-w*.03,h*.78,-w*.45,b],[w*.03,h*.62,-w*.46,w*.12,h*.78,-w*.45,b]];for(let i=0;i<4;i++)B.push([-w*.62,h*.25,-w*.22+i*w*.13,w*.62,h*.36,-w*.18+i*w*.13,d])}
  else if(k=='cart')B=[[-w/2,0,-w/2,w/2,.12,w/2,d],[-w/2,.12,-w/2,w/2,h,-w/2+.1,a],[-w/2,.12,w/2-.1,w/2,h,w/2,a],[-w/2,.12,-w/2,-w/2+.1,h,w/2,a],[w/2-.1,.12,-w/2,w/2,h,w/2,a]]
  else if(k=='frame')B=[[-.375,-.375,-.03,.375,.375,.03,a]]
  else B=[[-w/2,0,-w/2,w/2,h,w/2,a],[-w*.3,h*.55,-w/2-.01,-w*.12,h*.72,-w/2,e],[w*.12,h*.55,-w/2-.01,w*.3,h*.72,-w/2,e]]
  if(['item','experience_orb','arrow','tnt','lightning_bolt'].includes(m.n))B=B.slice(0,1)
  // голова отдельно от тела: [с какой коробки, сколько коробок, точка поворота]
  const hd=.25*Math.min(1.6,h/1.8),H0={hum:[5,3,[0,h-hd*2,0]],thin:[5,3,[0,h-hd*2,0]],quad:[1,3,[0,h-h*.18,-w*.75]],creep:[3,4,[0,1.15,0]],spid:[1,3,[0,h*.6,0]]}[k]
  let g
  if(H0&&B.length){const[i,n,p]=H0,hb=B.splice(i,n).map(b=>[b[0]-p[0],b[1]-p[1],b[2]-p[2],b[3]-p[0],b[4]-p[1],b[5]-p[2],b[6]]);g={body:shade(B),head:shade(hb),pivot:p}}
  else g={body:shade(B)}
  cache.set(key,g);return g}
