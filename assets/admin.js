(function () {
  const DATA_KEY = 'suliu_static_data_v1';
  const AUTH_KEY = 'suliu_static_auth_v1';
  const SESS_KEY = 'suliu_static_login_v1';
  const SYNC_KEY = 'suliu_git_sync_v1';
  const $ = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const clone = o => JSON.parse(JSON.stringify(o));
  const defaults = () => clone(window.SULIU_DATA || { site: {}, banner: {}, categories: [], apps: [] });
  const getAuth = () => { try { return JSON.parse(localStorage.getItem(AUTH_KEY)) || { username: '龙叔', password: 'baomso' }; } catch { return { username: '龙叔', password: 'baomso' }; } };
  const defaultSync = () => ({ owner: 'czcypc2025', repo: 'czcypc2025.github.io', branch: 'main', token: '', auto: true });
  const getSync = () => { try { return Object.assign(defaultSync(), JSON.parse(localStorage.getItem(SYNC_KEY)) || {}); } catch { return defaultSync(); } };
  let D;
  try { D = JSON.parse(localStorage.getItem(DATA_KEY)) || defaults(); } catch { D = defaults(); }

  function b64utf8(s) {
    const bytes = new TextEncoder().encode(s);
    let bin = '';
    for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    return btoa(bin);
  }

  async function pushToGithub(cfg, message) {
    const url = `https://api.github.com/repos/${encodeURIComponent(cfg.owner)}/${encodeURIComponent(cfg.repo)}/contents/data.js`;
    const headers = { Authorization: 'Bearer ' + cfg.token, Accept: 'application/vnd.github+json', 'Content-Type': 'application/json' };
    const g = await fetch(url + '?ref=' + encodeURIComponent(cfg.branch || 'main'), { headers });
    if (!g.ok) throw new Error('读取远程 data.js 失败（HTTP ' + g.status + '，请检查令牌与仓库）');
    const gj = await g.json();
    const r = await fetch(url, {
      method: 'PUT', headers,
      body: JSON.stringify({ message: message || 'Auto sync data.js from admin panel', content: b64utf8(exportText()), sha: gj.sha, branch: cfg.branch || 'main' })
    });
    if (!r.ok) {
      const j = await r.json().catch(() => ({}));
      throw new Error(j.message || ('HTTP ' + r.status));
    }
    const rj = await r.json();
    return rj.commit && rj.commit.sha;
  }

  const save = (msg) => {
    localStorage.setItem(DATA_KEY, JSON.stringify(D));
    const cfg = getSync();
    if (cfg.auto && cfg.token) {
      toast('已保存，正在自动同步到 GitHub…');
      pushToGithub(cfg, msg).then(() => toast('已自动同步到 GitHub，约 1 分钟后公网生效'))
        .catch(err => toast('自动同步失败：' + err.message + '（本地已保存，可在「同步到 Git」重试）'));
    } else {
      toast('已保存到本地浏览器；配置 Git 令牌后可实现自动同步');
    }
  };
  const nextId = list => (list.reduce((m, x) => Math.max(m, Number(x.id) || 0), 0) + 1);
  let tab = 'apps', editAppId = 0, editCatId = 0;

  function toast(msg) {
    const t = $('toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(t._timer); t._timer = setTimeout(() => t.classList.remove('show'), 2600);
  }
  function catName(id) { return (D.categories.find(c => c.id === id) || {}).name || '未分类'; }
  function exportText() { return '/* 溯流APP下载 - 全站数据文件（无需数据库，编辑本文件并推送到 GitHub 即生效） */\nwindow.SULIU_DATA = ' + JSON.stringify(D, null, 2) + ';\n'; }

  // 登录
  if (sessionStorage.getItem(SESS_KEY) === '1') showAdmin();
  $('loginForm').addEventListener('submit', e => {
    e.preventDefault();
    const a = getAuth();
    if ($('user').value.trim() === a.username && $('pass').value === a.password) {
      sessionStorage.setItem(SESS_KEY, '1'); $('loginErr').textContent = ''; showAdmin();
    } else $('loginErr').textContent = '帐号或密码错误';
  });
  $('logoutBtn').addEventListener('click', () => { sessionStorage.removeItem(SESS_KEY); $('adminView').style.display = 'none'; $('loginView').style.display = 'grid'; });
  function showAdmin() { $('loginView').style.display = 'none'; $('adminView').style.display = 'flex'; render(); }

  $('sideNav').addEventListener('click', e => {
    const b = e.target.closest('button[data-tab]'); if (!b) return;
    tab = b.dataset.tab; editAppId = 0; editCatId = 0;
    $('sideNav').querySelectorAll('button').forEach(x => x.classList.toggle('active', x === b));
    render();
  });

  function render() {
    const titles = { apps: 'APP 详情管理', cats: 'APP 分类管理', banner: '横幅与站点设置', admin: '管理员', export: '同步到 Git' };
    $('pageTitle').textContent = titles[tab] || '';
    const p = $('panel');
    if (tab === 'apps') p.innerHTML = viewApps();
    else if (tab === 'cats') p.innerHTML = viewCats();
    else if (tab === 'banner') p.innerHTML = viewBanner();
    else if (tab === 'admin') p.innerHTML = viewAdmin();
    else p.innerHTML = viewExport();
    bindTab();
  }

  function viewApps() {
    const a = editAppId ? (D.apps.find(x => x.id === editAppId) || {}) : {};
    const options = D.categories.map(c => `<option value="${c.id}" ${Number(a.category_id) === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('');
    return `
      <div class="card">
        <h3>${editAppId ? '编辑应用 #' + editAppId : '添加应用'}</h3>
        <form id="appForm">
          <div class="form-grid">
            <label><span>应用名称 *</span><input name="name" required value="${esc(a.name)}" placeholder="如：溯流工具箱"></label>
            <label><span>所属分类</span><select name="category_id"><option value="0">未分类</option>${options}</select></label>
            <label><span>版本</span><input name="version" value="${esc(a.version || '1.0.0')}" placeholder="1.0.0"></label>
            <label><span>大小</span><input name="size" value="${esc(a.size)}" placeholder="28.6 MB"></label>
            <label><span>图标图片地址（留空显示首字）</span><input name="icon" value="${esc(a.icon)}" placeholder="assets/icon.png 或 https://..."></label>
            <label><span>下载链接 / 安装包地址</span><input name="download_url" value="${esc(a.download_url)}" placeholder="https://... 或 assets/app.apk"></label>
            <label><span>更新日期</span><input name="updated_at" value="${esc(a.updated_at || (() => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth()+1).padStart(2,'0') + '-' + String(d.getDate()).padStart(2,'0'); })())}"></label>
          </div>
          <label><span>一句话简介</span><input name="summary" value="${esc(a.summary)}" placeholder="展示在卡片上"></label>
          <label><span>详细说明</span><textarea name="desc" placeholder="展示在详情页">${esc(a.desc)}</textarea></label>
          <div class="flags">
            <label><input type="checkbox" name="recommended" ${a.recommended ? 'checked' : ''}> 推荐</label>
            <label><input type="checkbox" name="visible" ${a.visible !== false ? 'checked' : ''}> 上架显示</label>
          </div>
          <div class="inline"><button class="btn btn-primary" type="submit">${editAppId ? '保存修改' : '添加应用'}</button>${editAppId ? '<button class="btn" type="button" id="cancelEdit">取消编辑</button>' : ''}</div>
        </form>
      </div>
      <div class="card"><h3>应用列表（${D.apps.length}）</h3>
        ${D.apps.length ? D.apps.map(x => `<div class="row"><div><div class="row-title">${esc(x.name)} ${x.recommended ? '<span class="badge">推荐</span>' : ''} ${x.visible === false ? '<span class="hint">[已下架]</span>' : ''}</div><div class="row-meta">${esc(catName(x.category_id))} · ${esc(x.version || '')} · ${esc(x.size || '')} · 下载 ${Number(x.downloads) || 0}</div></div>
          <div class="row-actions"><button class="btn btn-sm" data-edit="${x.id}">编辑</button><button class="btn btn-sm" data-toggle="${x.id}">${x.visible === false ? '上架' : '下架'}</button><button class="btn btn-sm btn-danger" data-del="${x.id}">删除</button></div></div>`).join('') : '<p class="hint">还没有应用</p>'}
      </div>`;
  }

  function viewCats() {
    const c = editCatId ? (D.categories.find(x => x.id === editCatId) || {}) : {};
    return `
      <div class="card"><h3>${editCatId ? '编辑分类 #' + editCatId : '添加分类'}</h3>
        <form id="catForm"><div class="inline"><input name="name" required value="${esc(c.name)}" placeholder="分类名称"><input name="sort" type="number" value="${esc(c.sort != null ? c.sort : D.categories.length + 1)}" style="max-width:110px" title="排序"><button class="btn btn-primary" type="submit">${editCatId ? '保存' : '添加'}</button>${editCatId ? '<button class="btn" type="button" id="cancelCat">取消</button>' : ''}</div></form>
      </div>
      <div class="card"><h3>分类列表（${D.categories.length}）</h3>
        ${D.categories.length ? D.categories.slice().sort((a,b)=>(a.sort||0)-(b.sort||0)).map(x => `<div class="row"><div><div class="row-title">${esc(x.name)}</div><div class="row-meta">排序 ${x.sort || 0} · ${D.apps.filter(a => a.category_id === x.id).length} 个应用 · ${x.visible === false ? '已隐藏' : '显示中'}</div></div>
          <div class="row-actions"><button class="btn btn-sm" data-cedit="${x.id}">编辑</button><button class="btn btn-sm" data-ctoggle="${x.id}">显示/隐藏</button><button class="btn btn-sm btn-danger" data-cdel="${x.id}">删除</button></div></div>`).join('') : '<p class="hint">还没有分类</p>'}
      </div>`;
  }

  function viewBanner() {
    const s = D.site || {}, b = D.banner || {};
    return `<div class="card"><h3>站点信息</h3><form id="siteForm">
      <div class="form-grid"><label><span>站点名称</span><input name="name" value="${esc(s.name)}"></label><label><span>副标语</span><input name="tagline" value="${esc(s.tagline)}"></label></div>
      <label><span>页脚文字</span><input name="footer" value="${esc(s.footer)}"></label>
      <button class="btn btn-primary" type="submit">保存站点信息</button></form></div>
      <div class="card"><h3>顶部广告横幅</h3><form id="bannerForm">
      <div class="flags"><label><input type="checkbox" name="enabled" ${b.enabled !== false ? 'checked' : ''}> 显示顶部横幅</label></div>
      <div class="form-grid">
        <label><span>横幅图片地址（支持相对路径或 https://）</span><input name="image" value="${esc(b.image)}" placeholder="assets/banner-default.svg"></label>
        <label><span>跳转链接（可选）</span><input name="link" value="${esc(b.link)}" placeholder="https://..."></label>
        <label><span>主标题</span><input name="title" value="${esc(b.title)}"></label>
        <label><span>副标题</span><input name="subtitle" value="${esc(b.subtitle)}"></label>
      </div>
      <button class="btn btn-primary" type="submit">保存横幅设置</button></form></div>`;
  }

  function viewAdmin() {
    const a = getAuth();
    return `<div class="card"><h3>管理员帐号（仅本机浏览器）</h3>
      <div class="tip">纯静态托管不提供服务端鉴权。此处帐号用于保护本浏览器内的管理页；真正发布到公网的数据以仓库中的 <code>data.js</code> 为准，仓库写入权限由 GitHub 帐号控制。</div>
      <form id="authForm"><div class="form-grid"><label><span>帐号</span><input name="username" required value="${esc(a.username)}"></label><label><span>密码</span><input name="password" required type="text" value="${esc(a.password)}"></label></div>
      <button class="btn btn-primary" type="submit">保存本地管理凭据</button></form></div>
      <div class="card"><h3>数据维护</h3>
      <p class="hint">如需恢复为仓库初始示例数据，点击下面按钮（不影响线上已提交的 data.js）。</p>
      <button class="btn btn-danger" id="resetData">恢复初始数据</button></div>`;
  }

  function viewExport() {
    const cfg = getSync(), text = exportText();
    const ready = Boolean(cfg.token);
    return `<div class="card"><h3>Git 自动同步设置</h3>
      <div class="tip">${ready ? '✅ 已配置令牌：在任意页面点击「添加/保存/编辑/删除」后，会自动提交 <code>data.js</code> 到 GitHub，约 1 分钟公网生效。' : '⚠️ 尚未配置令牌：当前修改只保存在本浏览器，需要配置令牌或手动导出 data.js 才会同步到公网。'}</div>
      <form id="syncForm">
        <div class="flags"><label><input type="checkbox" name="auto" ${cfg.auto ? 'checked' : ''}> 保存修改时自动同步到 Git</label></div>
        <div class="form-grid">
          <label><span>仓库所有者</span><input name="owner" required value="${esc(cfg.owner)}"></label>
          <label><span>仓库名</span><input name="repo" required value="${esc(cfg.repo)}"></label>
          <label><span>分支</span><input name="branch" value="${esc(cfg.branch || 'main')}"></label>
        </div>
        <label><span>GitHub Personal Access Token（仅存本浏览器，不会写入公开仓库）</span><input name="token" type="password" value="${esc(cfg.token)}" placeholder="ghp_... 或 github_pat_..." autocomplete="off"></label>
        <div class="inline">
          <button class="btn btn-primary" type="submit">保存同步设置</button>
          <button class="btn" type="button" id="syncNow">立即同步一次</button>
          ${ready ? '<button class="btn btn-danger" type="button" id="clearToken">清除令牌</button>' : ''}
        </div>
      </form>
      <p class="hint" style="margin-top:12px">令牌权限：细粒度 PAT 只需选中 <code>czcypc2025.github.io</code> 仓库的「Contents: Read and write」；经典 PAT 勾选 <code>public_repo</code>。令牌可随时在 GitHub Settings → Developer settings 吊销。</p>
    </div>
    <div class="card"><h3>手动导出（无令牌时的兜底方式）</h3>
      <div class="inline" style="margin-bottom:14px">
        <button class="btn btn-primary" id="copyData">复制 data.js 内容</button>
        <button class="btn" id="downloadData">下载 data.js 文件</button>
        <span class="hint">当前数据：${D.categories.length} 个分类 · ${D.apps.length} 个应用</span>
      </div>
      <pre class="code" id="codeBox">${esc(text)}</pre></div>`;
  }

  function bindTab() {
    const q = s => document.querySelector(s);
    if (tab === 'apps') {
      q('#appForm').addEventListener('submit', e => {
        e.preventDefault(); const f = new FormData(e.target);
        const item = {
          id: editAppId || nextId(D.apps), name: f.get('name').trim(), category_id: Number(f.get('category_id')) || 0,
          version: f.get('version').trim(), size: f.get('size').trim(), icon: f.get('icon').trim(),
          download_url: f.get('download_url').trim(), updated_at: f.get('updated_at').trim(),
          summary: f.get('summary').trim(), desc: f.get('desc').trim(),
          recommended: f.get('recommended') === 'on', visible: f.get('visible') === 'on', downloads: 0
        };
        if (editAppId) { const i = D.apps.findIndex(x => x.id === editAppId); item.downloads = D.apps[i].downloads || 0; D.apps[i] = item; }
        else D.apps.push(item);
        save(); editAppId = 0; render();
      });
      document.querySelectorAll('[data-edit]').forEach(b => b.addEventListener('click', () => { editAppId = Number(b.dataset.edit); render(); window.scrollTo(0, 0); }));
      document.querySelectorAll('[data-toggle]').forEach(b => b.addEventListener('click', () => { const x = D.apps.find(a => a.id === Number(b.dataset.toggle)); x.visible = x.visible === false; save(); render(); }));
      document.querySelectorAll('[data-del]').forEach(b => b.addEventListener('click', () => { if (confirm('确认删除该应用？')) { D.apps = D.apps.filter(a => a.id !== Number(b.dataset.del)); save(); render(); } }));
      if (q('#cancelEdit')) q('#cancelEdit').addEventListener('click', () => { editAppId = 0; render(); });
    } else if (tab === 'cats') {
      q('#catForm').addEventListener('submit', e => {
        e.preventDefault(); const f = new FormData(e.target);
        const name = f.get('name').trim(), sort = Number(f.get('sort')) || 0;
        if (editCatId) { const c = D.categories.find(x => x.id === editCatId); c.name = name; c.sort = sort; }
        else D.categories.push({ id: nextId(D.categories), name, sort, visible: true });
        save(); editCatId = 0; render();
      });
      document.querySelectorAll('[data-cedit]').forEach(b => b.addEventListener('click', () => { editCatId = Number(b.dataset.cedit); render(); }));
      document.querySelectorAll('[data-ctoggle]').forEach(b => b.addEventListener('click', () => { const c = D.categories.find(x => x.id === Number(b.dataset.ctoggle)); c.visible = c.visible === false; save(); render(); }));
      document.querySelectorAll('[data-cdel]').forEach(b => b.addEventListener('click', () => { if (confirm('确认删除该分类？其下应用将变为未分类。')) { D.categories = D.categories.filter(c => c.id !== Number(b.dataset.cdel)); save(); render(); } }));
      if (q('#cancelCat')) q('#cancelCat').addEventListener('click', () => { editCatId = 0; render(); });
    } else if (tab === 'banner') {
      q('#siteForm').addEventListener('submit', e => {
        e.preventDefault(); const f = new FormData(e.target);
        D.site = { name: f.get('name').trim(), tagline: f.get('tagline').trim(), footer: f.get('footer').trim() };
        save(); render();
      });
      q('#bannerForm').addEventListener('submit', e => {
        e.preventDefault(); const f = new FormData(e.target);
        D.banner = { enabled: f.get('enabled') === 'on', image: f.get('image').trim(), link: f.get('link').trim(), title: f.get('title').trim(), subtitle: f.get('subtitle').trim() };
        save(); render();
      });
    } else if (tab === 'admin') {
      q('#authForm').addEventListener('submit', e => {
        e.preventDefault(); const f = new FormData(e.target);
        localStorage.setItem(AUTH_KEY, JSON.stringify({ username: f.get('username').trim(), password: f.get('password') }));
        toast('本地管理凭据已更新');
      });
      q('#resetData').addEventListener('click', () => { if (confirm('确认恢复为初始示例数据？')) { D = defaults(); save(); render(); } });
    } else if (tab === 'export') {
      q('#syncForm').addEventListener('submit', e => {
        e.preventDefault(); const f = new FormData(e.target);
        localStorage.setItem(SYNC_KEY, JSON.stringify({
          owner: f.get('owner').trim(), repo: f.get('repo').trim(), branch: (f.get('branch') || 'main').trim(),
          token: (f.get('token') || '').trim(), auto: f.get('auto') === 'on'
        }));
        toast('Git 同步设置已保存'); render();
      });
      q('#syncNow').addEventListener('click', async () => {
        const f = new FormData(q('#syncForm'));
        const cfg = {
          owner: f.get('owner').trim(), repo: f.get('repo').trim(), branch: (f.get('branch') || 'main').trim(),
          token: (f.get('token') || '').trim(), auto: f.get('auto') === 'on'
        };
        if (!cfg.token) { toast('请先填写 GitHub 令牌'); return; }
        localStorage.setItem(SYNC_KEY, JSON.stringify(cfg));
        toast('正在同步到 GitHub…');
        try { await pushToGithub(cfg, 'Sync data.js from admin panel'); toast('同步成功，约 1 分钟后公网生效'); render(); }
        catch (err) { toast('同步失败：' + err.message); }
      });
      if (q('#clearToken')) q('#clearToken').addEventListener('click', () => {
        const cfg = getSync(); cfg.token = ''; localStorage.setItem(SYNC_KEY, JSON.stringify(cfg));
        toast('令牌已从本浏览器清除'); render();
      });
      q('#copyData').addEventListener('click', async () => {
        try { await navigator.clipboard.writeText(exportText()); toast('已复制 data.js 内容'); }
        catch { const r = document.createRange(); r.selectNodeContents(q('#codeBox')); getSelection().removeAllRanges(); getSelection().addRange(r); toast('已选中，请按 Ctrl+C 复制'); }
      });
      q('#downloadData').addEventListener('click', () => {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(new Blob([exportText()], { type: 'text/javascript;charset=utf-8' }));
        a.download = 'data.js'; a.click(); URL.revokeObjectURL(a.href);
      });
    }
  }
})();
