const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const root=path.resolve(__dirname,'..');
const assets=path.join(root,'app/src/main/assets');
const src=path.join(root,'app/src/main/web-src');
const read=p=>fs.readFileSync(p,'utf8');
const manifest=JSON.parse(read(path.join(src,'bundles.json')));
function readScript(rel){return Object.hasOwn(manifest,rel)?manifest[rel].map(p=>read(path.join(src,p))).join(''):read(path.join(assets,rel));}
function readSourceHtml(){return read(path.join(assets,'index.html'))
.replace(/<script([^>]*?) src="(js\/[^"]+)"\s*><\/script>/g,(_,attr,rel)=>'<script'+attr+'>'+readScript(rel)+'</script>')
.replace(/<link rel="stylesheet"([^>]*?) href="(css\/[^"]+)"\s*>/g,(_,attr,rel)=>'<style'+attr+'>'+read(path.join(assets,rel))+'</style>');}
function check(){
 const entry=read(path.join(assets,'index.html'));
 for(const [,rel] of entry.matchAll(/<script[^>]*\bsrc="([^"]+)"[^>]*>/g))new vm.Script(readScript(rel),{filename:rel});
 for(const [,rel] of entry.matchAll(/<link[^>]*\bhref="(css\/[^"]+)"[^>]*>/g))if(!read(path.join(assets,rel)).trim())throw Error('Empty stylesheet: '+rel);
 for(const name of Object.keys(manifest))if(!entry.includes('src="'+name+'"'))throw Error('Unused bundle: '+name);
 console.log('Web asset references and classic-script syntax verified.');
}
function build(dest){for(const rel of Object.keys(manifest)){const p=path.join(dest,rel);fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,readScript(rel),'utf8');}}
module.exports={readScript,readSourceHtml,check,build};
if(require.main===module){check();if(process.argv.includes('--preview')){const dest=path.join(root,'app/build/web-preview');fs.cpSync(assets,dest,{recursive:true});build(dest);console.log('Preview: '+path.join(dest,'index.html'));}else if(!process.argv.includes('--check'))build(path.join(root,'app/build/generated/xiaoaiWebAssets'));}
