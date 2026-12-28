let quads,sets,states;const cols=new Map(),dirty=new Set(),meshed=new Set();const K=(x,z)=>x+','+z
const OPP=[1,0,3,2,5,4]
const N4=[[1,0],[-1,0],[0,1],[0,-1]]
const ready=(x,z)=>cols.has(K(x,z))&&N4.every(([a,b])=>cols.has(K(x+a,z+b)))
const P=new Uint16Array(18*18*18)
let ob=new Int16Array(1<<20),oc=new Uint8Array(1<<20),on=0,tb=new Int16Array(1<<17),tc=new Uint8Array(1<<17),tn=0
const grow=(a,n)=>{const b=new a.constructor(n*2);b.set(a);return b}
function vert(tr,x,y,z,r,g,b,a){if(tr){if(tn*4+4>tb.length){tb=grow(tb,tb.length);tc=grow(tc,tc.length)}const i=tn++*4;tb[i]=x;tb[i+1]=y;tb[i+2]=z;tc[i]=r;tc[i+1]=g;tc[i+2]=b;tc[i+3]=a}
  else{if(on*4+4>ob.length){ob=grow(ob,ob.length);oc=grow(oc,oc.length)}const i=on++*4;ob[i]=x;ob[i+1]=y;ob[i+2]=z;oc[i]=r;oc[i+1]=g;oc[i+2]=b;oc[i+3]=255}}
const D=[-324,324,-18,18,-1,1] // y,z,x в паддед-массиве 18^3
const FL=[[[0,0,0],[1,0,0],[1,0,1],[0,0,1]],[[0,1,1],[1,1,1],[1,1,0],[0,1,0]],[[1,0,0],[0,0,0],[0,1,0],[1,1,0]],[[0,0,1],[1,0,1],[1,1,1],[0,1,1]],[[0,0,0],[0,0,1],[0,1,1],[0,1,0]],[[1,0,1],[1,0,0],[1,1,0],[1,1,1]]]
const SH=[.55,1,.84,.84,.7,.7]
function meshCol(cx,cz){const C=cols.get(K(cx,cz));on=tn=0
  const nb=[cols.get(K(cx,cz-1)),cols.get(K(cx,cz+1)),cols.get(K(cx-1,cz)),cols.get(K(cx+1,cz))]
  let y0=1e9,y1=-1e9
  for(const[sy,S]of C){P.fill(0)
    for(let y=0;y<16;y++)for(let z=0;z<16;z++){const o=(y+1)*324+(z+1)*18+1,s=y*256+z*16;P.set(S.subarray(s,s+16),o)}
    const U=C.get(sy+1),B=C.get(sy-1)
    for(let z=0;z<16;z++)for(let x=0;x<16;x++){if(U)P[17*324+(z+1)*18+x+1]=U[z*16+x];if(B)P[(z+1)*18+x+1]=B[15*256+z*16+x]}
    const a=nb.map(n=>n.get(sy))
    for(let y=0;y<16;y++)for(let i=0;i<16;i++){const o=(y+1)*324
      if(a[0])P[o+i+1]=a[0][y*256+240+i];if(a[1])P[o+17*18+i+1]=a[1][y*256+i]
      if(a[2])P[o+(i+1)*18]=a[2][y*256+i*16+15];if(a[3])P[o+(i+1)*18+17]=a[3][y*256+i*16]}
    for(let y=0;y<16;y++)for(let z=0;z<16;z++)for(let x=0;x<16;x++){const o=(y+1)*324+(z+1)*18+x+1,id=P[o];if(!id)continue
      const st=sets[states[id]];if(!st)continue;const fl=st[1],n=st.length;if(n==2&&!(fl&6))continue
      const wy=sy*16+y,X=x*64,Y=wy*64,Z=z*64,k=((x^wy^z)&1)?1.025:.975;const v0=on+tn
      for(let q=2;q<n;q++){const Q=quads[st[q]],c=Q[0]
        if(c>=0){const nid=P[o+D[c]],ns=sets[states[nid]];if(ns&&(ns[0]>>OPP[c]&1))continue;if(fl&1&&nid==id)continue}
        const g=fl&1,r=Math.min(255,Q[1]*k),gg=Math.min(255,Q[2]*k),b=Math.min(255,Q[3]*k)
        for(let v=0;v<4;v++)vert(g,X+Q[4+v*3]/4,Y+Q[5+v*3]/4,Z+Q[6+v*3]/4,r,gg,b,95)
        if(c==-2)for(let v=3;v>=0;v--)vert(g,X+Q[4+v*3]/4,Y+Q[5+v*3]/4,Z+Q[6+v*3]/4,r,gg,b,95)}
      if(fl&6){const kind=fl&6,up=sets[states[P[o+324]]],lv=fl>>4,H=(up&&up[1]&kind)||lv>=8?64:Math.max(6,(8-lv)/9*64)
        const col=kind==2?[62,104,214]:[222,104,24]
        for(let f=0;f<6;f++){const ns=sets[states[P[o+D[f]]]];if(ns&&(ns[1]&kind))continue;if(f!=1&&ns&&(ns[0]>>OPP[f]&1))continue;if(f==1&&H==64&&ns&&(ns[0]&1))continue
          const s=SH[f];for(const p of FL[f])vert(kind==2,X+p[0]*64,Y+p[1]*H,Z+p[2]*64,col[0]*s,col[1]*s,col[2]*s,150)}}
      if(on+tn>v0){if(wy<y0)y0=wy;if(wy>y1)y1=wy}}}
  const m={t:'mesh',k:K(cx,cz),cx,cz,y0,y1,op:ob.slice(0,on*4),oc:oc.slice(0,on*4),tp:tb.slice(0,tn*4),tc:tc.slice(0,tn*4)}
  postMessage(m,[m.op.buffer,m.oc.buffer,m.tp.buffer,m.tc.buffer])}
