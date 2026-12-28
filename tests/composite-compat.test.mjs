import test from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import {fixture,hash,imageOf} from './next-journey-fixture.mjs';

test('Composite SDK legacy workspace PNG names and request_id + review_sha256', {timeout:90000},async t=>{
  const f=await fixture(t);
  const a=await f.connect('local-composite');
  const b=await f.connect('local-composite-b');
  const layers={};
  for(const [role,background] of Object.entries({asset:'#183753',overlay:'#e59c3780',mask:'#808080'})) {
    const data=(await sharp({create:{width:64,height:64,channels:4,background}}).png().toBuffer()).toString('base64');
    layers[role]=(await a('workspace_export',{data})).name;
  }
  await b.deny('review_composite_inpaint',layers);
  await a.deny('review_composite_inpaint',{...layers,mask:'../'+layers.mask});
  const r=await a('review_composite_inpaint',layers);
  const request={request_id:r.request_id,review_sha256:r.review_sha256};
  assert.equal(r.review.result.sha256,hash(imageOf(r)));
  assert.equal(r.local_approval_required,true);
  await b.deny('execute_composite_inpaint',request);
  await a.deny('execute_composite_inpaint',{...request,review_sha256:'0'.repeat(64)});
  f.setApproval(false);
  await a.deny('execute_composite_inpaint',request,/approval_denied/);
  f.setApproval(true);
  const output=await a('execute_composite_inpaint',request);
  assert.equal(output.committed,true);
  assert.equal(output.result.sha256,r.review.result.sha256);
  assert.equal(output.request_id,request.request_id);
  assert.equal(output.review_sha256,request.review_sha256);
  assert.equal(output.result.size,imageOf(r).length);
  const file=await a('workspace_read',{file_id:output.file_id});
  assert.equal(hash(Buffer.from(file.data,'base64')),output.result.sha256);
  const preview=await a('review_composite_inpaint',{...layers,asset:output.result.asset});
  assert.equal(preview.review.source.sha256,output.result.sha256);
  await a.deny('execute_composite_inpaint',request);
  assert.equal(f.events.length,0);
});
