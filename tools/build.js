// node tools/build.js <node.exe под винду>  ->  dist/LazyCraft.exe
const fs=require('fs'),es=require('esbuild'),{execFileSync:x}=require('child_process')
;(async()=>{
  await es.build({entryPoints:['web/main.js'],bundle:true,minify:true,outfile:'dist/main.js'})
  const A={'index.html':'web/index.html','main.js':'dist/main.js','worker.js':'web/worker.js','blocks.json':'data/blocks.json'}
  const plug={name:'lazy',setup(b){
    b.onLoad({filter:/[\\/]src[\\/]assets\.js$/},()=>({contents:`const F=${JSON.stringify(Object.fromEntries(Object.entries(A).map(([k,f])=>[k,fs.readFileSync(f,'utf8')])))};module.exports={packed:true,get:f=>Object.hasOwn(F,f)?F[f]:undefined}`}))
    // из полугига minecraft-data нужна только одна версия
    b.onLoad({filter:/minecraft-data[\\/]data\.js$/},a=>{const s=fs.readFileSync(a.path,'utf8'),i=s.indexOf("    '1.21.8': {"),j=s.indexOf('\n    }',i);return{contents:"module.exports={'pc':{\n"+s.slice(i,j)+"\n}},'bedrock':{}}"}})}}
  await es.build({entryPoints:['src/server.js'],bundle:true,platform:'node',target:'node22',outfile:'dist/app.js',minify:true,keepNames:true,plugins:[plug],external:['bufferutil','utf-8-validate'],logLevel:'error'})
  console.log('app.js',(fs.statSync('dist/app.js').size/1e6).toFixed(1)+'MB')
  fs.writeFileSync('dist/sea.json',JSON.stringify({main:'dist/app.js',output:'dist/app.blob',disableExperimentalSEAWarning:true,useCodeCache:false,useSnapshot:false}))
  x(process.execPath,['--experimental-sea-config','dist/sea.json'],{stdio:'inherit'})
  for(const[src,out]of[[process.argv[2],'dist/LazyCraft.exe'],[process.argv[3],'dist/lazycraft-linux']]){if(!src)continue
    fs.copyFileSync(src,out);fs.chmodSync(out,0o755)
    x(process.execPath,['node_modules/postject/dist/cli.js',out,'NODE_SEA_BLOB','dist/app.blob','--sentinel-fuse','NODE_SEA_FUSE_fce680ab2cc467b6e072b8b5df1996b2'],{stdio:'inherit'});console.log(out,(fs.statSync(out).size/1e6).toFixed(0)+'MB')}
})().catch(e=>{console.error(e);process.exit(1)})
