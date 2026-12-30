(() => {
  const $ = (id) => document.getElementById(id);
  const root = document.documentElement;
  const body = document.body;
  const icon = window.LX_ICON;
  const prefs = window.LB_PREFS;
  const PREFS_KEY = 'linkexpress-prefs-v3';
  const STORE_KEY = 'linkbench-v1';
  const MAX = 4;
  const LIVE = MAX + ((navigator.deviceMemory || 8) > 4 ? 4 : 1);
  const HUES = new Set(['bone', 'verdigris', 'tyrian', 'lapis', 'madder', 'orpiment', 'indigo', 'malachite']);
  const phone = matchMedia('(max-width: 820px)');
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const hover = matchMedia('(hover: hover)');
  window.LX_ICONS.sidebar = '<rect width="18" height="16" x="3" y="4" rx="3"/><path d="M9.500 4v16"/>';

  const TEXT = {
    en: {
      search: (n) => `Find one of ${n} tools`, language: 'العربية', light: 'Light appearance', dark: 'Dark appearance', slim: 'Narrow the sidebar', full: 'Widen the sidebar',
      clear: 'Clear', keep: 'Save this bench', name: 'Bench name', save: 'Save', saved: 'Bench saved', drop: 'Delete this bench', dropped: 'Bench deleted', undo: 'Undo',
      pinned: 'Pinned', other: 'Other', pin: 'Pin', unpin: 'Unpin', fresh: 'New', closed: 'Closed', miss: 'No tool matches that. Try another name.',
      first: 'Move to first place', version: 'Version', reload: 'Reload', copy: 'Copy link', copied: 'Link copied', noCopy: 'Could not copy the link', grow: 'Fill the bench', shrink: 'Back to side by side', out: 'Open in a new tab', shut: 'Put away',
      opening: (name) => `Opening ${name}`, slow: (name) => `${name} is taking a while. It may not allow being shown here.`, swapped: (name) => `The bench holds four, so ${name} was put away`,
      empty: 'The bench is clear', hint: 'Pick a job, or search for a tool to set down here.', fail: 'The tool list did not load', failHint: 'Check your connection, then try again.', retry: 'Try again', width: 'Resize columns', height: 'Resize rows',
    },
    ar: {
      search: (n) => `ابحث في ${n} أداة`, language: 'English', light: 'الوضع الفاتح', dark: 'الوضع الداكن', slim: 'تصغير الشريط الجانبي', full: 'توسيع الشريط الجانبي',
      clear: 'مسح', keep: 'احفظ هذه الطاولة', name: 'اسم الطاولة', save: 'حفظ', saved: 'تم حفظ الطاولة', drop: 'حذف هذه الطاولة', dropped: 'تم حذف الطاولة', undo: 'تراجع',
      pinned: 'المثبّتة', other: 'أخرى', pin: 'تثبيت', unpin: 'إلغاء التثبيت', fresh: 'جديد', closed: 'مغلق', miss: 'لا توجد أداة مطابقة. جرّب اسماً آخر.',
      first: 'نقل إلى المكان الأول', version: 'النسخة', reload: 'إعادة التحميل', copy: 'نسخ الرابط', copied: 'تم نسخ الرابط', noCopy: 'تعذّر نسخ الرابط', grow: 'ملء الطاولة', shrink: 'العودة إلى العرض المتجاور', out: 'فتح في تبويب جديد', shut: 'إزالة',
      opening: (name) => `جارٍ فتح ${name}`, slow: (name) => `يستغرق فتح ${name} وقتاً. ربما لا يسمح الموقع بعرضه هنا.`, swapped: (name) => `الطاولة تتسع لأربع أدوات، لذلك أُزيلت أداة ${name}`,
      empty: 'الطاولة خالية', hint: 'اختر مهمة، أو ابحث عن أداة لوضعها هنا.', fail: 'تعذّر تحميل قائمة الأدوات', failHint: 'تحقق من الاتصال ثم أعد المحاولة.', retry: 'إعادة المحاولة', width: 'تغيير عرض الأعمدة', height: 'تغيير ارتفاع الصفوف',
    },
  };

  const read = (key) => { try { return JSON.parse(localStorage.getItem(key)) || {}; } catch { return {}; } };
  const write = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch {} };
  const store = read(STORE_KEY);
  const mat = $('mat'), q = $('q'), hitsEl = $('hits'), shelf = $('shelf'), jobsEl = $('jobs'), toolsEl = $('tools');
  const tools = new Map(), panes = new Map();
  const pinned = new Set(Array.isArray(prefs.pinned) ? prefs.pinned : []);
  const visits = prefs.visits || {}, chosen = prefs.variants || {};
  let lang = root.lang, groups = [], jobs = [], open = [], hits = [], sel = 0, solo = null;
  let mine = Array.isArray(store.mine) ? store.mine.filter((job) => job && Array.isArray(job.set)) : [];

  const t = (key) => TEXT[lang][key];
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  const savePrefs = () => write(PREFS_KEY, Object.assign(prefs, { lang, mode: root.dataset.mode, pinned: [...pinned], visits, variants: chosen }));
  const saveStore = () => write(STORE_KEY, Object.assign(store, { open: open.map(token), mine }));
  const label = (el, text) => { el.title = text; el.setAttribute('aria-label', text); };

  const FOLD = { أ: 'ا', إ: 'ا', آ: 'ا', ٱ: 'ا', ى: 'ي', ئ: 'ي', ء: '', ة: 'ه', ؤ: 'و' };
  const fold = (s) => String(s || '').toLowerCase().replace(/[\u0610-\u061a\u0640\u064b-\u065f\u0670\u06d6-\u06ed]/g, '')
    .replace(/[أإآٱىئءةؤ]/g, (c) => FOLD[c]).replace(/[\u0660-\u0669]/g, (c) => c.charCodeAt(0) - 0x660).trim();
  const web = (value) => { try { return /^https?:$/.test(new URL(value).protocol); } catch { return false; } };

  function build(data) {
    tools.clear();
    groups = data.groups;
    const known = new Set(groups.map((g) => g.id));
    for (const raw of data.tools) {
      const source = raw.variants?.length ? raw.variants : [{ id: 'main', url: raw.url }];
      const variants = source.filter((v) => web(v.url)).map((v) => ({
        id: v.id, url: v.url, name: { ar: v.ar || raw.ar, en: v.en || raw.en }, note: { ar: v.dar || raw.dar || '', en: v.den || raw.den || '' },
      }));
      if (!raw.id || !variants.length) continue;
      const fields = [raw.ar, raw.en].map((s) => [fold(s), 1, null]);
      for (const a of raw.aliases || []) fields.push([fold(a), .92, null]);
      for (const d of [raw.dar, raw.den]) if (d) fields.push([fold(d), .45, null]);
      for (const v of source) {
        if (!web(v.url)) continue;
        if (variants.length > 1) {
          for (const a of [v.ar, v.en, ...(v.aliases || [])]) if (a) fields.push([fold(a), .86, v.id]);
          for (const d of [v.dar, v.den]) if (d) fields.push([fold(d), .42, v.id]);
        }
        fields.push([new URL(v.url).hostname, .35, variants.length > 1 ? v.id : null]);
      }
      const age = Date.now() - Date.parse(raw.since || '');
      tools.set(raw.id, {
        id: raw.id, group: known.has(raw.group) ? raw.group : '', hue: HUES.has(raw.pigment) ? raw.pigment : 'bone', icon: window.LX_TOOL_ICONS[raw.id] || 'grid',
        closed: !!raw.closed, fresh: age >= 0 && age < 12096e5, name: { ar: raw.ar || raw.en, en: raw.en || raw.ar }, variants, base: source[raw.def | 0]?.id, fields,
      });
    }
  }

  const pick = (tool, id) => tool.variants.find((v) => v.id === id);
  const variantOf = (tool) => pick(tool, chosen[tool.id]) || pick(tool, tool.base) || tool.variants[0];
  const token = (id) => `${id}:${variantOf(tools.get(id)).id}`;
  const nameOf = (id) => tools.get(id).name[lang];
  const idsOf = (set) => set.map((x) => String(x).split(':')[0]).filter((id) => tools.has(id));
  const same = (set) => { const ids = idsOf(set); return ids.length === open.length && ids.every((id) => open.includes(id)); };
  const everyJob = () => [...jobs, ...mine];
  const jobName = (job) => job[lang] || job.name || idsOf(job.set).map(nameOf).join(' + ');

  function score(tool, needle) {
    let best = 0, variant = null;
    for (const [text, weight, id] of tool.fields) {
      const at = text.indexOf(needle);
      if (at < 0) continue;
      const value = weight * (text === needle ? 1000 : at === 0 ? 860 : text[at - 1] === ' ' ? 740 : needle.length > 1 ? 480 : 0);
      if (value > best) { best = value; variant = id; }
    }
    return { best, variant };
  }
  function loose(text, needle) {
    let at = -1, gaps = 0;
    for (const c of needle) {
      const next = text.indexOf(c, at + 1);
      if (next < 0) return 0;
      if (at >= 0) gaps += next - at - 1;
      at = next;
    }
    return Math.max(0, 300 - gaps * 25);
  }
  function search(query) {
    const words = query.split(/\s+/), found = [];
    for (const tool of tools.values()) {
      const whole = score(tool, query);
      let total = whole.best && whole.best + 200, variant = whole.variant;
      if (!total && words.length > 1) {
        const parts = words.map((word) => score(tool, word));
        if (parts.every((part) => part.best)) {
          total = parts.reduce((sum, part) => sum + part.best, 0) / parts.length;
          variant = parts.find((part) => part.variant)?.variant || null;
        }
      }
      if (total) found.push({ tool, variant, total });
    }
    if (!found.length && query.length > 2) {
      for (const tool of tools.values()) {
        const total = Math.max(loose(tool.fields[0][0], query), loose(tool.fields[1][0], query));
        if (total) found.push({ tool, variant: null, total });
      }
    }
    for (const hit of found) hit.total += Math.min(90, 28 * Math.log2(1 + (visits[hit.tool.id] || 0))) + (pinned.has(hit.tool.id) ? 60 : 0) - (hit.tool.closed ? 80 : 0);
    return found.sort((a, b) => b.total - a.total);
  }

  function drawHits() {
    const query = fold(q.value);
    body.classList.toggle('typed', !!q.value);
    hits = query ? search(query) : [];
    hitsEl.hidden = !query;
    shelf.hidden = !!query;
    q.setAttribute('aria-expanded', String(!!query));
    hitsEl.innerHTML = hits.map(({ tool, variant }, i) => {
      const v = pick(tool, variant) || variantOf(tool);
      const extra = variant ? `${v.name[lang]}${v.note[lang] ? `, ${v.note[lang]}` : ''}` : v.note[lang];
      return `<div class="hit" role="option" id="hit-${i}" data-i="${i}" data-hue="${tool.hue}"><span class="tile">${icon(tool.icon, 19)}</span><span><b>${esc(tool.name[lang])}</b><small>${esc(extra)}</small></span></div>`;
    }).join('') || (query ? `<p class="miss">${t('miss')}</p>` : '');
    hitsEl.scrollTop = 0;
    aim(0);
  }
  function aim(index) {
    hitsEl.children[sel]?.removeAttribute('aria-selected');
    sel = index;
    if (!hits.length) { q.removeAttribute('aria-activedescendant'); return; }
    const row = hitsEl.children[sel];
    row.setAttribute('aria-selected', 'true');
    row.scrollIntoView({ block: 'nearest' });
    q.setAttribute('aria-activedescendant', row.id);
  }
  function leaveSearch() {
    q.value = '';
    body.classList.remove('browsing');
    drawHits();
  }
  function take(index, away) {
    const hit = hits[index];
    if (!hit) return;
    const v = pick(hit.tool, hit.variant) || variantOf(hit.tool);
    if (away) {
      visit(hit.tool.id);
      window.open(v.url, '_blank', 'noopener');
      return;
    }
    leaveSearch();
    if (phone.matches) q.blur();
    add(`${hit.tool.id}:${v.id}`);
  }

  function drawJobs() {
    jobsEl.innerHTML = everyJob().map((job, i) => {
      const ids = idsOf(job.set), own = i >= jobs.length, name = esc(jobName(job));
      return `<li${own ? ' class="mine"' : ''}><button class="job" type="button" data-i="${i}" title="${name}${i < 9 ? `  Alt ${i + 1}` : ''}" aria-label="${name}"><span class="mini" data-n="${ids.length}">${ids.map((id) => `<i data-hue="${tools.get(id).hue}"></i>`).join('')}</span><span>${name}</span></button>${own ? `<button class="end" type="button" data-drop="${i - jobs.length}" title="${t('drop')}" aria-label="${t('drop')}: ${name}">${icon('x', 15)}</button>` : ''}</li>`;
    }).join('');
  }
  function drawTools() {
    const top = shelf.scrollTop, all = [...tools.values()];
    const sections = [[t('pinned'), all.filter((x) => pinned.has(x.id))], ...groups.map((g) => [g[lang] || g.en, all.filter((x) => x.group === g.id && !pinned.has(x.id))]), [t('other'), all.filter((x) => !x.group && !pinned.has(x.id))]];
    toolsEl.innerHTML = sections.filter(([, list]) => list.length).map(([title, list]) => `<h2>${esc(title)}</h2><ul>${list.map((tool) => {
      const on = pinned.has(tool.id), name = esc(tool.name[lang]), flag = tool.closed ? t('closed') : tool.fresh ? t('fresh') : '';
      return `<li data-id="${esc(tool.id)}" data-hue="${tool.hue}"><button class="tool" type="button" title="${esc(variantOf(tool).note[lang])}"><span class="tile">${icon(tool.icon, 17)}</span><span>${name}</span>${flag && !on ? `<em>${flag}</em>` : ''}</button><button class="end" type="button" aria-pressed="${on}" title="${t(on ? 'unpin' : 'pin')}" aria-label="${t(on ? 'unpin' : 'pin')}: ${name}">${icon('pin', 15)}</button></li>`;
    }).join('')}</ul>`).join('');
    shelf.scrollTop = top;
  }
  function markSide() {
    const all = everyJob();
    for (const el of jobsEl.querySelectorAll('.job')) el.setAttribute('aria-pressed', String(same(all[el.dataset.i].set)));
    for (const el of toolsEl.querySelectorAll('.tool')) el.setAttribute('aria-pressed', String(open.includes(el.parentElement.dataset.id)));
    $('keep').hidden = open.length < 2 || all.some((job) => same(job.set));
    $('naming').hidden = true;
  }

  function button(act, name, glyph, extra = '') {
    return `<button class="act ${act} ${extra}" type="button" data-do="${act}" title="${t(name)}" aria-label="${t(name)}">${icon(glyph, 17)}</button>`;
  }
  function dress(pane) {
    const { el, tool } = pane, name = esc(tool.name[lang]), many = tool.variants.length > 1;
    el.setAttribute('aria-label', tool.name[lang]);
    el.firstChild.innerHTML = `<button class="tile" type="button" data-do="first" title="${t('first')}" aria-label="${t('first')}">${icon(tool.icon, 18)}</button><h2>${name}</h2>
      ${many ? `<div class="kinds" role="group" aria-label="${t('version')}">${tool.variants.map((v) => `<button type="button" data-v="${esc(v.id)}">${esc(v.name[lang])}</button>`).join('')}</div><select aria-label="${t('version')}">${tool.variants.map((v) => `<option value="${esc(v.id)}">${esc(v.name[lang])}</option>`).join('')}</select>` : ''}
      <span class="gap"></span>${button('reload', 'reload', 'refresh', 'extra')}${button('copy', 'copy', 'link', 'extra')}${button('grow', solo === tool.id ? 'shrink' : 'grow', solo === tool.id ? 'shrink' : 'expand')}<a class="act" target="_blank" rel="noopener" title="${t('out')}" aria-label="${t('out')}">${icon('external', 17)}</a>${button('shut', 'shut', 'x')}`;
    el.querySelector('.wait a').textContent = t('out');
    if (pane.frame) pane.frame.title = tool.name[lang];
    sync(pane);
    status(pane, el.dataset.state);
  }
  function sync(pane) {
    const v = variantOf(pane.tool);
    for (const b of pane.el.querySelectorAll('[data-v]')) b.setAttribute('aria-pressed', String(b.dataset.v === v.id));
    const list = pane.el.querySelector('select');
    if (list) list.value = v.id;
    for (const a of pane.el.querySelectorAll('a')) a.href = v.url;
    if (pane.src && pane.src !== v.url) mount(pane);
  }
  function status(pane, state) {
    pane.el.dataset.state = state;
    pane.el.querySelector('.wait p').textContent = t(state === 'slow' ? 'slow' : 'opening')(pane.tool.name[lang]);
  }
  function mount(pane) {
    clearTimeout(pane.timer);
    pane.frame?.remove();
    const frame = document.createElement('iframe');
    frame.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox allow-downloads allow-modals');
    frame.allow = 'clipboard-write; fullscreen';
    frame.referrerPolicy = 'no-referrer';
    frame.title = pane.tool.name[lang];
    frame.addEventListener('load', () => {
      if (pane.frame !== frame) return;
      clearTimeout(pane.timer);
      status(pane, 'ready');
    });
    pane.frame = frame;
    pane.src = frame.src = variantOf(pane.tool).url;
    status(pane, 'loading');
    pane.timer = setTimeout(() => status(pane, 'slow'), 9000);
    pane.el.lastChild.append(frame);
  }
  const watcher = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      const pane = panes.get(entry.target.dataset.id);
      if (!entry.isIntersecting || !pane || pane.src) continue;
      setTimeout(() => { if (!pane.src && !pane.el.hidden && pane.el.isConnected) mount(pane); }, Math.max(0, open.indexOf(pane.tool.id)) * 160);
    }
  }, { root: mat, threshold: .15 });

  function make(id) {
    const tool = tools.get(id), el = document.createElement('section');
    el.className = 'pane';
    el.dataset.id = id;
    el.dataset.hue = tool.hue;
    el.dataset.state = 'loading';
    el.innerHTML = `<header></header><div class="body"><div class="wait"><span class="tile">${icon(tool.icon, 30, 1.5)}</span><p></p><a target="_blank" rel="noopener"></a></div></div>`;
    const pane = { el, tool, frame: null, src: '', timer: 0 };
    dress(pane);
    mat.append(el);
    watcher.observe(el);
    return pane;
  }
  function discard(id) {
    const pane = panes.get(id);
    if (!pane) return;
    clearTimeout(pane.timer);
    watcher.unobserve(pane.el);
    pane.el.remove();
    panes.delete(id);
  }
  const spots = () => new Map(open.map((id) => [id, panes.get(id).el.getBoundingClientRect()]));

  function lay(next, before = spots()) {
    const ids = [];
    for (const item of next) {
      const [id, v] = String(item).split(':'), tool = tools.get(id);
      if (!tool || ids.includes(id) || ids.length === MAX) continue;
      if (v && pick(tool, v)) chosen[id] = v;
      ids.push(id);
    }
    open = ids;
    if (solo) fill(null);
    open.forEach((id, i) => {
      const pane = panes.get(id) || make(id);
      panes.delete(id);
      panes.set(id, pane);
      pane.el.hidden = false;
      pane.el.style.order = i;
      pane.el.classList.toggle('lead', i === 0);
      sync(pane);
    });
    const parked = [...panes.keys()].filter((id) => !open.includes(id));
    let spare = panes.size - LIVE;
    for (const id of parked) {
      if (spare-- > 0 || tools.get(id).group === 'play') discard(id);
      else panes.get(id).el.hidden = true;
    }
    mat.dataset.n = open.length;
    $('empty').hidden = open.length > 0;
    if (!still.matches && !phone.matches) {
      for (const id of open) {
        const from = before.get(id);
        if (!from?.width) continue;
        const { el } = panes.get(id), to = el.getBoundingClientRect(), dx = from.left - to.left, dy = from.top - to.top;
        if (dx || dy) el.animate([{ transform: `translate3d(${dx}px,${dy}px,0)` }, { transform: 'none' }], { duration: 380, easing: 'cubic-bezier(.2,.8,.2,1)' });
      }
    }
    markSide();
    remember();
  }
  function remember() {
    saveStore();
    savePrefs();
    try { history.replaceState(null, '', open.length ? `#${open.map(token).join('+')}` : location.pathname + location.search); } catch {}
  }
  function fill(id) {
    const was = solo;
    solo = id;
    mat.classList.toggle('solo', !!id);
    for (const [key, pane] of panes) {
      pane.el.classList.toggle('alone', key === id);
      if (key === id || key === was) dress(pane);
    }
  }
  function visit(id) {
    visits[id] = (visits[id] || 0) + 1;
    savePrefs();
  }
  function show(id) {
    const { el } = panes.get(id);
    if (phone.matches) el.scrollIntoView({ inline: 'center', block: 'nearest', behavior: still.matches ? 'auto' : 'smooth' });
  }
  function add(item) {
    const id = item.split(':')[0];
    visit(id);
    if (open.includes(id)) lay(open.map((x) => (x === id ? item : x)));
    else {
      const before = open.map(token), out = open[MAX - 1];
      lay([...open.slice(0, MAX - 1), item]);
      if (out) toast(t('swapped')(nameOf(out)), () => lay(before));
    }
    show(id);
  }
  function setJob(job) {
    if (!job) return;
    leaveSearch();
    lay(job.set);
    mat.scrollTo({ left: 0 });
  }

  let toastTimer = 0;
  function toast(text, undo) {
    const el = $('toast');
    el.textContent = text;
    if (undo) {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = t('undo');
      b.addEventListener('click', () => { el.classList.remove('on'); undo(); });
      el.append(b);
    }
    el.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('on'), undo ? 6000 : 1800);
  }

  function chrome() {
    const dark = root.dataset.mode === 'dark', slim = body.classList.contains('slim');
    document.querySelector('meta[name="theme-color"]').content = dark ? '#12352d' : '#dce8dd';
    $('lang').textContent = lang === 'ar' ? 'EN' : 'ع';
    label($('lang'), t('language'));
    $('mode').innerHTML = icon(dark ? 'sun' : 'moon');
    label($('mode'), t(dark ? 'light' : 'dark'));
    $('slim').innerHTML = icon('sidebar');
    label($('slim'), t(slim ? 'full' : 'slim'));
    $('glass').innerHTML = icon('search');
    $('clear').innerHTML = icon('x', 16);
    label($('clear'), t('clear'));
    q.placeholder = t('search')(tools.size || '');
    q.setAttribute('aria-label', q.placeholder);
    $('keep').textContent = t('keep');
    $('save').textContent = t('save');
    $('label').setAttribute('aria-label', t('name'));
    $('sx').setAttribute('aria-label', t('width'));
    $('sy').setAttribute('aria-label', t('height'));
    $('empty').innerHTML = `${t('empty')}<p>${t('hint')}</p>`;
  }
  function setLang() {
    lang = lang === 'ar' ? 'en' : 'ar';
    root.lang = lang;
    root.dir = lang === 'ar' ? 'rtl' : 'ltr';
    savePrefs();
    chrome();
    if (!tools.size) return;
    drawJobs();
    drawTools();
    drawHits();
    markSide();
    panes.forEach(dress);
  }
  function setMode() {
    root.dataset.mode = root.dataset.mode === 'dark' ? 'light' : 'dark';
    savePrefs();
    chrome();
  }
  function setSlim(on) {
    body.classList.toggle('slim', on);
    store.slim = on;
    if (tools.size) saveStore();
    chrome();
  }

  const splits = { x: { el: $('sx'), at: 56, rest: 56 }, y: { el: $('sy'), at: 50, rest: 50 } };
  function divide(axis, value) {
    const split = splits[axis];
    split.at = Math.max(25, Math.min(75, value));
    mat.style.setProperty(`--${axis}`, split.at / 100);
    mat.style.setProperty(`--${axis}a`, `${split.at}fr`);
    mat.style.setProperty(`--${axis}b`, `${100 - split.at}fr`);
    split.el.setAttribute('aria-valuenow', Math.round(split.at));
    store[axis] = split.at;
  }
  for (const axis of ['x', 'y']) {
    const split = splits[axis], { el } = split;
    let frame = 0, next = 0, active = false;
    divide(axis, Number(store[axis]) || split.rest);
    const stop = () => {
      if (!active) return;
      active = false;
      el.classList.remove('on');
      mat.classList.remove('dragging');
      saveStore();
    };
    el.addEventListener('pointerdown', (e) => {
      el.setPointerCapture(e.pointerId);
      active = true;
      el.classList.add('on');
      mat.classList.add('dragging');
    });
    el.addEventListener('pointermove', (e) => {
      if (!active) return;
      const box = mat.getBoundingClientRect();
      const part = axis === 'y' ? (e.clientY - box.top) / box.height : (e.clientX - box.left) / box.width;
      next = 100 * (axis === 'x' && lang === 'ar' ? 1 - part : part);
      frame ||= requestAnimationFrame(() => { frame = 0; divide(axis, next); });
    });
    el.addEventListener('pointerup', stop);
    el.addEventListener('pointercancel', stop);
    el.addEventListener('dblclick', () => { divide(axis, split.rest); saveStore(); });
    el.addEventListener('keydown', (e) => {
      const step = axis === 'y' ? { ArrowUp: -3, ArrowDown: 3 }[e.key] : { ArrowLeft: -3, ArrowRight: 3 }[e.key] * (lang === 'ar' ? -1 : 1);
      if (!step) return;
      e.preventDefault();
      divide(axis, split.at + step);
      saveStore();
    });
  }

  mat.addEventListener('pointerdown', (e) => {
    const head = e.target.closest('.pane > header');
    if (!head || e.button || e.pointerType === 'touch' || open.length < 2 || solo || phone.matches || e.target.closest('a, select, button:not(.tile)')) return;
    const el = head.parentElement, id = el.dataset.id, boxes = spots();
    let moving = false, over = null;
    mat.classList.add('dragging');
    const move = (ev) => {
      const dx = ev.clientX - e.clientX, dy = ev.clientY - e.clientY;
      if (!moving) {
        if (Math.hypot(dx, dy) < 6) return;
        moving = true;
        head.setPointerCapture(ev.pointerId);
        el.classList.add('held');
      }
      el.style.transform = `translate3d(${dx}px,${dy}px,0)`;
      let now = null;
      for (const [key, box] of boxes) if (key !== id && ev.clientX > box.left && ev.clientX < box.right && ev.clientY > box.top && ev.clientY < box.bottom) now = key;
      if (now === over) return;
      if (over) panes.get(over).el.classList.remove('drop');
      if (now) panes.get(now).el.classList.add('drop');
      over = now;
    };
    const end = (ev) => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', end);
      window.removeEventListener('pointercancel', end);
      mat.classList.remove('dragging');
      if (over) panes.get(over)?.el.classList.remove('drop');
      if (!moving) return;
      const before = spots();
      el.style.transform = '';
      el.classList.remove('held');
      const target = ev.type === 'pointerup' ? over : null;
      lay(target ? open.map((x) => (x === id ? target : x === target ? id : x)) : open, before);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', end);
    window.addEventListener('pointercancel', end);
  });

  function choose(pane, id) {
    chosen[pane.tool.id] = id;
    sync(pane);
    remember();
  }
  mat.addEventListener('click', async (e) => {
    if (e.target.id === 'retry') { start(); return; }
    const el = e.target.closest('.pane'), hit = e.target.closest('button, a');
    if (!el || !hit) return;
    const id = el.dataset.id, pane = panes.get(id);
    if (hit.tagName === 'A') { visit(id); return; }
    if (hit.dataset.v) { choose(pane, hit.dataset.v); return; }
    const act = hit.dataset.do;
    if (act === 'first') lay([id, ...open.filter((x) => x !== id)]);
    if (act === 'reload') mount(pane);
    if (act === 'grow') { fill(solo === id ? null : id); el.querySelector('.grow').focus(); }
    if (act === 'shut') { lay(open.filter((x) => x !== id)); discard(id); }
    if (act === 'copy') {
      try { await navigator.clipboard.writeText(variantOf(pane.tool).url); toast(t('copied')); } catch { toast(t('noCopy')); }
    }
  });
  mat.addEventListener('change', (e) => { if (e.target.tagName === 'SELECT') choose(panes.get(e.target.closest('.pane').dataset.id), e.target.value); });

  jobsEl.addEventListener('click', (e) => {
    const drop = e.target.closest('[data-drop]'), job = e.target.closest('.job');
    if (job) setJob(everyJob()[job.dataset.i]);
    if (!drop) return;
    const at = Number(drop.dataset.drop), [gone] = mine.splice(at, 1);
    const refresh = () => { saveStore(); drawJobs(); markSide(); };
    refresh();
    toast(t('dropped'), () => { mine.splice(at, 0, gone); refresh(); });
  });
  toolsEl.addEventListener('click', (e) => {
    const id = e.target.closest('li')?.dataset.id;
    if (!id) return;
    if (e.target.closest('.end')) {
      if (!pinned.delete(id)) pinned.add(id);
      savePrefs();
      drawTools();
      markSide();
      toolsEl.querySelector(`[data-id="${CSS.escape(id)}"] .end`).focus({ preventScroll: true });
    } else if (e.target.closest('.tool')) {
      const on = open.includes(id);
      body.classList.remove('browsing');
      if (on && !phone.matches) { lay(open.filter((x) => x !== id)); discard(id); } else add(token(id));
    }
  });

  const warmed = new Set();
  function warm(ids) {
    for (const id of ids) {
      if (panes.has(id)) continue;
      const { origin } = new URL(variantOf(tools.get(id)).url);
      if (warmed.has(origin)) continue;
      warmed.add(origin);
      const link = document.createElement('link');
      link.rel = 'preconnect';
      link.href = origin;
      document.head.append(link);
    }
  }
  let warmTimer = 0;
  shelf.addEventListener('pointerover', (e) => {
    const job = e.target.closest('.job'), id = e.target.closest('[data-id]')?.dataset.id;
    clearTimeout(warmTimer);
    if (job || id) warmTimer = setTimeout(() => warm(job ? idsOf(everyJob()[job.dataset.i]?.set || []) : [id]), 60);
  });

  $('keep').addEventListener('click', () => {
    $('keep').hidden = true;
    $('naming').hidden = false;
    $('label').value = open.map(nameOf).join(' + ').slice(0, 60);
    $('label').select();
  });
  $('naming').addEventListener('submit', (e) => {
    e.preventDefault();
    const typed = $('label').value.trim(), auto = open.map(nameOf).join(' + ').slice(0, 60);
    mine.push({ id: `mine-${Date.now()}`, name: typed === auto ? '' : typed, set: open.map(token) });
    saveStore();
    drawJobs();
    markSide();
    toast(t('saved'));
  });
  $('label').addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    e.stopPropagation();
    markSide();
    $('keep').focus();
  });

  $('lang').addEventListener('click', setLang);
  $('mode').addEventListener('click', setMode);
  $('slim').addEventListener('click', () => setSlim(!body.classList.contains('slim')));
  $('clear').addEventListener('click', () => {
    leaveSearch();
    if (phone.matches) q.blur(); else q.focus();
  });
  $('find').addEventListener('submit', (e) => e.preventDefault());
  q.addEventListener('focus', () => {
    body.classList.add('browsing');
    if (body.classList.contains('slim')) setSlim(false);
  });
  q.addEventListener('input', drawHits);
  q.addEventListener('keydown', (e) => {
    if (e.isComposing) return;
    if (e.key === 'Enter') { e.preventDefault(); take(sel, e.shiftKey); }
    if (hits.length && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      e.preventDefault();
      aim((sel + (e.key === 'ArrowDown' ? 1 : -1) + hits.length) % hits.length);
    }
  });
  hitsEl.addEventListener('pointermove', (e) => {
    const row = e.target.closest('.hit');
    if (row && Number(row.dataset.i) !== sel) aim(Number(row.dataset.i));
  });
  hitsEl.addEventListener('click', (e) => {
    const row = e.target.closest('.hit');
    if (row) take(Number(row.dataset.i), e.ctrlKey || e.metaKey);
  });

  document.addEventListener('keydown', (e) => {
    if (e.isComposing) return;
    if ((e.ctrlKey || e.metaKey) && e.code === 'KeyK') { e.preventDefault(); q.focus(); q.select(); return; }
    if (e.altKey && !e.ctrlKey && !e.metaKey) {
      const digit = /^Digit([1-9])$/.exec(e.code);
      const run = digit ? () => setJob(everyJob()[digit[1] - 1]) : { KeyL: setLang, KeyM: setMode, KeyB: () => $('slim').click() }[e.code];
      if (run && !e.repeat) { e.preventDefault(); run(); }
      return;
    }
    if (e.key === 'Escape') {
      if (q.value || body.classList.contains('browsing') && phone.matches) { leaveSearch(); if (phone.matches) q.blur(); }
      else if (solo) fill(null);
      return;
    }
    if (e.ctrlKey || e.metaKey || e.target.matches('input, select, textarea')) return;
    if (e.key === '/') { e.preventDefault(); q.focus(); }
    else if (e.key.length === 1 && e.key !== ' ') q.focus();
  });

  const fromHash = () => { try { return decodeURIComponent(location.hash.slice(1)).split('+').filter((x) => tools.has(x.split(':')[0])); } catch { return []; } };
  window.addEventListener('hashchange', () => { const set = fromHash(); if (set.length) lay(set); });

  async function load(path) {
    const response = await fetch(path);
    if (!response.ok) throw new Error(`${path} ${response.status}`);
    return response.json();
  }
  async function start() {
    try {
      const [data, list] = await Promise.all([load('fihrist.json'), load('jobs.json').catch(() => [])]);
      build(data);
      jobs = list.filter((job) => idsOf(job.set).length);
      chrome();
      drawJobs();
      drawTools();
      if (q.value) drawHits();
      const linked = fromHash();
      lay(linked.length ? linked : Array.isArray(store.open) ? store.open : jobs[0]?.set || []);
    } catch (error) {
      console.error(error);
      $('empty').hidden = false;
      $('empty').innerHTML = `${t('fail')}<p>${t('failHint')}</p><button type="button" id="retry">${t('retry')}</button>`;
    }
  }

  if (store.slim) body.classList.add('slim');
  chrome();
  start();
  if (hover.matches && !phone.matches && !store.slim) q.focus({ preventScroll: true });
  if ('serviceWorker' in navigator && window.self === window.top && location.protocol === 'https:') window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
})();
