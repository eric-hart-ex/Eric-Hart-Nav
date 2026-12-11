(() => {
  const state = { root: null, folder: null, query: '', expanded: new Set() };
  const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const folders = node => [node, ...(node.children || []).filter(c => c.children).flatMap(folders)];
  const firstFolder = node => node.children?.find(c => c.children) || node;
  const icon = url => `https://www.google.com/s2/favicons?domain=${encodeURIComponent(new URL(url).hostname)}&sz=64`;
  const renderBranch = (nodes, depth = 0) => nodes.map(node => {
    if (!node.children) return '';
    const open = state.expanded.has(node.id);
    const active = state.folder?.id === node.id;
    return `<div class="tree-branch"><button class="bookmark-folder-item ${active ? 'is-active' : ''}" style="--depth:${depth}" data-folder="${node.id}"><span class="tree-chevron ${open ? 'is-open' : ''}">›</span><span class="tree-folder-icon">${depth === 0 ? '✦' : '▣'}</span><span class="truncate">${esc(node.title)}</span><span class="tree-count">${(node.children || []).filter(c => c.url).length || ''}</span></button>${open ? `<div class="tree-children">${renderBranch(node.children || [], depth + 1)}</div>` : ''}</div>`;
  }).join('');
  const renderTree = () => { const el = document.getElementById('bookmark-tree'); el.innerHTML = renderBranch(state.root.children || []); el.querySelectorAll('[data-folder]').forEach(btn => btn.onclick = () => { const folder = folders(state.root).find(f => f.id === btn.dataset.folder); const hasSubfolders = (folder.children || []).some(child => child.children); state.folder = folder; if (hasSubfolders) { if (state.expanded.has(folder.id)) state.expanded.delete(folder.id); else state.expanded.add(folder.id); } render(); }); };
  const renderCards = () => { const el = document.getElementById('bookmark-sites'); const q = state.query.toLowerCase(); const results = q ? folders(state.root).flatMap(f => (f.children || []).filter(c => c.url && `${c.title} ${c.url} ${f.title}`.toLowerCase().includes(q)).map(c => ({ ...c, folder: f.title }))) : (state.folder.children || []).filter(c => c.url).map(c => ({ ...c, folder: state.folder.title })); el.innerHTML = `<div class="section-heading"><div><div class="eyebrow">ERIC-HART WORKSPACE</div><h1>${esc(q ? '搜索结果' : state.folder.title)}</h1><p>${results.length} 个公开书签 · 多级导航工作区</p></div><div class="result-pill">${results.length}<span> LINKS</span></div></div><div class="bookmark-grid">${results.map(c => `<a href="${esc(c.url)}" target="_blank" rel="noopener noreferrer" class="bookmark-card"><div class="card-glow"></div><div class="card-top"><img src="${icon(c.url)}" alt=""><span class="card-arrow">↗</span></div><h2>${esc(c.title)}</h2><p class="card-domain">${esc(new URL(c.url).hostname)}</p><p class="card-folder">${esc(c.folder)}</p></a>`).join('')}</div>`; };
  const bind3d = () => {
    const stage = document.querySelector('#bookmark-sites');
    if (!stage || stage.dataset.motionBound) return;
    stage.dataset.motionBound = 'true';
    stage.addEventListener('pointermove', event => {
      stage.querySelectorAll('.bookmark-card').forEach(card => {
        const box = card.getBoundingClientRect();
        const x = (event.clientX - box.left) / box.width - .5;
        const y = (event.clientY - box.top) / box.height - .5;
        if (Math.abs(x) < .8 && Math.abs(y) < .8) {
          card.style.setProperty('--rx', `${(-y * 7).toFixed(2)}deg`);
          card.style.setProperty('--ry', `${(x * 9).toFixed(2)}deg`);
        }
      });
    });
    stage.addEventListener('pointerleave', () => stage.querySelectorAll('.bookmark-card').forEach(card => { card.style.setProperty('--rx', '0deg'); card.style.setProperty('--ry', '0deg'); }));
  };
  const render = () => { renderTree(); renderCards(); bind3d(); };
  const previewData = { id: 'preview-root', title: 'Eric-Hart WorkSpace', children: [
    { id: 'preview-ai', title: 'AI 与自动化', children: [
      { id: 'preview-chatgpt', title: 'ChatGPT', url: 'https://chatgpt.com/' },
      { id: 'preview-gemini', title: 'Google Gemini', url: 'https://gemini.google.com/' },
      { id: 'preview-n8n', title: 'n8n Workflow Automation', url: 'https://n8n.io/' }
    ] },
    { id: 'preview-design', title: '设计素材', children: [
      { id: 'preview-figma', title: 'Figma', url: 'https://www.figma.com/' },
      { id: 'preview-canva', title: 'Canva', url: 'https://www.canva.com/' }
    ] },
    { id: 'preview-open', title: '我的公开项目', children: [
      { id: 'preview-github', title: 'GitHub', url: 'https://github.com/' },
      { id: 'preview-pages', title: 'GitHub Pages', url: 'https://pages.github.com/' }
    ] }
  ] };
  document.addEventListener('DOMContentLoaded', async () => {
    const mobileMenu = document.createElement('button');
    mobileMenu.className = 'mobile-menu-toggle';
    mobileMenu.type = 'button';
    mobileMenu.setAttribute('aria-label', '打开书签分类');
    mobileMenu.innerHTML = '☰';
    document.body.appendChild(mobileMenu);
    mobileMenu.addEventListener('click', () => document.body.classList.toggle('sidebar-open'));
    document.querySelector('.container>aside')?.addEventListener('click', event => { if (event.target.closest('[data-folder]')) document.body.classList.remove('sidebar-open'); });
    const cmsLink = document.createElement('a');
    cmsLink.href = 'admin.html'; cmsLink.className = 'cms-link'; cmsLink.textContent = 'CMS'; cmsLink.title = '打开书签内容管理中心';
    document.querySelector('main>header>div')?.appendChild(cmsLink);
    document.getElementById('ai-search-btn')?.remove();
    document.getElementById('ai-settings-btn')?.remove();
    document.getElementById('ai-settings-modal')?.remove();
    const themeButton = document.getElementById('theme-toggle');
    const setTheme = theme => {
      document.documentElement.classList.toggle('dark', theme === 'dark');
      localStorage.setItem('color-theme', theme);
      document.getElementById('theme-toggle-light-icon')?.classList.toggle('hidden', theme === 'dark');
      document.getElementById('theme-toggle-dark-icon')?.classList.toggle('hidden', theme !== 'dark');
    };
    setTheme(localStorage.getItem('color-theme') || 'light');
    themeButton?.addEventListener('click', () => setTheme(document.documentElement.classList.contains('dark') ? 'light' : 'dark'));
    try { state.root = await window.bookmarkApi?.load(); if (!state.root) { const res = await fetch('data/bookmarks.json'); if (!res.ok) throw new Error('bookmark data unavailable'); state.root = await res.json(); } }
    catch { state.root = previewData; document.body.classList.add('preview-mode'); }
    state.folder = firstFolder(state.root); state.expanded.add(state.folder.id); render();
    const search = document.getElementById('search-input'); search.placeholder = '搜索公开书签…'; search.oninput = e => { state.query = e.target.value; renderCards(); };
  });
})();
