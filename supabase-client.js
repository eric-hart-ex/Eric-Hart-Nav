(() => {
  const SUPABASE_URL = 'https://ijzkwqdlkmgaaqrjxupc.supabase.co';
  const SUPABASE_KEY = 'sb_publishable_c_OUEvJqdLojmfBH0F_-9A_EPbidQWk';
  const client = window.supabase?.createClient(SUPABASE_URL, SUPABASE_KEY);
  const flatten = root => { const rows=[]; const walk=(node,parentId=null,order=0)=>{ if(node.id!=='root') rows.push({id:node.id,parent_id:parentId,title:node.title,url:node.url||null,item_type:node.url?'bookmark':'folder',sort_order:order}); (node.children||[]).forEach((child,i)=>walk(child,node.id==='root'?null:node.id,i)); }; walk(root); return rows; };
  const inflate = rows => { const root={id:'root',title:'Eric-Hart WorkSpace',children:[]}, map={root}; rows.forEach(row=>map[row.id]={id:row.id,title:row.title,url:row.url||undefined,children:row.item_type==='folder'?[]:undefined}); rows.sort((a,b)=>a.sort_order-b.sort_order).forEach(row=>(map[row.parent_id||'root'].children ||= []).push(map[row.id])); return root; };
  window.bookmarkApi = {
    available:!!client,
    async load(){ if(!client)return null; const {data,error}=await client.from('bookmarks').select('*').order('sort_order'); if(error||!data?.length)return null; return inflate(data); },
    async replaceTree(root){ if(!client)throw new Error('Supabase 未连接'); const rows=flatten(root); const {data:existing,error:readError}=await client.from('bookmarks').select('id'); if(readError)throw readError; const ids=new Set(rows.map(r=>r.id)); const removed=(existing||[]).map(r=>r.id).filter(id=>!ids.has(id)); if(removed.length){const {error}=await client.from('bookmarks').delete().in('id',removed);if(error)throw error;} if(rows.length){const {error}=await client.from('bookmarks').upsert(rows,{onConflict:'id'});if(error)throw error;} },
    async getSession(){ if(!client)return null; const {data}=await client.auth.getSession(); return data.session; },
    async signIn(email,password){ if(!client)throw new Error('Supabase 未连接'); return client.auth.signInWithPassword({email,password}); },
    async updatePassword(password){ if(!client)throw new Error('Supabase 未连接'); return client.auth.updateUser({password}); },
    async signOut(){ if(client)return client.auth.signOut(); },
    onAuthStateChange(callback){ return client?.auth.onAuthStateChange(callback); }
  };
})();
