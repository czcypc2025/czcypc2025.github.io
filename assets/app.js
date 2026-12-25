(function () {
  const D = window.SULIU_DATA || { site: {}, banner: {}, categories: [], apps: [] };
  const site = D.site || {};
  const banner = D.banner || {};
  const categories = (D.categories || []).filter(c => c.visible !== false).sort((a, b) => (a.sort || 0) - (b.sort || 0));
  const apps = (D.apps || []).filter(a => a.visible !== false);
  const catName = id => (categories.find(c => c.id === id) || D.categories.find(c => c.id === id) || {}).name || '未分类';
  const $ = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const palette = ['#2563eb', '#0891b2', '#7c3aed', '#ea580c', '#059669', '#db2777', '#4f46e5', '#ca8a04'];
  const colorOf = id => palette[Math.abs(Number(id) || 0) % palette.length];
  const iconHtml = a => a.icon
    ? `<img src="${esc(a.icon)}" alt="">`
    : esc((a.name || '?').trim().slice(0, 1));
  const iconStyle = a => a.icon ? '' : `background:linear-gradient(135deg,${colorOf(a.id)},${colorOf((a.id || 0) + 3)})`;

  function toast(msg) {
    const t = $('toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(t._timer); t._timer = setTimeout(() => t.classList.remove('show'), 2200);
  }

  // 主题色与站点信息
  if (site.theme) {
    document.documentElement.style.setProperty('--primary', site.theme);
    document.documentElement.style.setProperty('--primary-dark', site.theme);
  }
  document.title = (site.name || '溯流APP下载') + ' · 精选应用下载';
  $('siteName').textContent = site.name || '溯流APP下载';
  $('siteTagline').textContent = site.tagline || '精选应用 · 安全下载';
  $('footerText').textContent = site.footer || ('© ' + new Date().getFullYear() + ' ' + (site.name || '溯流APP下载'));
  if (banner.enabled === false) {
    $('banner').style.display = 'none';
  } else {
    if (banner.image) $('bannerImg').src = banner.image;
    $('bannerTitle').textContent = banner.title || site.name || '溯流APP下载';
    $('bannerSubtitle').textContent = banner.subtitle || site.tagline || '';
    if (banner.link) {
      $('banner').style.cursor = 'pointer';
      $('banner').addEventListener('click', () => window.open(banner.link, '_blank', 'noopener'));
    }
  }

  let activeCat = 0;
  let keyword = '';

  function renderTabs() {
    const items = [{ id: 0, name: '全部应用' }, ...categories];
    $('tabs').innerHTML = items.map(c =>
      `<button class="tab ${activeCat === c.id ? 'active' : ''}" data-cat="${c.id}">${esc(c.name)}</button>`
    ).join('');
    $('tabs').querySelectorAll('.tab').forEach(btn => {
      btn.addEventListener('click', () => { activeCat = Number(btn.dataset.cat); renderTabs(); renderGrid(); });
    });
  }

  function downloadCount(a) {
    const key = 'suliu_dl_' + a.id;
    return (Number(a.downloads) || 0) + (Number(localStorage.getItem(key)) || 0);
  }

  function renderGrid() {
    const kw = keyword.trim().toLowerCase();
    const list = apps.filter(a =>
      (activeCat === 0 || a.category_id === activeCat) &&
      (!kw || (a.name + ' ' + (a.summary || '') + ' ' + catName(a.category_id)).toLowerCase().includes(kw))
    ).sort((a, b) => (b.recommended ? 1 : 0) - (a.recommended ? 1 : 0) || (a.id || 0) - (b.id || 0));

    if (!list.length) {
      $('grid').innerHTML = '<div class="empty"><strong>暂无匹配应用</strong>换个关键词或分类试试，也可以到管理入口添加应用。</div>';
      return;
    }
    $('grid').innerHTML = list.map(a => `
      <article class="card">
        <div class="card-head">
          <div class="icon" style="${iconStyle(a)}">${iconHtml(a)}</div>
          <div>
            <div class="card-name">${esc(a.name)}${a.recommended ? '<span class="badge">推荐</span>' : ''}</div>
            <div class="card-meta">${esc(catName(a.category_id))} · ${esc(a.version || '1.0')} · ${esc(a.size || '')}</div>
          </div>
        </div>
        <p class="card-summary">${esc(a.summary || '暂无简介')}</p>
        <div class="card-foot">
          <button class="btn btn-ghost" data-detail="${a.id}">查看详情</button>
          <button class="btn btn-primary btn-block" data-dl="${a.id}">下载</button>
        </div>
      </article>`).join('');

    $('grid').querySelectorAll('[data-detail]').forEach(b => b.addEventListener('click', () => openDetail(Number(b.dataset.detail))));
    $('grid').querySelectorAll('[data-dl]').forEach(b => b.addEventListener('click', () => doDownload(Number(b.dataset.dl))));
  }

  function openDetail(id) {
    const a = apps.find(x => x.id === id);
    if (!a) return;
    $('mIcon').innerHTML = iconHtml(a);
    $('mIcon').setAttribute('style', iconStyle(a));
    $('mName').textContent = a.name || '';
    $('mCat').textContent = catName(a.category_id) + (a.updated_at ? ' · 更新于 ' + a.updated_at : '');
    $('mSpecs').innerHTML = [
      '版本 ' + (a.version || '1.0'),
      a.size ? '大小 ' + a.size : '',
      '下载 ' + downloadCount(a).toLocaleString()
    ].filter(Boolean).map(s => `<span class="spec">${esc(s)}</span>`).join('');
    $('mDesc').textContent = a.desc || a.summary || '暂无详细说明。';
    $('mDownload').textContent = a.download_url ? '立即下载' : '下载地址待配置';
    $('mDownload').onclick = e => { e.preventDefault(); doDownload(a.id); };
    $('modalMask').classList.add('show');
  }

  function doDownload(id) {
    const a = apps.find(x => x.id === id);
    if (!a) return;
    if (!a.download_url) {
      toast('该应用尚未配置下载地址，请联系管理员');
      return;
    }
    const key = 'suliu_dl_' + a.id;
    localStorage.setItem(key, String((Number(localStorage.getItem(key)) || 0) + 1));
    window.location.href = a.download_url;
  }

  $('search').addEventListener('input', e => { keyword = e.target.value; renderGrid(); });
  $('modalClose').addEventListener('click', () => $('modalMask').classList.remove('show'));
  $('mBack').addEventListener('click', () => $('modalMask').classList.remove('show'));
  $('modalMask').addEventListener('click', e => { if (e.target === $('modalMask')) $('modalMask').classList.remove('show'); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') $('modalMask').classList.remove('show'); });

  renderTabs();
  renderGrid();
  const q = new URLSearchParams(location.search).get('id');
  if (q) openDetail(Number(q));
})();
