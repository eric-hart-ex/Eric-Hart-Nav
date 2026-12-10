(() => {
  const state = { root: null, folder: null, query: '', expanded: new Set() };
  const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const folders = node => [node, ...(node.children || []).filter(c => c.children).flatMap(folders)];
  const firstFolder = node => node.children?.find(c => c.children) || node;
  const icon = url => `https://www.google.com/s2/favicons?domain=${encodeURIComponent(new URL(url).hostname)}&sz=64`;
  const renderBranch = (nodes, depth = 0) => nodes.map(node => {
    if (!node.children) return '';
    const open = state.expanded.has(node.id) || depth === 0;
    const active = state.folder?.id === node.id;
    return `<div class="tree-branch"><button class="bookmark-folder-item ${active ? 'is-active' : ''}" style="--depth:${depth}" data-folder="${node.id}"><span class="tree-chevron ${open ? 'is-open' : ''}">›</span><span class="tree-folder-icon">${depth === 0 ? '✦' : '▣'}</span><span class="truncate">${esc(node.title)}</span><span class="tree-count">${(node.children || []).filter(c => c.url).length || ''}</span></button>${open ? `<div class="tree-children">${renderBranch(node.children || [], depth + 1)}</div>` : ''}</div>`;
  }).join('');
  const renderTree = () => { const el = document.getElementById('bookmark-tree'); el.innerHTML = renderBranch(state.root.children || []); el.querySelectorAll('[data-folder]').forEach(btn => btn.onclick = () => { const folder = folders(state.root).find(f => f.id === btn.dataset.folder); state.folder = folder; state.expanded.add(folder.id); render(); }); };
  const renderCards = () => { const el = document.getElementById('bookmark-sites'); const q = state.query.toLowerCase(); const results = q ? folders(state.root).flatMap(f => (f.children || []).filter(c => c.url && `${c.title} ${c.url} ${f.title}`.toLowerCase().includes(q)).map(c => ({ ...c, folder: f.title }))) : (state.folder.children || []).filter(c => c.url).map(c => ({ ...c, folder: state.folder.title })); el.innerHTML = `<div class="section-heading"><div><div class="eyebrow">ERIC-HART WORKSPACE</div><h1>${esc(q ? '搜索结果' : state.folder.title)}</h1><p>${results.length} 个公开书签 · 多级导航工作区</p></div><div class="result-pill">${results.length}<span> LINKS</span></div></div><div class="bookmark-grid">${results.map(c => `<a href="${esc(c.url)}" target="_blank" rel="noopener noreferrer" class="bookmark-card"><div class="card-glow"></div><div class="card-top"><img src="${icon(c.url)}" alt=""><span class="card-arrow">↗</span></div><h2>${esc(c.title)}</h2><p class="card-domain">${esc(new URL(c.url).hostname)}</p><p class="card-folder">${esc(c.folder)}</p></a>`).join('')}</div>`; };
  const render = () => { renderTree(); renderCards(); };
  document.addEventListener('DOMContentLoaded', async () => { document.getElementById('ai-search-btn')?.remove(); document.getElementById('ai-settings-modal')?.remove(); const res = await fetch('data/bookmarks.json'); state.root = await res.json(); state.folder = firstFolder(state.root); state.expanded.add(state.folder.id); render(); const search = document.getElementById('search-input'); search.placeholder = '搜索公开书签…'; search.oninput = e => { state.query = e.target.value; renderCards(); }; });
})();
