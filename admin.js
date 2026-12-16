(() => {
  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const recoveryMode = new URLSearchParams(location.hash.slice(1)).get('type') === 'recovery';
  const gate = document.createElement('section');
  gate.id = 'auth-gate'; gate.className = 'auth-gate';
  gate.innerHTML = recoveryMode
    ? '<form id="login-form" class="login-card"><span class="eyebrow">ERIC-HART WORKSPACE</span><h1>设置新密码</h1><p>请输入新的 CMS 登录密码。</p><label>新密码<input id="login-password" type="password" minlength="6" required></label><label>确认密码<input id="login-password-confirm" type="password" minlength="6" required></label><button class="button primary" type="submit">保存新密码</button><span id="login-status" class="login-status"></span></form>'
    : '<form id="login-form" class="login-card"><span class="eyebrow">ERIC-HART WORKSPACE</span><h1>CMS 登录</h1><p>登录后管理并同步你的书签。</p><label>邮箱<input id="login-email" type="email" autocomplete="email" required></label><label>密码<input id="login-password" type="password" autocomplete="current-password" required></label><button class="button primary" type="submit">登录 Supabase</button><span id="login-status" class="login-status"></span></form>';
  document.body.prepend(gate);
  const style = document.createElement('style');
  style.textContent = '.auth-gate{position:fixed;inset:0;z-index:10;display:grid;place-items:center;padding:20px;background:rgba(3,10,20,.82);backdrop-filter:blur(16px)}.auth-gate.hidden{display:none}.login-card{width:min(420px,100%);display:grid;gap:14px;padding:30px;border:1px solid rgba(255,255,255,.18);border-radius:24px;background:rgba(13,27,48,.94);box-shadow:0 20px 70px rgba(0,0,0,.4)}.login-card h1{margin:4px 0 0}.login-card p{margin:0 0 8px}.login-card label{display:grid;gap:7px;color:#aebbd0}.login-card input{border:1px solid rgba(255,255,255,.16);border-radius:11px;background:rgba(0,0,0,.2);color:#fff;padding:12px 13px;font:inherit}.login-status{min-height:20px;color:#ffb5c3;font-size:13px}.folder-row{display:flex;align-items:center;gap:4px}.folder-row .folder{flex:1}.folder-delete{border:0;background:transparent;color:#ffb5c3;border-radius:8px;padding:6px 8px;cursor:pointer;font-size:16px}.folder-delete:hover{background:rgba(255,181,195,.15)}.bookmark.dragging{opacity:.35;outline:2px solid #a89cff}.bookmark.drop-target{outline:2px dashed #7d68f2;transform:scale(1.02)}';
  document.head.append(style);

  let root = {id:'root',title:'Eric-Hart WorkSpace',children:[]};
  let selected = null, editing = null, session = null, draggedId = null, longPressTimer = null, touchDragging = false;
  const pendingDeletes = new Set();
  const uid = () => `cms-${Date.now()}-${Math.random().toString(36).slice(2,8)}`;
  const allFolders = n => [n,...(n.children||[]).filter(x=>x.children).flatMap(allFolders)];
  const subtreeIds = n => [n.id,...(n.children||[]).flatMap(subtreeIds)];
  const folderCount = f => (f.children||[]).filter(x=>x.url).length;
  const setStatus = s => $('status').textContent = s;
  const setAuth = value => { session=value; gate.classList.toggle('hidden',!!value); };
  const restore = () => { try { const saved=localStorage.getItem('eric-hart-bookmarks-draft'); if(saved){root=JSON.parse(saved);return true;} } catch {} return false; };
  const persist = async () => {
    localStorage.setItem('eric-hart-bookmarks-draft', JSON.stringify(root));
    if(!session){setStatus('已保存到本机，请先登录后同步');return false;}
    try { await window.bookmarkApi.replaceTree(root,[...pendingDeletes]); pendingDeletes.clear(); setStatus('已保存并实时同步到 Supabase'); return true; }
    catch(err){ setStatus(`云端同步失败：${err.message||'请检查登录状态和 RLS 策略'}`); return false; }
  };
  const syncDraft = async () => { if(!session){setStatus('请先登录 CMS');return;} await persist(); };
  const drawFolders = () => {
    const folderRows = (folder, depth = 0) => [{folder, depth}, ...(folder.children || []).filter(n => n.children).flatMap(n => folderRows(n, depth + 1))];
    $('folder-tree').innerHTML = folderRows(root).map(({folder:f,depth})=>`<div class="folder-row" style="padding-inline-start:${Math.min(depth, 7) * 12}px"><button class="folder ${selected?.id===f.id?'active':''}" data-id="${f.id}">▣ ${esc(f.title)}<small>${folderCount(f)}</small></button>${f.id==='root'?'':`<button class="folder-delete" data-delete-folder="${f.id}" title="删除分类及其内容">×</button>`}</div>`).join('');
    $('folder-tree').querySelectorAll('[data-id]').forEach(b=>b.onclick=()=>{selected=allFolders(root).find(f=>f.id===b.dataset.id);draw();});
    $('folder-tree').querySelectorAll('[data-delete-folder]').forEach(b=>b.onclick=async()=>{const folder=allFolders(root).find(f=>f.id===b.dataset.deleteFolder);if(!folder)return;if(!confirm(`确定删除分类“${folder.title}”及其全部内容吗？`))return;subtreeIds(folder).forEach(id=>pendingDeletes.add(id));const parent=allFolders(root).find(f=>(f.children||[]).some(x=>x.id===folder.id));if(parent)parent.children=parent.children.filter(x=>x.id!==folder.id);selected=parent||root;await persist();draw();});
  };
  const reorder = async (fromId,toId) => {
    if(!selected || fromId===toId)return;
    const from=selected.children.findIndex(x=>x.id===fromId), to=selected.children.findIndex(x=>x.id===toId);
    if(from<0||to<0)return;
    const [item]=selected.children.splice(from,1); selected.children.splice(to,0,item); await persist(); draw();
  };
  const bindReorder = () => {
    const list=$('bookmark-list');
    list.querySelectorAll('[data-reorder]').forEach(card=>{
      card.ondragstart=e=>{draggedId=card.dataset.reorder;card.classList.add('dragging');e.dataTransfer.effectAllowed='move';};
      card.ondragend=()=>{draggedId=null;card.classList.remove('dragging');list.querySelectorAll('.drop-target').forEach(x=>x.classList.remove('drop-target'));};
      card.ondragover=e=>{e.preventDefault();card.classList.add('drop-target');};
      card.ondragleave=()=>card.classList.remove('drop-target');
      card.ondrop=async e=>{e.preventDefault();card.classList.remove('drop-target');await reorder(draggedId,card.dataset.reorder);};
      card.ontouchstart=e=>{const touch=e.touches[0];longPressTimer=setTimeout(()=>{touchDragging=true;draggedId=card.dataset.reorder;card.classList.add('dragging');},450);card._touch=touch;};
      card.ontouchmove=e=>{if(!touchDragging){clearTimeout(longPressTimer);return;}e.preventDefault();const t=e.touches[0],target=document.elementFromPoint(t.clientX,t.clientY)?.closest('[data-reorder]');list.querySelectorAll('.drop-target').forEach(x=>x.classList.remove('drop-target'));if(target&&target!==card)target.classList.add('drop-target');};
      card.ontouchend=async e=>{clearTimeout(longPressTimer);if(touchDragging){const t=e.changedTouches[0],target=document.elementFromPoint(t.clientX,t.clientY)?.closest('[data-reorder]');if(target&&target!==card)await reorder(draggedId,target.dataset.reorder);card.classList.remove('dragging');list.querySelectorAll('.drop-target').forEach(x=>x.classList.remove('drop-target'));}touchDragging=false;draggedId=null;};
    });
  };
  const openEditor = item => { editing=item||{id:uid(),title:'',url:'',folderId:selected?.id}; $('editor-title').textContent=item?'编辑书签':'新建书签'; $('field-title').value=editing.title; $('field-url').value=editing.url; $('field-folder').innerHTML=allFolders(root).map(f=>`<option value="${f.id}" ${f.id===(editing.folderId||selected?.id)?'selected':''}>${esc(f.title)}</option>`).join(''); $('editor').showModal(); };
  const drawList = () => { const q=$('search').value.toLowerCase(); const items=(selected?.children||[]).filter(x=>x.url&&(`${x.title} ${x.url} ${selected.title}`).toLowerCase().includes(q)); $('folder-title').textContent=selected?.title||'请选择分类'; $('count').textContent=`${items.length} 个书签`; $('bookmark-list').innerHTML=items.map(x=>`<article class="bookmark" draggable="true" data-reorder="${x.id}"><h3>${esc(x.title)}</h3><p>${esc(x.url)}</p><div class="item-actions"><button class="button" data-edit="${x.id}">编辑</button><button class="button danger" data-delete="${x.id}">删除</button></div></article>`).join('')||'<div class="empty">此分类暂无书签，点击“新建书签”开始整理。</div>'; $('bookmark-list').querySelectorAll('[data-edit]').forEach(b=>b.onclick=()=>openEditor(selected.children.find(x=>x.id===b.dataset.edit))); $('bookmark-list').querySelectorAll('[data-delete]').forEach(b=>b.onclick=async()=>{if(confirm('确定删除这个书签吗？')){pendingDeletes.add(b.dataset.delete);selected.children=selected.children.filter(x=>x.id!==b.dataset.delete);await persist();draw();}}); bindReorder(); };
  const draw = () => {drawFolders();drawList();};
  const loadCurrent = async () => { try { const cloud=await window.bookmarkApi.load(); if(cloud)root=cloud; else restore(); selected=allFolders(root)[0]||root; draw(); setStatus(cloud?'已读取 Supabase 数据':'云端暂无数据，已载入本机草稿，请点击“同步本机草稿”'); } catch(err){setStatus(`读取云端失败：${err.message||'请检查网络和 RLS'}`);} };
  const syncButton=document.createElement('button'); syncButton.id='sync-draft'; syncButton.className='button'; syncButton.textContent='同步本机草稿'; syncButton.onclick=syncDraft; document.querySelector('.toolbar').append(syncButton);
  $('save-item').onclick=async e=>{e.preventDefault();const folder=allFolders(root).find(f=>f.id===$('field-folder').value);if(!folder)return;const old=allFolders(root).find(f=>(f.children||[]).some(x=>x.id===editing.id));if(old)old.children=old.children.filter(x=>x.id!==editing.id);const item={id:editing.id,title:$('field-title').value.trim(),url:$('field-url').value.trim()};folder.children=folder.children||[];folder.children.push(item);selected=folder;$('editor').close();await persist();draw();};
  $('add-bookmark').onclick=()=>selected?openEditor():setStatus('请先选择分类'); $('search').oninput=drawList; $('load-current').onclick=loadCurrent;
  $('add-folder').onclick=async()=>{const title=prompt('请输入分类名称');if(!title)return;const parent=selected||root;parent.children=parent.children||[];parent.children.push({id:uid(),title,children:[]});selected=parent.children.at(-1);await persist();draw();};
  $('file-input').onchange=e=>{const file=e.target.files[0];if(!file)return;const reader=new FileReader();reader.onload=async()=>{try{if(file.name.toLowerCase().endsWith('.json'))root=JSON.parse(reader.result);else{const doc=new DOMParser().parseFromString(reader.result,'text/html');const parse=(dl,parent)=>{[...dl.children].forEach(el=>{if(el.tagName==='DT'){const h=el.querySelector(':scope > H3');if(h){const f={id:uid(),title:h.textContent.trim(),children:[]};parent.children.push(f);const next=el.querySelector(':scope > DL');if(next)parse(next,f);}else{const a=el.querySelector(':scope > A');if(a)parent.children.push({id:uid(),title:a.textContent.trim(),url:a.href});}}});};root={id:'root',title:'Eric-Hart WorkSpace',children:[]};const first=doc.querySelector('DL');if(first)parse(first,root);}selected=allFolders(root)[0]||root;await persist();draw();}catch{setStatus('导入失败，请检查文件格式');}};reader.readAsText(file);};
  const overwriteInput = $('overwrite-file');
  const downloadBackup = (tree, name) => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(tree,null,2)], {type:'application/json'}));
    const a = document.createElement('a'); a.href = url; a.download = name;
    document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const validatedTree = raw => {
    if (!raw || raw.id !== 'root' || !Array.isArray(raw.children)) throw new Error('请选择导出的书签 JSON');
    const ids = new Set(); let count = 0;
    const clean = (n, depth) => {
      if (!n || depth > 20 || typeof n.id !== 'string' || !/^[a-zA-Z0-9_-]{1,128}$/.test(n.id) || ids.has(n.id) ||
          typeof n.title !== 'string' || !n.title.trim()) throw new Error('文件中有无效或重复的目录/书签');
      ids.add(n.id);
      if (Array.isArray(n.children) && !n.url) return {id:n.id,title:n.title,children:n.children.map(x=>clean(x,depth+1))};
      if (typeof n.url !== 'string' || n.children != null || !/^https?:\/\//i.test(n.url)) throw new Error('仅允许有效的 HTTP(S) 书签');
      const url = new URL(n.url);
      if (url.username || url.password) throw new Error('文件有带登录信息的网址');
      count++; return {id:n.id,title:n.title,url:n.url};
    };
    const tree = clean(raw, 0);
    if (!count || ids.size > 1000) throw new Error('书签为空或超过本次导入上限');
    return {tree,count,folders:ids.size-count-1};
  };
  overwriteInput.onchange = async () => {
    const file = overwriteInput.files[0]; if (!file) return;
    if (!session) { overwriteInput.value=''; setStatus('请先登录 CMS'); return; }
    const controls = [...document.querySelectorAll('main button, main input')];
    controls.forEach(el=>el.disabled=true);
    try {
      if (file.size > 2_000_000) throw new Error('文件过大');
      const next = validatedTree(JSON.parse(await file.text()));
      if (!confirm(`将用 ${next.count} 条书签、${next.folders} 个目录替换全部线上书签。旧书签会先生成备份，确认继续？`)) return;
      setStatus('正在备份并覆盖云端书签…');
      const installed = await window.bookmarkApi.overwriteTree(next.tree, oldTree => {
        const name = 'bookmarks-backup-' + new Date().toISOString().replace(/[:.]/g,'-') + '.json';
        localStorage.setItem('eric-hart-bookmarks-overwrite-backup', JSON.stringify(oldTree));
        downloadBackup(oldTree,name);
      });
      root=installed; selected=root; pendingDeletes.clear();
      localStorage.setItem('eric-hart-bookmarks-draft',JSON.stringify(root));
      draw(); setStatus(`覆盖成功：${next.count} 条书签，${next.folders} 个目录，已核对云端`);
    } catch (err) {
      setStatus('未确认覆盖成功：' + (err.message || '请读取当前数据核对'));
    } finally {
      controls.forEach(el=>el.disabled=false);
      overwriteInput.value='';
    }
  };
  $('export-data').onclick=()=>{const blob=new Blob([JSON.stringify(root,null,2)],{type:'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='bookmarks.json';a.click();URL.revokeObjectURL(a.href);setStatus('已导出 bookmarks.json');};
  $('login-form').onsubmit=async e=>{e.preventDefault();$('login-status').textContent=recoveryMode?'保存中…':'登录中…';try{if(recoveryMode){if($('login-password').value!==$('login-password-confirm').value)throw new Error('两次输入的密码不一致');const r=await window.bookmarkApi.updatePassword($('login-password').value);if(r.error)throw r.error;history.replaceState(null,'',location.pathname);setAuth(await window.bookmarkApi.getSession());$('login-status').textContent='密码已更新';}else{const r=await window.bookmarkApi.signIn($('login-email').value.trim(),$('login-password').value);if(r.error)throw r.error;setAuth({user:r.data.user});$('login-password').value='';$('login-status').textContent='';await loadCurrent();}}catch(err){$('login-status').textContent=err.message||'操作失败，请稍后重试';}};
  (async()=>{session=await window.bookmarkApi.getSession();setAuth(session);if(session)await loadCurrent();else{restore();selected=allFolders(root)[0]||root;draw();setStatus('请登录后同步云端');}})();
})();

