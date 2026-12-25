(function () {
  const D = window.SULIU_DATA || { site: {}, banner: {}, ios: {}, categories: [], apps: [] };
  const site = D.site || {};
  const banner = D.banner || {};
  const ios = D.ios || { enabled: true, link: 'https://vv.lpwfk.cn' };
  const categories = (D.categories || []).filter(c => c.visible !== false).sort((a, b) => (a.sort || 0) - (b.sort || 0));
  const apps = (D.apps || []).filter(a => a.visible !== false);
  const catName = id => (categories.find(c => c.id === id) || D.categories.find(c => c.id === id) || {}).name || '未分类';
  const $ = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const brandColors = {
    '抖音': ['#161823', '#fe2c55'],
    '微信': ['#07c160', '#0aad4e'],
    '钉钉': ['#1677ff', '#3b82f6'],
    '支付宝': ['#1677ff', '#00a2ff'],
    '思语': ['#7c3aed', '#a855f7']
  };
  const palette = ['#e6b45a', '#0ea5e9', '#a855f7', '#f97316', '#10b981', '#ec4899'];
  const colorOf = a => brandColors[a.name] || [palette[Math.abs(Number(a.id) || 0) % palette.length], palette[(Math.abs(Number(a.id) || 0) + 2) % palette.length]];
  const iconHtml = a => a.icon ? `<img src="${esc(a.icon)}" alt="">` : esc((a.name || '?').trim().slice(0, 1));
  const iconStyle = a => {
    if (a.icon) return '';
    const c = colorOf(a);
    return `background:linear-gradient(135deg,${c[0]},${c[1]})`;
  };
  const safeLink = url => /^https?:\/\//i.test(url || '') ? url : 'https://' + (url || 'vv.lpwfk.cn');

  function toast(msg) {
    const t = $('toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(t._timer); t._timer = setTimeout(() => t.classList.remove('show'), 2400);
  }

  // 主题色与站点信息
  if (site.theme) {
    document.documentElement.style.setProperty('--primary', site.theme);
    document.documentElement.style.setProperty('--primary-dark', site.theme);
  }
  document.title = (site.name || '神探系列') + ' · 专属定制应用中心';
  $('siteName').textContent = site.name || '神探系列';
  $('siteTagline').textContent = site.tagline || '专属定制 · 精选应用';
  $('footerText').textContent = site.footer || ('© ' + new Date().getFullYear() + ' ' + (site.name || '神探系列'));
  if (banner.enabled === false) {
    $('banner').style.display = 'none';
  } else {
    if (banner.image) $('bannerImg').src = banner.image;
    $('bannerTitle').textContent = banner.title || site.name || '神探系列';
    $('bannerSubtitle').textContent = banner.subtitle || site.tagline || '';
    if (banner.link) {
      $('banner').style.cursor = 'pointer';
      $('banner').addEventListener('click', () => window.open(banner.link, '_blank', 'noopener'));
    }
  }

  // IOS 定制入口
  const iosLink = safeLink(ios.link || 'https://vv.lpwfk.cn');
  if (ios.enabled === false) {
    $('iosCard').style.display = 'none';
    $('iosNav').style.display = 'none';
  } else {
    $('iosBadge').textContent = ios.badge || 'APPLE CUSTOM';
    $('iosTitle').textContent = ios.title || 'IOS定制';
    $('iosSubtitle').textContent = ios.subtitle || '苹果端专属定制入口 · 一对一配置与安装指导';
    $('iosBtnText').textContent = ios.button || '立即进入';
    $('iosBtn').href = iosLink;
    $('iosNav').href = iosLink;
    $('iosNav').textContent = (ios.title || 'IOS定制') + ' ↗';
    if (ios.image) {
      $('iosBg').src = ios.image;
      $('iosBg').hidden = false;
    }
  }

  $('appCount').textContent = `${categories.length} 个系列 · ${apps.length} 款应用`;
  let activeCat = 0;
  let keyword = '';

  function renderTabs() {
    const items = [{ id: 0, name: '全部应用', count: apps.length }, ...categories.map(c => ({ ...c, count: apps.filter(a => a.category_id === c.id).length }))];
    $('tabs').innerHTML = items.map(c =>
      `<button class="tab ${activeCat === c.id ? 'active' : ''}" data-cat="${c.id}">${esc(c.name)}<small>${c.count}</small></button>`
    ).join('');
    $('tabs').querySelectorAll('.tab').forEach(btn => {
      btn.addEventListener('click', () => { activeCat = Number(btn.dataset.cat); renderTabs(); renderGrid(); });
    });
  }

  function downloadCount(a) {
    const key = 'shentan_dl_' + a.id;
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
            <div class="card-name">${esc(a.name)}${a.recommended ? '<span class="badge rec">推荐</span>' : ''}</div>
            <div class="card-meta"><span class="badge cat">${esc(catName(a.category_id))}</span>${a.version ? '<span>' + esc(a.version) + '</span>' : ''}${a.size ? '<span>' + esc(a.size) + '</span>' : ''}</div>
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
      a.version ? '版本 ' + a.version : '',
      a.size ? '大小 ' + a.size : '',
      downloadCount(a) ? '下载 ' + downloadCount(a).toLocaleString() : ''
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
    const key = 'shentan_dl_' + a.id;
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
