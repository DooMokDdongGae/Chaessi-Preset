import {manualLanguages,readManual} from '../ui/manual-query.js';
export {readManual};

const string = {type:'string'};
const language = {type:'string',enum:[...manualLanguages]};
const list = items => ({type:'array',items});
const object = (properties,required = Object.keys(properties)) =>
  ({type:'object',properties,required,additionalProperties:false});

const chapter = object({
  id:string,title:string,image:{anyOf:[string,{type:'null'}]},image_ids:list(string),
  body:{type:'array',minItems:4,maxItems:4,items:{anyOf:[string,list(string)]}},
  images:list(object({id:string,caption:string})),
  table:list(list(string)),request:string,links:list(list(string)),config:string,example:string
},['id','title','image','image_ids']);

export const actions = [{
  name:'manual',
  description:'Read the bundled guide. Supply language alone for chapter titles and image IDs, or add a chapter ID for its text, steps, notes, captions and examples. No network or account access.',
  version:'1',effect:'read',models:['*'],scope:'shared',undo:false,approval:'none',
  conditions:'The bundled guide must match the running app version.',
  inputSchema:object({language,chapter:{type:'string',minLength:1,description:'ID returned by the table of contents.'}},['language']),
  outputSchema:object({version:string,manual_version:string,app_version:string,
    languages:list(language),language,chapters:list(chapter)}),
  execute:readManual
}];
