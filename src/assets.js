// в сборке это подменяется вшитыми файлами (tools/build.js)
const fs=require('fs'),p=require('path')
module.exports={packed:false,get:f=>{const d={'index.html':'web/index.html','main.js':'dist/main.js','worker.js':'web/worker.js','blocks.json':'data/blocks.json'}[f];return d&&fs.readFileSync(p.join(__dirname,'..',d))}}
