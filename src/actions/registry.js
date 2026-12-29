import {readdir} from 'node:fs/promises';
import {pathToFileURL,fileURLToPath} from 'node:url';
import {join,relative,sep} from 'node:path';
import {createHash} from 'node:crypto';
import {AjvJsonSchemaValidator} from '@modelcontextprotocol/sdk/validation/ajv';
import {storeError,assertNoSecretMaterial} from '../services/file-store-utils.js';

const validator=new AjvJsonSchemaValidator();
const effects=['read','online','write','delete','prepare','paid'];
const own=(s,k)=>Object.hasOwn(s,k);
const validText=s=>typeof s==='string'&&s.trim().length>0;
const reserved=new Set(['__proto__','prototype','constructor']);
function guard(value){
  if(!value||typeof value!=='object')return;
  for(const [k,v] of Object.entries(value)){
    if(reserved.has(k))throw storeError(400,'invalid_key','Reserved property name.');
    guard(v);
  }
}
function freeze(object){
  if(!object||typeof object!=='object'||Object.isFrozen(object))return object;
  Object.values(object).forEach(freeze);
  return Object.freeze(object);
}
function applyDefaults(schema,data){
  // Draft-7 tuples and discriminated unions are part of the original inputs.
  // Apply a variant's defaults only when that variant is unambiguous.
  if(schema&&data&&typeof data==='object'){
    for(const branch of schema.allOf??[])applyDefaults(branch,data);
    for(const alternatives of [schema.oneOf,schema.anyOf]){
      if(!alternatives)continue;
      const variants=alternatives.filter(v=>Object.entries(v.properties??{}).some(
        ([k,f])=>own(f,'const')&&own(data,k)&&data[k]===f.const));
      if(variants.length===1)applyDefaults(variants[0],data);
    }
  }
  if(!schema||!data||typeof data!=='object')return;
  if(Array.isArray(data)){data.forEach((item,i)=>applyDefaults(Array.isArray(schema.items)?schema.items[i]:schema.items,item));return;}
  for(const [key,field] of Object.entries(schema.properties||{})){
    if(!own(data,key)&&own(field,'default'))data[key]=structuredClone(field.default);
    if(own(data,key))applyDefaults(field,data[key]);
  }
}
function checkSchema(s,path,input){
  if(!s||s.type!=='object'||(input&&(!s.properties||s.additionalProperties!==false)))
    throw Error(path+' needs an explicit object schema'+(input?' with closed options':''));
  guard(s);
  function visit(schema,key){
    if(!schema||typeof schema!=='object'||Array.isArray(schema))throw Error(key+' invalid schema');
    if(own(schema,'default')&&!validator.getValidator(s.definitions?{...schema,definitions:s.definitions}:schema)(schema.default).valid)throw Error(key+' invalid default');
    if(schema.properties&&schema.required?.some(k=>!own(schema.properties||{},k)))throw Error(key+' missing required property');
    for(const [name,item] of Object.entries(schema.properties||{}))visit(item,key+'.'+name);
    if(Array.isArray(schema.items))schema.items.forEach((item,i)=>visit(item,key+'['+i+']'));
    else if(schema.items)visit(schema.items,key+'[]');
    for(const op of ['anyOf','allOf','oneOf'])schema[op]?.forEach(part=>visit(part,key+'.'+op));
  }
  visit(s,path);
  return validator.getValidator(s);
}

// Only explicitly named modules under src are entry points. No arbitrary export discovery.
export async function discover(root=fileURLToPath(new URL('../',import.meta.url)),domains=[]){
  const files=[];
  async function walk(dir){
    for(const entry of await readdir(dir,{withFileTypes:true})){
      const file=join(dir,entry.name);
      if(entry.isSymbolicLink())throw Error('Linked action source is not allowed');
      if(entry.isDirectory())await walk(file);
      else if(entry.isFile()&&entry.name.endsWith('.action.js'))files.push(file);
    }
  }
  await walk(root);
  const actions=[];
  let bridge;
  for(const file of files.sort()){
    const id=relative(root,file).split(sep).join('/');
    const mod=await import(pathToFileURL(file).href);
    if(id==='studio/bridge.action.js'){bridge=mod.buildActions;continue;}
    if(!Array.isArray(mod.actions)||!mod.actions.length)throw Error(id+' must export nonempty actions');
    for(const a of mod.actions)actions.push({...a,source:id});
  }
  if(bridge)for(const a of await bridge([...domains,...actions]))actions.push({...a,source:'studio/bridge.action.js'});
  return actions;
}

