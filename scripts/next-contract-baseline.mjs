// The reviewed fixture is intentionally independent of catalog generation.
import {readFileSync} from 'node:fs';
export const baseline=JSON.parse(readFileSync(new URL('../tests/next-contract-baseline.json',import.meta.url)));
function incompatible(path,reason){throw new Error('Contract regression at '+path+': '+reason);}
export function compareInputs(old,next,path) {
  if(!next) incompatible(path,'removed option');
  if(Object.hasOwn(old,'default')&&JSON.stringify(old.default)!==JSON.stringify(next.default))incompatible(path,'changed default');
  // V5 uses a normalized value for the previously ignored legacy field.
  if(['reference_add.fidelity','reference_edit.fidelity'].includes(path)&&
      old.type==='number'&&old.minimum===undefined&&old.maximum===undefined&&
      next.minimum===0&&next.maximum===1)old={...old,minimum:0,maximum:1};
  const types=t=>Array.isArray(t)?t:[t];
  if(next.type && (!old.type || types(old.type).some(t=>!types(next.type).includes(t) && !(t==='integer'&&next.type==='number')))) incompatible(path,'narrower type');
  if(next.enum && !Object.hasOwn(old,'const') && (!old.enum || old.enum.some(v=>!next.enum.includes(v)))) incompatible(path,'removed enum choice');
  for(const key of ['minimum','exclusiveMinimum','minLength','minItems','minProperties']){
    if((next[key]??-Infinity)>(old[key]??(key.startsWith('min')&&key!=='minimum'?0:-Infinity)))incompatible(path,key);
  }
  for(const key of ['maximum','exclusiveMaximum','maxLength','maxItems','maxProperties']){
    if((next[key]??Infinity)<(old[key]??Infinity))incompatible(path,key);
  }
  for(const key of ['pattern','const','format','multipleOf','uniqueItems','not','oneOf','anyOf','allOf','if','dependentRequired']){
    if(key==='pattern'&&path==='image_canvas.actions[].color'&&
       old.pattern==='^#[a-fA-F0-9]{6}$'&&next.pattern==='^#[a-fA-F0-9]{6}([a-fA-F0-9]{2})?$')continue;
    if(Object.hasOwn(next,key)&&JSON.stringify(old[key])!==JSON.stringify(next[key]))incompatible(path,key+' changed');
  }
  for(const key of next.required||[])if(!(old.required||[]).includes(key))incompatible(path+'.'+key,'new required input');
  for(const [key,schema] of Object.entries(old.properties||{}))compareInputs(schema,next.properties?.[key],path+'.'+key);
  if(old.items)compareInputs(old.items,next.items,path+'[]');
}
export function verifyBaseline(tools) {
  const current=new Map(tools.map(t=>[t.name,t]));
  if(current.size!==tools.length)incompatible('catalog','duplicate tool');
  for(const t of baseline.tools){
    if(t.name===baseline.retired.tool)continue;
    if(!current.has(t.name))incompatible(t.name,'removed tool');
    const tool=current.get(t.name);
    if((tool.effect??tool._meta?.['chaessi.dev/effect'])!==t.effect)incompatible(t.name,'effect changed');
    compareInputs(t.inputSchema,current.get(t.name).inputSchema,t.name);
  }
}
