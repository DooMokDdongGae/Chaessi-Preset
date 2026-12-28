// tools/list cursors are opaque. Keep the adapter's order across pages and
// reject loops or duplicate names rather than reporting a partial tool set.
export async function listAllTools(client) {
  const tools=[],names=new Set(),seen=new Set();
  let cursor;
  do {
    const page=await client.listTools(cursor===undefined?undefined:{cursor});
    if(!Array.isArray(page?.tools))throw Error('Invalid tools/list page');
    for(const tool of page.tools){
      if(typeof tool.name!=='string'||!tool.name||names.has(tool.name))throw Error('Invalid or duplicate tool name');
      names.add(tool.name);
      tools.push(tool);
    }
    cursor=page.nextCursor;
    if(cursor===undefined)break;
    if(typeof cursor!=='string'||!cursor||seen.has(cursor))throw Error('Invalid tools/list cursor');
    seen.add(cursor);
  }while(true);
  return tools;
}
