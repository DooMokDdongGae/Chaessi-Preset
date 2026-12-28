// Imported first by the packaged review server only. No fallback to an account,
// environment file, live provider, or HTTP redirect outside the local process.
import path from 'node:path';
const env=process.env;
if(env.CHAESSI_NEXT_REVIEW!=='1'||!path.isAbsolute(env.CHAESSI_PRIVATE_TEST_PROFILE||'')||
   env.CHAESSI_USER_DATA_DIR!==env.CHAESSI_PRIVATE_TEST_PROFILE)throw Error('Start the isolated review desktop first.');
for(const key of ['NAI_ACCESS_TOKEN','NOVELAI_TOKEN','OPENAI_API_KEY','GEMINI_API_KEY'])delete env[key];
const localFetch=globalThis.fetch;
globalThis.fetch=async function reviewFetch(input,init){
  const url=new URL(input?.url??input);
  if(url.protocol!=='http:' || url.hostname!=='127.0.0.1') throw Error('External requests are disabled in this review build.');
  return localFetch(input,{...init,redirect:'error'});
};
