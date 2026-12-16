(() => {
  const SUPABASE_URL = 'https://ijzkwqdlkmgaaqrjxupc.supabase.co';
  const SUPABASE_KEY = 'sb_publishable_c_OUEvJqdLojmfBH0F_-9A_EPbidQWk';
  const client = window.supabase?.createClient(SUPABASE_URL, SUPABASE_KEY);
  const flatten = root => { const rows=[]; const walk=(node,parentId=null,order=0)=>{ if(node.id!=='root') rows.push({id:node.id,parent_id:parentId,title:node.title,url:node.url||null,item_type:node.url?'bookmark':'folder',sort_order:order}); (node.children||[]).forEach((child,i)=>walk(child,node.id==='root'?null:node.id,i)); }; walk(root); return rows; };
  const inflate = rows => { const root={id:'root',title:'Eric-Hart WorkSpace',children:[]}, map={root}; rows.forEach(row=>map[row.id]={id:row.id,title:row.title,url:row.url||undefined,children:row.item_type==='folder'?[]:undefined}); rows.sort((a,b)=>a.sort_order-b.sort_order).forEach(row=>(map[row.parent_id||'root'].children ||= []).push(map[row.id])); return root; };
  const readRows = async () => {
    const rows=[];
    for(let start=0; ;start+=250) {
      const {data,error}=await client.from('bookmarks').select('id,parent_id,title,url,item_type,sort_order').order('id').range(start,start+249);
      if(error || !Array.isArray(data)) throw new Error('无法完整读取云端，未继续操作');
      rows.push(...data);
      if(data.length<250)return rows;
    }
  };
  const sameRow = (a,b) => !!a && ['id','parent_id','title','url','item_type','sort_order'].every(k=>a[k]===b[k]);
  window.bookmarkApi = {
    available:!!client,
    async load(){ if(!client)return null; const {data,error}=await client.from('bookmarks').select('*').order('sort_order'); if(error||!data?.length)return null; return inflate(data); },
    async replaceTree(root,removedIds=[]){ if(!client)throw new Error('Supabase 未连接'); const rows=flatten(root); if(removedIds.length){const {error}=await client.from('bookmarks').delete().in('id',removedIds);if(error)throw error;} if(rows.length){const {error}=await client.from('bookmarks').upsert(rows,{onConflict:'id'});if(error)throw error;} },
    async overwriteTree(root, backup){
      if(!client || !(await this.getSession()))throw new Error('请先登录 CMS');
      const old=await readRows(), next=flatten(root);
      if(!next.length || typeof backup!=='function')throw new Error('空文件或缺少备份，未覆盖');
      const keep=new Set(next.map(r=>r.id));
      await backup(inflate(old));
      const {error:upsertError}=await client.from('bookmarks').upsert(next,{onConflict:'id'});
      if(upsertError)throw new Error('新书签未写入，未清理旧条目');
      const staged=new Map((await readRows()).map(r=>[r.id,r]));
      if(!next.every(row=>sameRow(staged.get(row.id),row)))throw new Error('新数据核对失败，未清理旧条目');
      const stale=old.map(r=>r.id).filter(id=>!keep.has(id));
      for(let i=0;i<stale.length;i+=50){
        const {error}=await client.from('bookmarks').delete().in('id',stale.slice(i,i+50));
        if(error)throw new Error('新书签已写入，但清理旧条目失败。请读取当前数据，旧数据已备份');
      }
      const applied=await readRows(), byId=new Map(applied.map(r=>[r.id,r]));
      if(applied.length!==next.length || !next.every(row=>sameRow(byId.get(row.id),row)))
        throw new Error('云端尚未完全匹配。请读取当前数据核对，旧数据已备份');
      return inflate(applied);
    },
    async getSession(){ if(!client)return null; const {data}=await client.auth.getSession(); return data.session; },
    async signIn(email,password){ if(!client)throw new Error('Supabase 未连接'); return client.auth.signInWithPassword({email,password}); },
    async updatePassword(password){ if(!client)throw new Error('Supabase 未连接'); return client.auth.updateUser({password}); },
    async signOut(){ if(client)return client.auth.signOut(); },
    onAuthStateChange(callback){ return client?.auth.onAuthStateChange(callback); }
  };
})();
