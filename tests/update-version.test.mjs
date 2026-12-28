import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {isReviewVersion} from '../electron/update-store.mjs';
import {assembleReview} from '../scripts/package-next.mjs';
import {listAllTools} from '../scripts/package-review-tools.mjs';

test('review dates and numbered trials pass both packaging and slot checks',async t=>{
  const current=JSON.parse(fs.readFileSync(new URL('../package.json',import.meta.url))).version;
  for(const v of ['0.0.0-next.20261228','0.0.0-next.20261228.2','0.0.0-next.20261228.14'])
    assert(isReviewVersion(v),v);
  for(const v of ['4.0.4','5.0.0','0.0.0-next.','0.0.0-next.20261228.','0.0.0-next.20261228.02',
    '0.0.0-next.20261228.2.1','0.0.0-next.20261228.+2','0.0.0-next.20261228.a',null,{}])
    assert(!isReviewVersion(v),String(v));
  const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'ver-'));
  t.after(()=>fs.rmSync(tmp,{recursive:true,force:true}));
  // A release must be rejected before the review packager touches the runtime.
  const expected=isReviewVersion(current)?{code:'ENOENT'}:/Usage: node scripts\/package-next/;
  await assert.rejects(assembleReview(tmp,path.join(tmp,'out')),expected);
  assert.deepEqual(fs.readdirSync(tmp),[]);
});

test('all 213 tools arrive in order over opaque cursors, including an empty middle page',async()=>{
  const tools=Array.from({length:213},(_,n)=>({name:'probe_'+n}));
  const args=[];
  const pages=[{tools:tools.slice(0,94),nextCursor:'opaque /1='},
    {tools:[],nextCursor:'work:2'},{tools:tools.slice(94,211),nextCursor:'0'},{tools:tools.slice(211)}];
  const actual=await listAllTools({listTools:async param=>{args.push(param);return pages.shift()}});
  assert.deepEqual(actual,tools);
  assert.deepEqual(args,[undefined,{cursor:'opaque /1='},{cursor:'work:2'},{cursor:'0'}]);
  assert.deepEqual(await listAllTools({listTools:async()=>({tools:[]})}),[]);
});
test('never accept partial discovery when the next cursor or catalog is invalid',async()=>{
  const repeated={listTools:async()=>({tools:[],nextCursor:'same'})};
  await assert.rejects(listAllTools(repeated),/cursor/);
  await assert.rejects(listAllTools({listTools:async()=>({tools:[],nextCursor:0})}),/cursor/);
  await assert.rejects(listAllTools({listTools:async()=>({})}),/page/);
  await assert.rejects(listAllTools({listTools:async p=>({tools:[{name:'status'}],nextCursor:p?undefined:'x'})}),/duplicate/);
});
