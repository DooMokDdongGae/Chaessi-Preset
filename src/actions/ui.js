// UI events and direct MCP calls share the same server-side definition.
// The caller cannot supply an actor, approval, endpoint or connection scope.
export async function runAction(name,args={}){
  const response=await fetch('/api/actions',{
    method:'POST',redirect:'error',credentials:'same-origin',
    headers:{'content-type':'application/json','x-chaessi-action':'1'},
    body:JSON.stringify({name,args}),
  });
  const reply=await response.json();
  if(!response.ok||!reply.ok){
    const error=new Error(reply.error?.message||'Action failed.');
    error.type=reply.error?.type||'operation_failed';
    throw error;
  }
  return reply.result;
}
