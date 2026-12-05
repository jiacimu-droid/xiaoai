import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';

test('every mounted Wander stylesheet, icon and entry script is served by XiaoAi Android',()=>{
 const app=new URL('../../app/src/main/',import.meta.url);
 const dir=new URL('assets/wander/',app);
 const html=readFileSync(new URL('index.html',dir),'utf8');
 const host=readFileSync(new URL('java/com/companion/wander/PrivateWanderActivity.java',app),'utf8');
 const allowed=new Set([...host.match(/APP_FILES\s*=\s*new HashSet<>\(Arrays\.asList\(([\s\S]*?)\)\)/)[1].matchAll(/"([^"]+)"/g)].map(m=>m[1]));
 const entries=[...html.matchAll(/\b(?:src|href)="\.\/([^"]+)"/g)].map(m=>m[1]);
 assert.deepEqual([...new Set(entries)].sort(),['jar.svg','play.js','potion.svg','wandering.css']);
 for(const name of entries){
  assert(allowed.has(name),'Android blocked '+name);
  if(name!=='play.js')assert(existsSync(new URL(name,dir)),'Missing source asset '+name);
 }
 assert(allowed.has('index.html'));
 assert.match(host,/endsWith\("\.css"\)\?"text\/css"/);
 assert.match(host,/endsWith\("\.svg"\)\?"image\/svg\+xml"/);
 assert.match(host,/if\(APP_FILES\.contains\(name\)\)/);
 assert(!allowed.has('street-host.js')&&!allowed.has('bundled-private.zip'));
});
