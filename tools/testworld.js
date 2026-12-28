const fs=require('fs'),zlib=require('zlib'),n=require('prismarine-nbt')
const dir=process.argv[2];fs.mkdirSync(dir+'/region',{recursive:true})
const B={};const put=(x,y,z,s)=>B[x+','+y+','+z]=s
for(let x=0;x<32;x++)for(let z=0;z<32;z++){put(x,64,z,'grass_block[snowy=false]')}
const row=['oak_stairs[facing=west,half=bottom,shape=straight,waterlogged=false]','stone_slab[type=bottom,waterlogged=false]','oak_fence[east=true,north=false,south=false,waterlogged=false,west=true]','chest[facing=south,type=single,waterlogged=false]','torch','poppy','glass','oak_door[facing=south,half=lower,hinge=left,open=false,powered=false]','lantern[hanging=false,waterlogged=false]','oak_leaves[distance=1,persistent=true,waterlogged=false]','creeper_head[powered=false,rotation=0]','anvil[facing=east]','cactus[age=0]','super_new_block_from_26']
row.forEach((s,i)=>put(3+i,65,12,s));put(10,66,12,'oak_door[facing=south,half=upper,hinge=left,open=false,powered=false]')
put(4,65,16,'oak_sign[rotation=0,waterlogged=false]');for(let x=6;x<11;x++)for(let y=65;y<69;y++)put(x,y,8,'purple_concrete');put(8,67,9,'oak_wall_sign[facing=south,waterlogged=false]')
put(12,65,15,'red_bed[facing=south,occupied=false,part=head]');put(12,65,14,'red_bed[facing=south,occupied=false,part=foot]');put(14,65,14,'blue_banner[rotation=0]')
for(let x=16;x<20;x++)for(let z=13;z<17;z++)put(x,64,z,'water[level=0]');put(6,65,15,'short_grass');put(8,65,15,'rail[shape=north_south,waterlogged=false]')
const {comp,int,string:str,list,byte}=n
const sign=(x,y,z,l)=>({id:str('minecraft:sign'),x:int(x),y:int(y),z:int(z),front_text:comp({messages:list(str(l))}),back_text:comp({messages:list(str(['','','','']))})})
const S=[sign(4,65,16,['Привет','я табличка','{"text":"json"}','']),sign(8,67,9,['ПВЗ','без возвратов','','Морти'])]
const head=Buffer.alloc(8192),parts=[];let sec=2
for(let cx=0;cx<2;cx++)for(let cz=0;cz<2;cz++){const pal=['air'],ix=new Map([['air',0]]),a=new Array(4096).fill(0)
  for(const k in B){const[x,y,z]=k.split(',').map(Number);if(x>>4!=cx||z>>4!=cz)continue;if(!ix.has(B[k])){ix.set(B[k],pal.length);pal.push(B[k])}a[((y&15)<<8)|((z&15)<<4)|(x&15)]=ix.get(B[k])}
  const bits=Math.max(4,Math.ceil(Math.log2(pal.length))),per=Math.floor(64/bits),L=[];for(let i=0;i<4096;i+=per){let v=0n;for(let k=0;k<per&&i+k<4096;k++)v|=BigInt(a[i+k])<<BigInt(k*bits);L.push([Number(BigInt.asIntN(32,v>>32n)),Number(BigInt.asIntN(32,v))])}
  const P=pal.map(s=>{const[,nm,pr]=s.match(/^(\w+)(?:\[(.*)\])?$/);const o={Name:str('minecraft:'+nm)};if(pr)o.Properties=comp(Object.fromEntries(pr.split(',').map(q=>q.split('=')).map(([a,b])=>[a,str(b)])));return o})
  const root={...comp({DataVersion:int(4440),Status:str('minecraft:full'),sections:list(comp([{Y:byte(4),block_states:comp({palette:list(comp(P)),data:{type:'longArray',value:L}})}])),block_entities:list(comp(S.filter(s=>s.x.value>>4==cx&&s.z.value>>4==cz)))}),name:''}
  const z=zlib.deflateSync(n.writeUncompressed(root)),b=Buffer.alloc(Math.ceil((z.length+5)/4096)*4096);b.writeUInt32BE(z.length+1,0);b[4]=2;z.copy(b,5);head.writeUInt32BE((sec<<8)|(b.length/4096),(cx+cz*32)*4);sec+=b.length/4096;parts.push(b)}
fs.writeFileSync(dir+'/region/r.0.0.mca',Buffer.concat([head,...parts]))
fs.writeFileSync(dir+'/level.dat',zlib.gzipSync(n.writeUncompressed({...comp({Data:comp({SpawnX:int(10),SpawnY:int(66),SpawnZ:int(22)})}),name:''})))