export function allowed(tool,access) {
  if(access===undefined)return true; // direct trusted application calls only
  if(!access||typeof access!=='object'||Array.isArray(access))return false;
  const {effects:grants,tools}=access;
  const permits=(list,value)=>Array.isArray(list)?list.includes(value):list instanceof Set&&list.has(value);
  if(!own(access,'effects')&&(!own(access,'tools')||tools==null))return false;
  const action=tool._meta['chaessi.dev/action'];
  if(access.readOnly&&(tool._meta['chaessi.dev/effect']!=='read'||
     (action.phase==='review'&&!access.grants?.review?.length)))return false;
  if(action.phase==='review'&&access.grants&&!access.grants.review?.length)return false;
  if(action.phase==='execute'&&access.grants&&!access.grants.execute?.length)return false;
  if(tools!=null&&action.requires?.some(name=>!permits(tools,name)))return false;
  return (!own(access,'effects')||permits(grants,tool._meta['chaessi.dev/effect']))&&
    (!own(access,'tools')||tools==null||permits(tools,tool.name));
}

export function makeRegistry(actions){
  const entries=new Map(),catalog=[];
  for(const definition of actions){
    const {name,description,version,effect,scope,models,conditions,approval,undo,source,execute}=definition;
    const fail=reason=>{throw Error('Invalid action '+name+': '+reason);};
    if(typeof name!=='string'||!/^[a-z][a-z0-9_]{0,63}$/.test(name)||reserved.has(name))fail('invalid ID');
    if(entries.has(name))fail('duplicate ID');
    if(typeof execute!=='function')fail('missing handler');
    if(definition.canRun!==undefined&&typeof definition.canRun!=='function')fail('invalid support check');
    if(definition.destructive!==undefined&&typeof definition.destructive!=='boolean')fail('invalid destructive flag');
    if(definition.serial!==undefined&&typeof definition.serial!=='boolean')fail('invalid scheduling policy');
    if(!validText(description)||!validText(version)||!validText(conditions)||!Array.isArray(models)||!models.length||!models.every(validText))fail('description, version, models or conditions');
    if(!effects.includes(effect)||!['actor','shared'].includes(scope)||typeof undo!=='boolean'||!['none','required'].includes(approval))fail('permission policy missing');
    if(effect==='paid'&&approval!=='none')fail('Image costs are covered by the requested scope');
    if(scope==='shared'&&['delete','write'].includes(effect)&&approval!=='required')fail('approval required');
    const studio=source==='studio/bridge.action.js';
    if(studio&&(!definition.legacy||!Array.isArray(definition.requires)||!definition.phase))fail('missing studio policy');
    if(effect==='paid'&&!['generation_submit','image_run'].includes(name)&&
        !(studio&&['execute_generate_image','execute_image_operation'].includes(name)))fail('unbound billing policy');
    const inputSchema=structuredClone(definition.inputSchema),outputSchema=structuredClone(definition.outputSchema);
    const input=checkSchema(inputSchema,name+'.input',true),output=checkSchema(outputSchema,name+'.output',false);
    const readOnlyHint=['read','online'].includes(effect);
    const external=['online','prepare','paid'].includes(effect);
    const annotations={readOnlyHint,destructiveHint:['delete','paid'].includes(effect)||definition.destructive===true,
      idempotentHint:readOnlyHint,openWorldHint:external};
    const policy={id:name,version,scope,models:[...models],conditions,approval,undo,external,
      cost:effect==='paid'?'possible':'none',source:source??'inline',errors:['invalid_arguments','permission_denied','unsupported_model',...(effect==='paid'?['cost_limit']:['approval_required']),'invalid_result','operation_failed']};
    if(studio){
      Object.assign(policy,{legacy:definition.legacy,phase:definition.phase,requires:[...definition.requires]});
      policy.errors.push('invalid_request','already_consumed','review_changed','expired','too_many_reviews');
    }
    const tool=freeze({name,description,inputSchema,outputSchema,annotations,
      _meta:{'chaessi.dev/effect':effect,'chaessi.dev/action':policy}});
    catalog.push(tool);
    entries.set(name,{tool,execute,canRun:definition.canRun,serial:definition.serial!==false,
      prepare(args){
        guard(args);
        const copy=structuredClone(args);
        applyDefaults(inputSchema,copy);
        const result=input(copy);
        if(!result.valid)throw storeError(400,'invalid_arguments',result.errorMessage);
        assertNoSecretMaterial(copy,'operation input');
        return copy;
      },
      result(value){
        if(value==null||typeof value!=='object'||Array.isArray(value))throw storeError(500,'invalid_result','Missing result for '+name);
        const wire=JSON.parse(JSON.stringify(value));
        guard(wire);
        if(!output(wire).valid)throw storeError(500,'invalid_result','Invalid result for '+name);
        assertNoSecretMaterial(wire,'operation output');
        return wire;
      },
    });
  }
  const contractVersion=createHash('sha256').update(JSON.stringify(catalog)).digest('hex');
  return Object.freeze({catalog:freeze(catalog),contractVersion,
    list:access=>catalog.filter(t=>allowed(t,access)&&(!access?.visibleTools||access.visibleTools.includes(t.name))),
    resolve(name,access){
      const entry=entries.get(name);
      if(!entry)throw storeError(400,'unknown_operation','Unknown operator or operation.');
      if(!allowed(entry.tool,access))throw storeError(403,'permission_denied','Operation not permitted for this connection.');
      return entry;
    }});
}
