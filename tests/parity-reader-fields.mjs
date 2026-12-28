// Helper for a synthetic SDK session. Exercise actual options, including
// explicit false, zero and null. Count a field only after the saved work,
// preview and original preset have been checked.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { defaultCamera, compileCamera } from '../src/camera-input/model.js';
import { createDefaultPreset } from '../src/state/preset-schema.js';

const hash = x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const full='nai-diffusion-5-full',curated='nai-diffusion-5-curated';
const shots=['close-up','upper body','cowboy shot','full body','wide shot'];
const heights=['none','eye-level','waist-level view','ground-level view'];
const samplers=['k_euler_ancestral','k_euler','k_dpmpp_2s_ancestral','k_dpmpp_2m_sde','k_dpmpp_2m','k_dpmpp_sde'];
const weights={shot:1.5,direction:2,elevation:1.1,height:-.5,pan:0,tilt:10,roll:-10};
const overrides={shot:'wide shot',direction:'from side',elevation:'from above',height:'eye-level',
  pan:'left',tilt:'up',roll:'dutch angle'};
const getFields=(value,prefix='')=>Object.entries(value).flatMap(([key,child])=>{
  const path=prefix+key;
  return [path,...(Array.isArray(child)?child.flatMap(item=>getFields(item,path+'[].')):
    child && typeof child==='object'?getFields(child,path+'.'):[])];
});

export async function exerciseCameraFields({call,presets,approvals}) {
  const originals=[];
  for (const undesired of ['','fog']) {
    const source=createDefaultPreset({metadata:{name:'Options'},params:{seed:88},
      prompt_parts:{base:'from behind, __literal__, fog',undesired,characters:[
        {name:'Character A',enabled:true,prompt:'from above',centers:[{x:.25,y:.75}],position_mode:'custom'}]}});
    originals.push(await presets.savePreset(source));
  }
  const preset_id=originals[0].metadata.id;
  const options = [
    {preset_id,camera:{}},
    {preset_id,camera:{enabled:false,weights:{roll:0},overrides:{direction:''}},params:{}},
    ...samplers.map((sampler,i)=>{
      const model=i===2 || i===5?curated:full;
      const camera={enabled:true,yaw:[-180,-67.5,-22.5,22.5,90,180][i],elevation:i%2?-90:90,
        shot:shots[i%shots.length],height:heights[i%heights.length],pan:i%2?100:-100,
        tilt:i%2?-90:90,roll:i%2?-180:180,excludeBaseTags:!(i%2),
        ...(i===0?{weights,overrides}:i===1?{weights:{direction:0},overrides:{height:'low angle view'}}:{})};
      const params={model,raw:!(i%2),...(model===full?{effort:i%2?'medium':'high'}:{}),
        width:[64,49152,832,1216,1024,64][i],height:[49152,64,1216,832,1024,64][i],
        steps:i===0?1:100,scale:i===0?0:100,cfg_rescale:i%2,sampler,
        seed:[0,null,1,77,4294967295,5][i],extra_noise_seed:[null,0,42,4294967295,1,12][i],
        noise_schedule:'karras',ucPreset:i%5,qualityPreset:['standard','light','none'][i%3],
        transparentBackground:!!(i%2),dataset:i%2?'furry':'anime',n_samples:1};
      return {preset_id,camera,params};
    }),
    {preset_id:originals[1].metadata.id,camera:{excludeBaseTags:false},params:{effort:'high'}},
  ];
  const names=['preview_camera','review_save_camera_work'];
  const successful=[];
  const failures=[];
  const initial=await call('workspace_get');
  for (const args of options) {
    const source=originals.find(s=>s.metadata.id===args.preset_id);
    const defaults=defaultCamera(true);
    const compiled=compileCamera(source,{...defaults,...args.camera,weights:{...defaults.weights,...args.camera.weights}});
    const before=approvals.length;
    const count=(await call('list_camera_works')).result.total;
    const {result:preview}=await call('preview_camera',args);
    assert.deepEqual(preview,{camera:compiled.camera,block:compiled.block,conflicts:compiled.conflicts,
      excluded:compiled.excluded,needs_review:compiled.needsReview});
    const save={name:'camera-options-'+successful.length,...args};
    const plan=await call('review_save_camera_work',save);
    assert.equal(plan.review.needs_review,preview.needs_review);
    assert.equal(plan.review.preset_id,args.preset_id);
    assert.equal(plan.review.name,save.name);
    assert.equal(approvals.length,before);
    assert.equal((await call('list_camera_works')).result.total,count);
    const commit=await call('execute_save_camera_work',{request_id:plan.request_id,review_sha256:plan.review_sha256});
    assert.equal(commit.committed,true);
    assert.equal(approvals.length,before+1);
    const {work}=await call('camera_get',{id:commit.result.id});
    assert.equal(hash({name:work.name,preset:work.preset,camera:work.camera}),plan.review.after_sha256);
    assert.equal(hash(work.preset),plan.review.before_sha256);
    assert.deepEqual(work.camera,preview.camera);
    assert.deepEqual(work.preset.prompt_parts,source.prompt_parts);
    const {raw,...settings}=args.params??{};
    assert.equal(work.preset.raw,raw);
    assert.deepEqual(work.preset.params,{...createDefaultPreset().params,...settings});
    assert.deepEqual(await presets.getPreset(args.preset_id),source);
    successful.push({preview_camera:args,review_save_camera_work:save,preview,verified:plan.review.after_sha256});
    console.log('PASS camera options',successful.length,settings.model??full,settings.effort??'default',
      settings.sampler??'default',preview.camera.shot,preview.camera.height);
  }
  for (const [patch,error] of [
    [{params:{model:curated,effort:'high'}},'invalid_input'],
    [{params:{model:curated,effort:'medium'}},'invalid_input'],
    [{params:{effort:'medium'},preset_id:originals[1].metadata.id},'invalid_preset'],
    [{params:{n_samples:2}},'invalid_arguments'],
    [{params:{width:65}},'invalid_arguments'],
    [{camera:{weights:{elevation:11}}},'invalid_arguments'],
    [{camera:{overrides:{direction:'from front, from behind'}}},'invalid_camera_input'],
    [{camera:{overrides:{roll:'__bad__'}}},'invalid_camera_input'],
  ]) {
    const before=approvals.length;
    for (const name of names) {
      const input={preset_id,camera:{},...patch,...(name==='preview_camera'?{}:{name:'invalid'})};
      await call(name,input,error);
      failures.push({name,input,error});
    }
    assert.equal(approvals.length,before);
  }
  assert.deepEqual(await call('workspace_get'),initial);
  assert.equal((await call('list_camera_works')).result.total,successful.length);
  const fields=names.map(name=>({name,fields:[...new Set(successful.flatMap(row=>getFields(row[name])))].sort(),
    evidence:'tests/parity-reader-fields.mjs · parity/reader/fields-sdk.mjs · parity/reader/fields-sdk.log · parity/reader/field-cases.json'}));
  return {successful,failures,fields};
}
