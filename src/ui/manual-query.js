import {manualChapters} from './manual-content.js';
import {APP_VERSION} from '../state/build-version.js';

export const manualLanguages = Object.freeze(['ko', 'en', 'ja']);

function failure(statusCode, type, message) {
  return Object.assign(new Error(message), {statusCode,type,publicMessage:message});
}

// Only trusted chapter keys can select data. Do not expose disk paths or fetch images.
export function readManual(args, ctx = {}) {
  if (!args || typeof args !== 'object' || Array.isArray(args) ||
      !Object.hasOwn(args,'language') || !manualLanguages.includes(args.language) ||
      Object.keys(args).some(k => k !== 'language' && k !== 'chapter') ||
      (Object.hasOwn(args,'chapter') && (typeof args.chapter !== 'string' || !args.chapter))) {
    throw failure(400,'invalid_arguments','Specify language (ko, en or ja) and optionally a chapter ID.');
  }
  const {language, chapter} = args;
  if (ctx.version && ctx.version !== APP_VERSION) {
    throw failure(409,'manual_version_mismatch','The guide and the running app have different versions. Reconnect to the updated app.');
  }
  const selected = chapter ? manualChapters.filter(c => c.id === chapter) : manualChapters;
  if (!selected.length) throw failure(404,'not_found','No such guide chapter. Read the contents without a chapter ID.');
  const chapters = selected.map(c => {
    const body = c[language];
    const image = c.imageFile || c.image || null;
    const images = image ? [{id:image,caption:c.imageNote?.[language] || body[0]}] : [];
    for (const i of c.illustrations || []) images.push({id:i.screenshot || i.file,caption:i.caption[language]});
    const result = {id:c.id,title:body[0],image,image_ids:images.map(i=>i.id)};
    if (!chapter) return result;
    Object.assign(result,{body:structuredClone(body),images});
    for (const field of ['table','request','links']) {
      if (c[field]?.[language]) result[field] = structuredClone(c[field][language]);
    }
    if (c.config) result.config=c.config;
    if (c.id==='wildcards') result.example=wildcardExample;
    return result;
  });
  return {version:APP_VERSION,manual_version:APP_VERSION,app_version:APP_VERSION,
    languages:[...manualLanguages],language,chapters};
}

export const wildcardExample = 'white shirt\nblack shirt\nblue shirt\n\n__tops__ → blue shirt';
