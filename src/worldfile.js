// Чтение .mca напрямую (только чтение). Свой мини-NBT, без зависимостей.
const fs=require('fs'),path=require('path'),zlib=require('zlib')
function nbt(b){let o=0
  const str=()=>{const n=b.readUInt16BE(o);o+=2;const s=b.toString('utf8',o,o+n);o+=n;return s}
  const rd=t=>{switch(t){
    case 1:return b.readInt8(o++);case 2:o+=2;return b.readInt16BE(o-2);case 3:o+=4;return b.readInt32BE(o-4)
    case 4:o+=8;return b.readBigInt64BE(o-8);case 5:o+=4;return b.readFloatBE(o-4);case 6:o+=8;return b.readDoubleBE(o-8)
    case 7:{const n=b.readInt32BE(o);o+=4+n;return b.subarray(o-n,o)}
    case 8:return str()
    case 9:{const k=b[o++],n=b.readInt32BE(o);o+=4;const r=[];for(let i=0;i<n;i++)r.push(rd(k));return r}
    case 10:{const r={};for(;;){const k=b[o++];if(!k)return r;const s=str();r[s]=rd(k)}}
    case 11:{const n=b.readInt32BE(o);o+=4;const r=[];for(let i=0;i<n;i++,o+=4)r.push(b.readInt32BE(o));return r}
    case 12:{const n=b.readInt32BE(o);o+=4+n*8;return b.subarray(o-n*8,o)}
    default:throw new Error('плохой NBT-тег '+t)}}
  const t=b[o++];str();return rd(t)}
const DIM={overworld:['','dimensions/minecraft/overworld'],nether:['DIM-1','dimensions/minecraft/the_nether'],end:['DIM1','dimensions/minecraft/the_end']}
class WorldFile{
  constructor(dir,dim,reg){this.reg=reg;this.fds=new Map();this.cache=new Map();this.unknown=new Set()
    this.region=(DIM[dim]||DIM.overworld).map(d=>path.join(dir,d,'region')).find(d=>fs.existsSync(d)&&fs.readdirSync(d).some(f=>f.endsWith('.mca')))
    if(!this.region)throw new Error('Не нашёл папку region с .mca (измерение: '+dim+')')
    this.dir=dir}
  spawn(){let p=null
    try{const d=nbt(zlib.gunzipSync(fs.readFileSync(path.join(this.dir,'level.dat')))).Data
      if(d.Player?.Pos)p=d.Player.Pos.map(Number)
      else if(d.SpawnX!==undefined)p=[d.SpawnX,d.SpawnY,d.SpawnZ]
      else if(d.spawn?.pos)p=[...d.spawn.pos]}catch{}
    if(p&&this.chunk(p[0]>>4,p[2]>>4))return p
    for(const f of fs.readdirSync(this.region)){const m=f.match(/^r\.(-?\d+)\.(-?\d+)\.mca$/);if(!m)continue
      const R=this.open(+m[1],+m[2]);if(!R)continue
      for(let i=0;i<1024;i++)if(R.head.readUInt32BE(i*4)){const x=+m[1]*32+(i&31),z=+m[2]*32+(i>>5);if(this.chunk(x,z))return[x*16+8,100,z*16+8]}}
    return[0,100,0]}
  open(rx,rz){const k=rx+','+rz;if(this.fds.has(k))return this.fds.get(k)
    let r=null;try{const fd=fs.openSync(path.join(this.region,`r.${rx}.${rz}.mca`),'r');const head=Buffer.alloc(4096)
      if(fs.readSync(fd,head,0,4096,0)==4096)r={fd,head};else fs.closeSync(fd)}catch{}
    this.fds.set(k,r);return r}
  state(e){const key=e.Name+(e.Properties?JSON.stringify(e.Properties):'');let s=this.cache.get(key);if(s!==undefined)return s
    const n=e.Name.replace('minecraft:','');let b=this.reg.blocksByName[n]
    if(!b){this.unknown.add(e.Name)
      // блок новее 1.21.8 или модовый: ищем похожий, иначе камень
      b=this.reg.blocksByName[/slab/.test(n)?'stone_slab':/stairs/.test(n)?'stone_stairs':/wall$/.test(n)?'cobblestone_wall':/leaves/.test(n)?'oak_leaves':/log|wood|planks/.test(n)?'oak_planks':/copper/.test(n)?'copper_block':/chain|bars/.test(n)?'iron_bars':/lantern/.test(n)?'lantern':/torch/.test(n)?'torch':/grass|flower|bush|sapling/.test(n)?'short_grass':'stone']}
    let v=0;for(const st of b.states){const x=e.Properties?.[st.name];let i=st.type=='bool'?(x=='true'?0:1):st.values?st.values.map(String).indexOf(String(x)):Number(x)
      if(x===undefined||!(i>=0)){v=null;break}v=v*st.num_values+i}
    s=v===null?b.defaultState:b.minStateId+v;this.cache.set(key,s);return s}
  chunk(cx,cz){const R=this.open(cx>>5,cz>>5);if(!R)return null
    const h=R.head.readUInt32BE(((cx&31)+(cz&31)*32)*4);if(!h)return null
    try{const pos=(h>>>8)*4096,hd=Buffer.alloc(5);fs.readSync(R.fd,hd,0,5,pos)
      const n=hd.readUInt32BE(0)-1,c=hd[4];let raw
      if(c&128)raw=fs.readFileSync(path.join(this.region,`c.${cx}.${cz}.mcc`))
      else{if(n<1||n>2**27)return null;raw=Buffer.alloc(n);fs.readSync(R.fd,raw,0,n,pos+5)}
      const m=c&127;if(m!=1&&m!=2&&m!=3)throw new Error('сжатие чанка №'+m+' не поддерживается')
      const d=nbt(m==1?zlib.gunzipSync(raw):m==2?zlib.inflateSync(raw):raw)
      if(!d.sections)return null
      if(d.Status&&!/full$/.test(d.Status))return null
      const secs=[]
      for(const s of d.sections){const bs=s.block_states;if(!bs?.palette)continue
        const pal=bs.palette.map(e=>this.state(e));if(pal.length==1&&pal[0]==0)continue
        const out=new Uint16Array(4096)
        if(!bs.data||pal.length==1)out.fill(pal[0])
        else{const bits=Math.max(4,32-Math.clz32(pal.length-1)),per=Math.floor(64/bits),mask=(1<<bits)-1,D=bs.data
          for(let i=0,l=0;i<4096;l++){const hi=D.readUInt32BE(l*8),lo=D.readUInt32BE(l*8+4)
            for(let k=0;k<per&&i<4096;k++,i++){const sh=k*bits;let v=sh>=32?hi>>>(sh-32):sh+bits<=32?lo>>>sh:(lo>>>sh)|(hi<<(32-sh));out[i]=pal[v&mask]}}}
        secs.push([Number(s.Y),out])}
      return{secs,be:(d.block_entities||[]).filter(e=>e.front_text).map(e=>[e.x,e.y,e.z,e])}
    }catch(e){this.lastError=e.message;return null}}
  close(){for(const r of this.fds.values())if(r)fs.closeSync(r.fd);this.fds.clear()}
}
module.exports={WorldFile,nbt}