let cam=[0,0],run=false
function mark(x,z){if(ready(x,z)){dirty.add(K(x,z));kick()}}
function kick(){if(!run){run=true;setTimeout(step,0)}}
function step(){run=false;if(!dirty.size||!quads)return
  let best,bd=1e18;for(const k of dirty){const i=k.indexOf(','),x=+k.slice(0,i)-cam[0],z=+k.slice(i+1)-cam[1],d=x*x+z*z;if(d<bd){bd=d;best=k}}
  dirty.delete(best);const[x,z]=best.split(',').map(Number);if(ready(x,z)){meshed.add(best);meshCol(x,z)}kick()}
onmessage=e=>{const m=e.data
  if(m.t=='data'){({quads,sets,states}=m.d);kick()}
  else if(m.t=='col'){const v=new DataView(m.b),x=v.getInt32(0,true),z=v.getInt32(4,true),n=v.getInt32(8,true),C=new Map();let o=12
    for(let i=0;i<n;i++,o+=8196)C.set(v.getInt32(o,true),new Uint16Array(m.b.slice(o+4,o+8196)))
    cols.set(K(x,z),C);mark(x,z);for(const[a,b]of N4)mark(x+a,z+b)}
  else if(m.t=='unload'){cols.delete(m.k);dirty.delete(m.k);meshed.delete(m.k)}
  else if(m.t=='clear'){cols.clear();dirty.clear();meshed.clear()}
  else if(m.t=='cam')cam=m.c
  else if(m.t=='upd'){for(let i=0;i<m.l.length;i+=4){const x=m.l[i],y=m.l[i+1],z=m.l[i+2],cx=x>>4,cz=z>>4,C=cols.get(K(cx,cz));if(!C)continue
      let S=C.get(y>>4);if(!S)C.set(y>>4,S=new Uint16Array(4096));S[((y&15)<<8)|((z&15)<<4)|(x&15)]=m.l[i+3];mark(cx,cz)
      if((x&15)==0)mark(cx-1,cz);if((x&15)==15)mark(cx+1,cz);if((z&15)==0)mark(cx,cz-1);if((z&15)==15)mark(cx,cz+1)}}}
