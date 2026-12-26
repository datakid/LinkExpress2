(() => {
  const $ = id => document.getElementById(id);
  const root = document.documentElement;
  const icon = window.LX_ICON;
  const field = window.LX_FIELD;
  const prefs = window.LX_PREFS;
  const PREFS_KEY = 'linkexpress-prefs-v3';
  const DATA_KEY = 'linkexpress-fihrist-v1';
  const PIGMENTS = new Set(['bone', 'verdigris', 'tyrian', 'lapis', 'madder', 'orpiment', 'indigo', 'malachite']);
  const NEW_MS = 14 * 864e5;
  const MAX_FRAMES = 4;
  const mac = /Mac|iPhone|iPad/.test(navigator.platform);
  const ALT = mac ? '⌥' : 'Alt ';
  const MOD = mac ? '⌘' : 'Ctrl ';

  const STR = {
    ar: {
      search: n => `ابحث في ${n} أداة`, all: 'الكل', pinned: 'المثبّتة', fresh: 'جديد', closed: 'مغلق', open: 'فتح', actions: 'الإجراءات',
      copy: 'نسخ الرابط', copied: 'تم نسخ الرابط', copyFail: 'تعذّر نسخ الرابط', pin: 'تثبيت', unpin: 'إلغاء التثبيت', reload: 'إعادة تحميل المعاينة', phone: 'عرض بحجم الهاتف', desktop: 'عرض بحجم سطح المكتب',
      wide: 'توسيع المعاينة', narrow: 'إظهار القائمة', nextVersion: 'النسخة التالية', language: 'English', light: 'الوضع الفاتح', dark: 'الوضع الداكن',
      soundOn: 'تشغيل الصوت', soundOff: 'إيقاف الصوت', motionOff: 'تقليل الحركة', motionOn: 'تشغيل الحركة', refresh: 'تحديث قائمة الأدوات', refreshed: 'القائمة محدّثة', refreshFail: 'تعذّر تحديث القائمة',
      copyAll: 'نسخ كل الروابط', copiedAll: 'تم نسخ كل الروابط', filter: 'ابحث في الإجراءات', none: 'لا توجد إجراءات مطابقة', loading: 'جارٍ فتح المعاينة', slow: 'لم تكتمل المعاينة. افتح الأداة في تبويب جديد.',
      openTab: 'فتح في تبويب جديد', emptyHint: 'لا توجد أداة مطابقة. جرّب اسماً آخر.', searchAll: 'البحث في كل الأقسام', clear: 'مسح البحث', failTitle: 'تعذّر تحميل القائمة', failHint: 'تحقق من الاتصال ثم أعد المحاولة.', retry: 'إعادة المحاولة'
    },
    en: {
      search: n => `Search ${n} tools`, all: 'All', pinned: 'Pinned', fresh: 'New', closed: 'Closed', open: 'Open', actions: 'Actions',
      copy: 'Copy link', copied: 'Link copied', copyFail: 'Could not copy the link', pin: 'Pin', unpin: 'Unpin', reload: 'Reload preview', phone: 'Show at phone size', desktop: 'Show at desktop size',
      wide: 'Expand preview', narrow: 'Show the list', nextVersion: 'Next version', language: 'العربية', light: 'Light appearance', dark: 'Dark appearance',
      soundOn: 'Turn sound on', soundOff: 'Turn sound off', motionOff: 'Reduce motion', motionOn: 'Turn motion on', refresh: 'Refresh tool list', refreshed: 'Tool list is up to date', refreshFail: 'Could not refresh the tool list',
      copyAll: 'Copy all links', copiedAll: 'All links copied', filter: 'Search actions', none: 'No matching actions', loading: 'Opening preview', slow: 'The preview did not finish loading. Open the tool in a new tab.',
      openTab: 'Open in new tab', emptyHint: 'No matching tool. Try another name.', searchAll: 'Search every group', clear: 'Clear search', failTitle: 'The tool list did not load', failHint: 'Check your connection, then try again.', retry: 'Try again'
    }
  };

  const state = {
    lang: root.lang, group: 'all', sel: -1, items: [], cur: null,
    pinned: new Set(Array.isArray(prefs.pinned) ? prefs.pinned : []),
    visits: prefs.visits || {}, variants: prefs.variants || {},
    view: prefs.view === 'phone' ? 'phone' : 'desktop', sound: !!prefs.sound, low: prefs.perf === 'low'
  };
  let groups = [], entries = [], rawData = '';

  const searchEl = $('search'), scrollEl = $('scroll'), rowsEl = $('rows'), pillEl = $('pill'), emptyEl = $('empty');
  const menuEl = $('menu'), menuListEl = $('menu-list'), menuSearchEl = $('menu-search'), actionsEl = $('actions');
  const framesEl = $('frames'), sheetEl = $('sheet'), waitingOpenEl = $('waiting-open');
  const t = key => STR[state.lang][key];
  const other = () => state.lang === 'ar' ? 'en' : 'ar';

  function save() {
    Object.assign(prefs, {
      lang: state.lang, mode: root.dataset.mode, pinned: [...state.pinned], visits: state.visits, variants: state.variants,
      view: state.view, sound: state.sound, perf: state.low ? 'low' : 'high'
    });
    if (state.cur) { prefs.last = state.cur.e.id; prefs.lastPigment = state.cur.e.pigment; }
    try { localStorage.setItem(PREFS_KEY, JSON.stringify(prefs)); } catch (e) {}
  }
  let saveTimer = 0;
  function saveSoon() { clearTimeout(saveTimer); saveTimer = setTimeout(save, 400); }

  const STRIP = /[\u0610-\u061A\u0640\u064B-\u065F\u0670\u06D6-\u06ED]/;
  const FOLD = { 'أ': 'ا', 'إ': 'ا', 'آ': 'ا', 'ٱ': 'ا', 'ى': 'ي', 'ئ': 'ي', 'ء': '', 'ة': 'ه', 'ؤ': 'و' };
  function fold(input) {
    const src = String(input || '');
    const map = [];
    let text = '';
    for (let i = 0; i < src.length; i++) {
      const c = src[i];
      if (STRIP.test(c)) continue;
      const code = c.charCodeAt(0);
      const f = code >= 0x660 && code <= 0x669 ? String(code - 0x660) : FOLD[c] ?? c.toLowerCase();
      for (const ch of f) { text += ch; map.push(i); }
    }
    return { src, text, map };
  }
  const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  function highlight(f, tokens) {
    for (const q of tokens) {
      const i = f.text.indexOf(q);
      if (i < 0) continue;
      const a = f.map[i], b = f.map[i + q.length] ?? f.src.length;
      return `${esc(f.src.slice(0, a))}<mark>${esc(f.src.slice(a, b))}</mark>${esc(f.src.slice(b))}`;
    }
    return esc(f.src);
  }

  function safeUrl(value) {
    try { const u = new URL(value); return u.protocol === 'https:' || u.protocol === 'http:' ? value : null; } catch (e) { return null; }
  }

  function build(json) {
    groups = json.groups.filter(g => g && g.id);
    const known = new Set(groups.map(g => g.id));
    entries = [];
    for (const tool of json.tools) {
      if (!tool || !tool.id) continue;
      const source = Array.isArray(tool.variants) && tool.variants.length ? tool.variants : [{ id: 'main', url: tool.url }];
      const def = source[tool.def | 0];
      const variants = source.filter(v => v && safeUrl(v.url)).map(v => ({
        id: v.id || 'main', url: v.url, isDef: v === def,
        ar: v.ar || tool.ar || tool.en, en: v.en || tool.en || tool.ar, dar: v.dar || tool.dar || '', den: v.den || tool.den || ''
      }));
      if (!variants.length) continue;
      if (!known.has(tool.group)) {
        if (!known.has('_other')) { groups.push({ id: '_other', ar: 'أخرى', en: 'Other', icon: 'grid' }); known.add('_other'); }
      }
      const since = Date.parse(tool.since || '');
      const age = Date.now() - since;
      const ar = fold(tool.ar || tool.en), en = fold(tool.en || tool.ar);
      const fields = [{ s: ar.text, w: 1 }, { s: en.text, w: 1 }];
      for (const a of tool.aliases || []) fields.push({ s: fold(a).text, w: 0.92 });
      for (const v of source) {
        const id = v && v.id;
        if (!id || variants.length < 2) continue;
        for (const a of [v.ar, v.en, ...(v.aliases || [])]) if (a) fields.push({ s: fold(a).text, w: 0.86, v: id });
        for (const d of [v.dar, v.den]) if (d) fields.push({ s: fold(d).text, w: 0.42, v: id });
      }
      for (const d of [tool.dar, tool.den]) if (d) fields.push({ s: fold(d).text, w: 0.45 });
      for (const v of variants) fields.push({ s: new URL(v.url).hostname, w: 0.35, v: variants.length > 1 ? v.id : null });
      entries.push({
        id: tool.id, group: known.has(tool.group) ? tool.group : '_other', pigment: PIGMENTS.has(tool.pigment) ? tool.pigment : 'bone',
        icon: window.LX_TOOL_ICONS[tool.id] || tool.icon || 'grid', closed: !!tool.closed, fresh: age >= 0 && age < NEW_MS,
        ar, en, variants, fields, node: null
      });
    }
    $('brand').title = `${json.format}, ${json.revision ?? ''}, ${json.updated ?? ''}`;
  }

  const variantOf = (e, hint) => e.variants.find(v => v.id === (hint || state.variants[e.id])) || e.variants.find(v => v.isDef) || e.variants[0];

  function scoreToken(e, q) {
    let best = 0, variant = null;
    for (const f of e.fields) {
      const i = f.s.indexOf(q);
      if (i < 0) continue;
      const base = f.s === q ? 1000 : i === 0 ? 860 : f.s[i - 1] === ' ' ? 740 : q.length > 1 ? 480 : 0;
      const value = base * f.w;
      if (value > best) { best = value; variant = f.v || null; }
    }
    return { best, variant };
  }
  function fuzzy(text, q) {
    let at = -1, gaps = 0;
    for (const c of q) {
      const i = text.indexOf(c, at + 1);
      if (i < 0) return 0;
      if (at >= 0) gaps += i - at - 1;
      at = i;
    }
    return Math.max(0, 300 - gaps * 25);
  }
  function find(query, pool) {
    const tokens = query.split(/\s+/);
    const hits = [];
    for (const e of pool) {
      const whole = scoreToken(e, query);
      let total = whole.best ? whole.best + 200 : 0, hint = whole.variant;
      if (!total && tokens.length > 1) {
        let sum = 0;
        for (const q of tokens) {
          const m = scoreToken(e, q);
          if (!m.best) { sum = 0; break; }
          sum += m.best;
          if (m.variant) hint = m.variant;
        }
        total = sum / tokens.length;
      }
      if (total) hits.push({ e, hint, total });
    }
    if (!hits.length && query.length > 2) {
      for (const e of pool) {
        const total = Math.max(fuzzy(e.ar.text, query), fuzzy(e.en.text, query));
        if (total) hits.push({ e, hint: null, total });
      }
    }
    for (const h of hits) h.total += Math.min(90, 28 * Math.log2(1 + (state.visits[h.e.id] || 0))) + (state.pinned.has(h.e.id) ? 60 : 0) - (h.e.closed ? 80 : 0);
    return hits.sort((a, b) => b.total - a.total);
  }

  function rowNode(e) {
    if (e.node) return e.node;
    const n = document.createElement('div');
    n.className = 'row';
    n.id = `tool-${e.id}`;
    n.dataset.pigment = e.pigment;
    n.setAttribute('role', 'option');
    n.innerHTML = `<span class="chip">${icon(e.icon, 23, 1.6)}</span><span class="names"><b dir="auto"></b><i dir="auto"></i></span><span class="meta"></span>`;
    n._e = e;
    e.node = n;
    return n;
  }
  function paintRow(item, index, tokens) {
    const { e } = item;
    const n = rowNode(e);
    const v = variantOf(e, item.hint);
    n.className = `row${e.closed ? ' closed' : ''}${index < 9 ? ' numbered' : ''}`;
    n.setAttribute('aria-selected', 'false');
    const names = n.children[1];
    names.children[0].innerHTML = highlight(e[state.lang], tokens);
    names.children[1].innerHTML = item.hint ? esc(v[state.lang]) : highlight(e[other()], tokens);
    let meta = '';
    if (e.fresh) meta += `<span class="fresh">${t('fresh')}</span>`;
    if (e.closed) meta += `<span>${t('closed')}</span>`;
    if (state.pinned.has(e.id)) meta += icon('pin', 13, 2);
    if (e.variants.length > 1) meta += `<span class="pips">${e.variants.map(x => `<u${x === v ? ' class="on"' : ''}></u>`).join('')}</span>`;
    if (index < 9) meta += `<kbd class="num">${index + 1}</kbd>`;
    n.lastChild.innerHTML = meta;
    return n;
  }

  function render(options = {}) {
    const query = fold(searchEl.value.trim()).text;
    const pool = state.group === 'all' ? entries : entries.filter(e => e.group === state.group);
    const sections = [];
    if (query) {
      sections.push({ items: find(query, pool) });
    } else if (state.group === 'all') {
      const pinned = pool.filter(e => state.pinned.has(e.id));
      if (pinned.length) sections.push({ title: t('pinned'), items: pinned.map(e => ({ e })) });
      for (const g of groups) {
        const list = pool.filter(e => e.group === g.id && !state.pinned.has(e.id));
        if (list.length) sections.push({ title: g[state.lang] || g.en, items: list.map(e => ({ e })) });
      }
    } else {
      sections.push({ items: pool.map(e => ({ e })) });
    }
    state.items = sections.flatMap(s => s.items);
    const tokens = query ? [query, ...query.split(/\s+/)] : [];
    let index = 0;
    rowsEl.replaceChildren(...sections.filter(s => s.items.length).map(s => {
      const el = document.createElement('div');
      el.className = `list-section${s.title ? ' titled' : ''}`;
      el.setAttribute('role', 'group');
      if (s.title) {
        const h = document.createElement('h2');
        h.innerHTML = `<span>${esc(s.title)}</span><span>${s.items.length}</span>`;
        el.append(h);
        el.setAttribute('aria-label', s.title);
      }
      for (const item of s.items) el.append(paintRow(item, index++, tokens));
      return el;
    }));
    $('clear').hidden = !searchEl.value;
    emptyEl.hidden = state.items.length > 0;
    if (!state.items.length) {
      emptyEl.innerHTML = `<strong dir="auto">${esc(searchEl.value.trim())}</strong><p>${t('emptyHint')}</p>${state.group !== 'all' ? `<button type="button" id="search-all">${t('searchAll')}</button>` : ''}`;
      state.sel = -1;
      pillEl.classList.remove('on');
      searchEl.removeAttribute('aria-activedescendant');
      return;
    }
    let at = options.keep ? state.items.findIndex(i => i.e.id === options.keep) : 0;
    if (at < 0) at = 0;
    if (!options.keep) scrollEl.scrollTop = 0;
    state.sel = -1;
    select(at, { snap: true, silent: true });
  }

  function select(index, options = {}) {
    const item = state.items[index];
    if (!item) return;
    const before = state.items[state.sel];
    if (before) { before.e.node.classList.remove('active'); before.e.node.setAttribute('aria-selected', 'false'); }
    const n = item.e.node;
    const changed = state.sel !== index;
    state.sel = index;
    n.classList.add('active');
    n.setAttribute('aria-selected', 'true');
    searchEl.setAttribute('aria-activedescendant', n.id);
    pillEl.classList.toggle('snap', !!options.snap);
    pillEl.style.transform = `translate3d(0,${n.offsetTop}px,0)`;
    pillEl.classList.add('on');
    if (index === 0) scrollEl.scrollTop = 0;
    else n.scrollIntoView({ block: 'nearest' });
    if (changed && !options.silent) tick();
    aim();
    show(item.e, variantOf(item.e, item.hint));
  }

  const stacked = matchMedia('(max-width: 860px)');
  function aim() {
    const rtl = root.dir === 'rtl', dir = rtl ? -1 : 1, far = rtl ? innerWidth : 0;
    const box = $('panel').getBoundingClientRect();
    if (stacked.matches) { field.aim(far, box.top, dir); return; }
    const item = state.items[state.sel];
    if (!box.width || !item) { field.aim(far, innerHeight / 2, dir); return; }
    const row = item.e.node.getBoundingClientRect();
    field.aim(rtl ? box.left : box.right, Math.max(0, Math.min(innerHeight, row.top + row.height / 2)), dir);
  }
  function fitName() {
    const el = $('title'), name = $('name');
    const wide = document.body.classList.contains('is-wide');
    const cap = stacked.matches ? Math.min(60, innerWidth * 0.15) : Math.min(132, innerWidth * 0.1, innerHeight * (wide ? 0.08 : 0.14));
    el.style.setProperty('--cap', `${cap}px`);
    el.style.fontSize = `${cap}px`;
    const ratio = el.clientWidth / (name.offsetWidth || 1);
    if (ratio < 1) el.style.fontSize = `${Math.max(24, Math.floor(cap * ratio * 0.99))}px`;
  }

  function show(e, v, now) {
    const same = state.cur && state.cur.e === e && state.cur.v === v;
    const moved = !state.cur || state.cur.e !== e;
    state.cur = { e, v };
    paintStage();
    if (same) return;
    root.dataset.pigment = e.pigment;
    document.querySelector('meta[name="theme-color"]').content = getComputedStyle(root).getPropertyValue('--p').trim();
    field.to(e.pigment);
    if (moved && !state.low) {
      const el = $('title');
      el.getAnimations().forEach(a => a.cancel());
      el.animate([{ opacity: 0, transform: `translateX(${root.dir === 'rtl' ? 56 : -56}px)` }, { opacity: 1, transform: 'none' }], { duration: matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : 460, easing: 'cubic-bezier(0.16,1,0.3,1)' });
    }
    queuePreview(now ? 0 : 170);
    saveSoon();
  }

  function paintStage() {
    if (!state.cur) return;
    const { e, v } = state.cur;
    const lang = state.lang;
    $('name').textContent = e[lang].src;
    fitName();
    $('other').textContent = e[other()].src === e[lang].src ? '' : e[other()].src;
    $('desc').textContent = lang === 'ar' ? v.dar : v.den;
    $('url').textContent = v.url.replace(/^https?:\/\//, '').replace(/\/$/, '');
    $('open').href = v.url;
    waitingOpenEl.href = v.url;
    const pinned = state.pinned.has(e.id);
    $('pin').setAttribute('aria-pressed', String(pinned));
    label($('pin'), t(pinned ? 'unpin' : 'pin'), `${ALT}P`);
    $('tabs').innerHTML = e.variants.length > 1 ? e.variants.map(x => `<button type="button" class="tab" data-v="${esc(x.id)}" aria-pressed="${x === v}">${esc(x[lang])}</button>`).join('') : '';
  }

  function chooseVariant(id) {
    const { e } = state.cur;
    const v = e.variants.find(x => x.id === id);
    if (!v) return;
    state.variants[e.id] = v.id;
    const index = state.items.findIndex(i => i.e === e);
    if (index >= 0) {
      const item = state.items[index];
      item.hint = null;
      const q = fold(searchEl.value.trim()).text;
      paintRow(item, index, q ? [q] : []);
      if (index === state.sel) { e.node.classList.add('active'); e.node.setAttribute('aria-selected', 'true'); }
    }
    tick();
    show(e, v, true);
  }
  function cycleVariant(step) {
    if (!state.cur) return;
    const { e, v } = state.cur;
    if (e.variants.length < 2) return;
    chooseVariant(e.variants[(e.variants.indexOf(v) + step + e.variants.length) % e.variants.length].id);
  }

  const pool = new Map();
  let previewTimer = 0;
  function queuePreview(delay) {
    clearTimeout(previewTimer);
    const url = state.cur.v.url;
    const ready = pool.get(url);
    if (ready && ready.state === 'ready') { reveal(); return; }
    reveal();
    previewTimer = setTimeout(mount, delay);
  }
  function mount() {
    if (!state.cur || !framesEl.clientWidth) return;
    const url = state.cur.v.url;
    let f = pool.get(url);
    if (f) {
      pool.delete(url);
      pool.set(url, f);
    } else {
      const slot = document.createElement('div');
      slot.className = 'slot';
      const frame = document.createElement('iframe');
      frame.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox allow-downloads allow-modals');
      frame.referrerPolicy = 'no-referrer';
      frame.allow = 'clipboard-write';
      frame.title = state.cur.e[state.lang].src;
      f = { slot, frame, state: 'loading', timer: 0 };
      pool.set(url, f);
      frame.addEventListener('load', () => { clearTimeout(f.timer); f.state = 'ready'; reveal(); });
      load(f, url);
      slot.append(frame);
      framesEl.append(slot);
      while (pool.size > MAX_FRAMES) {
        const [oldUrl, old] = pool.entries().next().value;
        clearTimeout(old.timer);
        old.slot.remove();
        pool.delete(oldUrl);
      }
    }
    reveal();
  }
  function load(f, url) {
    clearTimeout(f.timer);
    f.state = 'loading';
    f.frame.src = url;
    f.timer = setTimeout(() => { if (f.state === 'loading') { f.state = 'slow'; reveal(); } }, 9000);
  }
  function reveal() {
    if (!state.cur) return;
    const url = state.cur.v.url;
    const f = pool.get(url);
    const status = f ? f.state : 'loading';
    for (const [u, x] of pool) x.slot.classList.toggle('on', u === url && status === 'ready');
    sheetEl.classList.toggle('ready', status === 'ready');
    sheetEl.classList.toggle('loading', status === 'loading');
    $('waiting-text').textContent = t(status === 'slow' ? 'slow' : 'loading');
    waitingOpenEl.hidden = status !== 'slow';
  }
  function reload() {
    if (!state.cur) return;
    const f = pool.get(state.cur.v.url);
    if (f) load(f, state.cur.v.url);
    else mount();
    reveal();
  }
  function fit() {
    const w = framesEl.clientWidth, h = framesEl.clientHeight;
    if (!w || !h) return;
    const phone = state.view === 'phone';
    const fw = phone ? 390 : Math.max(w, 1200);
    const scale = phone ? Math.min(1, (h - 40) / 844) : w / fw;
    const fh = phone ? 844 : h / scale;
    const set = (k, v) => framesEl.style.setProperty(k, v);
    set('--fw', `${fw}px`);
    set('--fh', `${fh}px`);
    set('--fs', scale);
    set('--fx', phone ? `${(w - fw * scale) / 2}px` : '0px');
    set('--fy', phone ? `${(h - fh * scale) / 2}px` : '0px');
    framesEl.classList.toggle('phone', phone);
    if (state.cur && !pool.has(state.cur.v.url)) queuePreview(170);
  }

  const warmed = new Set();
  let warmTimer = 0;
  function warm(e) {
    clearTimeout(warmTimer);
    warmTimer = setTimeout(() => {
      const origin = new URL(variantOf(e).url).origin;
      if (warmed.has(origin)) return;
      warmed.add(origin);
      const link = document.createElement('link');
      link.rel = 'preconnect';
      link.href = origin;
      document.head.append(link);
    }, 60);
  }

  let audio = null;
  function tick() {
    if (!state.sound) return;
    if (!audio) audio = new AudioContext();
    if (audio.state === 'suspended') audio.resume();
    const now = audio.currentTime, osc = audio.createOscillator(), gain = audio.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(180, now + 0.035);
    gain.gain.setValueAtTime(0.045, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
    osc.connect(gain).connect(audio.destination);
    osc.start(now);
    osc.stop(now + 0.05);
  }

  let toastTimer = 0;
  function toast(text) {
    const el = $('toast');
    el.textContent = text;
    el.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('on'), 1700);
  }
  async function copy(text, done) {
    try { await navigator.clipboard.writeText(text); toast(done); return; } catch (e) {}
    const back = document.activeElement;
    const area = document.createElement('textarea');
    area.value = text;
    area.style.cssText = 'position:fixed;opacity:0';
    document.body.append(area);
    area.select();
    const ok = document.execCommand('copy');
    area.remove();
    if (back) back.focus();
    toast(ok ? done : t('copyFail'));
  }

  function visited() {
    const id = state.cur.e.id;
    state.visits[id] = (state.visits[id] || 0) + 1;
    save();
  }
  function open() {
    if (!state.cur) return;
    visited();
    window.open(state.cur.v.url, '_blank', 'noopener');
  }
  function togglePin() {
    if (!state.cur) return;
    const id = state.cur.e.id;
    if (!state.pinned.delete(id)) state.pinned.add(id);
    save();
    render({ keep: id });
    paintStage();
  }
  function transition(change) {
    if (document.startViewTransition && !state.low) document.startViewTransition(change);
    else change();
  }
  function toggleMode() {
    transition(() => { root.dataset.mode = root.dataset.mode === 'dark' ? 'light' : 'dark'; paintChrome(); save(); });
  }
  function toggleLang() {
    transition(() => {
      state.lang = other();
      root.lang = state.lang;
      root.dir = state.lang === 'ar' ? 'rtl' : 'ltr';
      paintChrome();
      if (entries.length) render({ keep: state.cur && state.cur.e.id });
      paintStage();
      reveal();
      save();
    });
  }
  function toggleView() { state.view = state.view === 'phone' ? 'desktop' : 'phone'; fit(); paintChrome(); save(); }
  function toggleWide() {
    closeMenu(false);
    document.body.classList.toggle('is-wide');
    paintChrome();
    fitName();
    aim();
    if (!document.body.classList.contains('is-wide')) focusSearch();
  }
  function toggleLow() { state.low = !state.low; field.setLow(state.low); save(); }

  function label(el, text, key) {
    el.setAttribute('aria-label', text);
    el.title = key ? `${text}  ${key}` : text;
  }
  function paintChrome() {
    const wide = document.body.classList.contains('is-wide');
    const dark = root.dataset.mode === 'dark';
    searchEl.placeholder = t('search')(entries.length || '');
    searchEl.setAttribute('aria-label', searchEl.placeholder);
    menuSearchEl.placeholder = t('filter');
    menuSearchEl.setAttribute('aria-label', t('filter'));
    menuEl.setAttribute('aria-label', t('actions'));
    $('list').setAttribute('aria-label', t('all'));
    $('actions-label').textContent = t('actions');
    $('actions-key').textContent = `${MOD}K`;
    $('open-label').textContent = t('open');
    waitingOpenEl.textContent = t('openTab');
    $('lang').textContent = state.lang === 'ar' ? 'EN' : 'ع';
    label($('lang'), t('language'), `${ALT}L`);
    $('mode').innerHTML = icon(dark ? 'sun' : 'moon');
    label($('mode'), t(dark ? 'light' : 'dark'), `${ALT}M`);
    $('view').innerHTML = icon(state.view === 'phone' ? 'monitor' : 'phone');
    label($('view'), t(state.view === 'phone' ? 'desktop' : 'phone'), `${ALT}S`);
    $('wide').innerHTML = icon(wide ? 'shrink' : 'expand');
    label($('wide'), t(wide ? 'narrow' : 'wide'), `${ALT}F`);
    $('reload').innerHTML = icon('refresh');
    label($('reload'), t('reload'), `${ALT}R`);
    $('copy').innerHTML = icon('link', 20);
    label($('copy'), t('copy'), `${ALT}C`);
    $('pin').innerHTML = icon('pin', 20);
    label($('clear'), t('clear'), 'Esc');
    paintGroups();
  }
  function paintGroups() {
    const all = [{ id: 'all', ar: STR.ar.all, en: STR.en.all, icon: 'grid' }, ...groups];
    $('groups').innerHTML = all.map(g => {
      const name = esc(g[state.lang] || g.en || g.id);
      return `<button type="button" class="group" data-g="${esc(g.id)}" aria-label="${name}" title="${name}" aria-pressed="${g.id === state.group}">${icon(window.LX_GROUP_ICONS[g.id] || g.icon, 17)}<span>${name}</span></button>`;
    }).join('');
  }
  function setGroup(id) {
    state.group = id;
    paintGroups();
    render();
  }
  function cycleGroup(step) {
    const ids = ['all', ...groups.map(g => g.id)];
    setGroup(ids[(ids.indexOf(state.group) + step + ids.length) % ids.length]);
  }

  let menuItems = [], menuSel = 0;
  function actionList() {
    const list = [];
    if (state.cur) {
      const { e } = state.cur;
      list.push({ icon: 'external', text: t('open'), key: '↵', run: open });
      list.push({ icon: 'link', text: t('copy'), key: `${ALT}C`, run: () => copy(state.cur.v.url, t('copied')) });
      list.push({ icon: 'pin', text: t(state.pinned.has(e.id) ? 'unpin' : 'pin'), key: `${ALT}P`, run: togglePin });
      if (e.variants.length > 1) list.push({ icon: 'swap', text: t('nextVersion'), key: `${ALT}V`, run: () => cycleVariant(1) });
      if (framesEl.clientWidth) {
        list.push({ icon: 'refresh', text: t('reload'), key: `${ALT}R`, run: reload });
        list.push({ icon: state.view === 'phone' ? 'monitor' : 'phone', text: t(state.view === 'phone' ? 'desktop' : 'phone'), key: `${ALT}S`, run: toggleView });
        list.push({ icon: 'expand', text: t('wide'), key: `${ALT}F`, run: toggleWide });
      }
      list.push(null);
    }
    const dark = root.dataset.mode === 'dark';
    list.push({ icon: 'globe', text: t('language'), key: `${ALT}L`, run: toggleLang });
    list.push({ icon: dark ? 'sun' : 'moon', text: t(dark ? 'light' : 'dark'), key: `${ALT}M`, run: toggleMode });
    list.push({ icon: 'bolt', text: t(state.low ? 'motionOn' : 'motionOff'), run: toggleLow });
    list.push({ icon: 'sound', text: t(state.sound ? 'soundOff' : 'soundOn'), run: () => { state.sound = !state.sound; tick(); save(); } });
    list.push({ icon: 'database', text: t('refresh'), run: () => refresh(true) });
    if (entries.length) list.push({ icon: 'clipboard', text: t('copyAll'), run: () => copy(entries.flatMap(e => e.variants.map(v => v.url)).join('\n'), t('copiedAll')) });
    return list;
  }
  function paintMenu() {
    const q = fold(menuSearchEl.value.trim()).text;
    const source = actionList().filter(a => q ? a && fold(a.text).text.includes(q) : true);
    menuItems = source.filter(Boolean);
    menuSel = 0;
    let i = 0;
    menuListEl.innerHTML = source.map(a => a
      ? `<div class="act" role="option" id="act-${i}" data-i="${i++}">${icon(a.icon)}<span dir="auto">${a.text}</span>${a.key ? `<kbd dir="ltr">${a.key}</kbd>` : ''}</div>`
      : '<div class="act-line" role="presentation"></div>').join('') || `<div class="menu-none">${t('none')}</div>`;
    selectAction(0);
  }
  function selectAction(i) {
    menuSel = i;
    for (const el of menuListEl.querySelectorAll('.act')) {
      const on = Number(el.dataset.i) === i;
      el.classList.toggle('active', on);
      el.setAttribute('aria-selected', String(on));
      if (on) { el.scrollIntoView({ block: 'nearest' }); menuSearchEl.setAttribute('aria-activedescendant', el.id); }
    }
  }
  function openMenu() {
    if (document.body.classList.contains('is-wide')) toggleWide();
    menuSearchEl.value = '';
    menuEl.hidden = false;
    actionsEl.setAttribute('aria-expanded', 'true');
    paintMenu();
    menuSearchEl.focus({ preventScroll: true });
  }
  function closeMenu(refocus = true) {
    if (menuEl.hidden) return;
    menuEl.hidden = true;
    actionsEl.setAttribute('aria-expanded', 'false');
    if (refocus) focusSearch();
  }
  function runAction(i) {
    const action = menuItems[i];
    if (!action) return;
    closeMenu();
    action.run();
  }

  const canHover = matchMedia('(hover: hover)').matches;
  function focusSearch() { if (canHover) searchEl.focus({ preventScroll: true }); }

  searchEl.addEventListener('input', () => {
    if (searchEl.value === '>') { searchEl.value = ''; render(); openMenu(); return; }
    render();
  });
  $('clear').addEventListener('click', () => { searchEl.value = ''; render(); searchEl.focus(); });
  $('groups').addEventListener('click', ev => {
    const b = ev.target.closest('.group');
    if (b) { setGroup(b.dataset.g); focusSearch(); }
  });
  emptyEl.addEventListener('click', ev => {
    if (ev.target.id === 'search-all') { setGroup('all'); focusSearch(); }
    if (ev.target.id === 'retry') refresh(false);
  });
  rowsEl.addEventListener('click', ev => {
    const n = ev.target.closest('.row');
    if (!n) return;
    const index = state.items.findIndex(i => i.e === n._e);
    if (index === state.sel) open();
    else select(index);
    focusSearch();
  });
  rowsEl.addEventListener('pointerover', ev => { const n = ev.target.closest('.row'); if (n) warm(n._e); });
  $('tabs').addEventListener('click', ev => { const b = ev.target.closest('.tab'); if (b) { chooseVariant(b.dataset.v); focusSearch(); } });
  $('open').addEventListener('click', visited);
  waitingOpenEl.addEventListener('click', visited);
  $('pin').addEventListener('click', togglePin);
  $('copy').addEventListener('click', () => { if (state.cur) copy(state.cur.v.url, t('copied')); });
  $('reload').addEventListener('click', reload);
  $('view').addEventListener('click', toggleView);
  $('wide').addEventListener('click', toggleWide);
  $('lang').addEventListener('click', toggleLang);
  $('mode').addEventListener('click', toggleMode);
  actionsEl.addEventListener('click', () => menuEl.hidden ? openMenu() : closeMenu());
  menuSearchEl.addEventListener('input', paintMenu);
  menuListEl.addEventListener('pointermove', ev => { const el = ev.target.closest('.act'); if (el && Number(el.dataset.i) !== menuSel) selectAction(Number(el.dataset.i)); });
  menuListEl.addEventListener('click', ev => { const el = ev.target.closest('.act'); if (el) runAction(Number(el.dataset.i)); });
  document.addEventListener('pointerdown', ev => { if (!menuEl.hidden && !menuEl.contains(ev.target) && !actionsEl.contains(ev.target)) closeMenu(false); });

  let overStage = false;
  $('stage').addEventListener('pointerenter', () => { overStage = true; });
  $('stage').addEventListener('pointerleave', () => { overStage = false; });
  addEventListener('blur', () => {
    document.body.classList.remove('alt');
    setTimeout(() => { if (document.activeElement && document.activeElement.tagName === 'IFRAME' && !overStage) focusSearch(); }, 0);
  });
  addEventListener('keyup', ev => { if (ev.key === 'Alt') document.body.classList.remove('alt'); });

  const ALT_KEYS = {
    KeyC: () => { if (state.cur) copy(state.cur.v.url, t('copied')); }, KeyP: togglePin, KeyR: reload, KeyL: toggleLang, KeyM: toggleMode, KeyS: toggleView, KeyF: toggleWide
  };
  document.addEventListener('keydown', ev => {
    if (ev.isComposing) return;
    if ((ev.metaKey || ev.ctrlKey) && ev.code === 'KeyK') { ev.preventDefault(); if (menuEl.hidden) openMenu(); else closeMenu(); return; }
    if (!menuEl.hidden) {
      const n = menuItems.length;
      if (ev.key === 'Escape') { ev.preventDefault(); closeMenu(); }
      else if (ev.key === 'ArrowDown' && n) { ev.preventDefault(); selectAction((menuSel + 1) % n); }
      else if (ev.key === 'ArrowUp' && n) { ev.preventDefault(); selectAction((menuSel - 1 + n) % n); }
      else if (ev.key === 'Enter') { ev.preventDefault(); runAction(menuSel); }
      else if (ev.key === 'Tab') ev.preventDefault();
      return;
    }
    if (ev.key === 'Alt') { ev.preventDefault(); document.body.classList.add('alt'); return; }
    if (ev.altKey && !ev.ctrlKey && !ev.metaKey) {
      if (ev.code === 'KeyV') { ev.preventDefault(); cycleVariant(ev.shiftKey ? -1 : 1); return; }
      if (ALT_KEYS[ev.code]) { ev.preventDefault(); if (!ev.repeat) ALT_KEYS[ev.code](); return; }
      const digit = /^(?:Digit|Numpad)([1-9])$/.exec(ev.code);
      if (digit && state.items[digit[1] - 1]) { ev.preventDefault(); select(digit[1] - 1); open(); return; }
    }
    const inSearch = document.activeElement === searchEl;
    const free = inSearch || document.activeElement === document.body;
    if (ev.key === 'Escape') {
      if (document.body.classList.contains('is-wide')) toggleWide();
      else if (searchEl.value) { searchEl.value = ''; render(); }
      else if (state.group !== 'all') setGroup('all');
      else if (inSearch) searchEl.blur();
      return;
    }
    if (ev.key === '/' && !inSearch) { ev.preventDefault(); searchEl.focus(); return; }
    if (!free || ev.metaKey || ev.ctrlKey) return;
    if (ev.key === 'Tab' && inSearch) { ev.preventDefault(); cycleGroup(ev.shiftKey ? -1 : 1); return; }
    const n = state.items.length;
    const go = i => { ev.preventDefault(); if (n) select(i); };
    const page = Math.max(1, Math.floor(scrollEl.clientHeight / 60) - 1);
    if (ev.key === 'ArrowDown') go((state.sel + 1) % n);
    else if (ev.key === 'ArrowUp') go((state.sel - 1 + n) % n);
    else if (ev.key === 'PageDown') go(Math.min(n - 1, state.sel + page));
    else if (ev.key === 'PageUp') go(Math.max(0, state.sel - page));
    else if (ev.key === 'Home' && !searchEl.value) go(0);
    else if (ev.key === 'End' && !searchEl.value) go(n - 1);
    else if ((ev.key === 'ArrowLeft' || ev.key === 'ArrowRight') && !searchEl.value) {
      ev.preventDefault();
      cycleVariant((ev.key === 'ArrowRight') === (root.dir === 'ltr') ? 1 : -1);
    }
    else if (ev.key === 'Enter') { ev.preventDefault(); if (n && !ev.repeat) open(); }
    else if (!inSearch && ev.key.length === 1 && ev.key !== ' ') searchEl.focus();
  });

  function valid(json) {
    return json && String(json.format).startsWith('fihrist/') && Array.isArray(json.groups) && Array.isArray(json.tools);
  }
  function apply(text) {
    const json = JSON.parse(text);
    if (!valid(json)) throw new Error('Invalid tool list');
    const first = !entries.length;
    const keep = state.cur ? state.cur.e.id : prefs.last;
    build(json);
    rawData = text;
    state.cur = null;
    if (state.group !== 'all' && !groups.some(g => g.id === state.group)) state.group = 'all';
    paintChrome();
    const start = entries.find(e => e.id === keep) || entries.find(e => !e.closed) || entries[0];
    if (first && start) field.start(start.pigment);
    render({ keep: start && start.id });
  }
  async function refresh(announce) {
    try {
      const res = await fetch('fihrist.json', { cache: 'no-cache' });
      if (!res.ok) throw new Error(String(res.status));
      const text = await res.text();
      if (text !== rawData) apply(text);
      try { localStorage.setItem(DATA_KEY, text); } catch (e) {}
      if (announce) toast(t('refreshed'));
    } catch (e) {
      if (announce) toast(t('refreshFail'));
      if (!entries.length) {
        emptyEl.hidden = false;
        emptyEl.innerHTML = `<strong>${t('failTitle')}</strong><p>${t('failHint')}</p><button type="button" id="retry">${t('retry')}</button>`;
      }
    }
  }

  for (const el of document.querySelectorAll('[data-icon]')) el.innerHTML = icon(el.dataset.icon, Number(el.dataset.size));
  for (const el of document.querySelectorAll('[data-mark]')) el.innerHTML = window.LX_MARK;
  scrollEl.addEventListener('scroll', aim, { passive: true });
  addEventListener('resize', () => { fitName(); aim(); });
  document.fonts.ready.then(fitName);
  document.fonts.addEventListener('loadingdone', fitName);
  field.setLow(state.low);
  field.start(PIGMENTS.has(root.dataset.pigment) ? root.dataset.pigment : 'lapis');
  paintChrome();
  new ResizeObserver(fit).observe(framesEl);
  try { const cached = localStorage.getItem(DATA_KEY); if (cached) apply(cached); } catch (e) {}
  refresh(false);
  focusSearch();
})();
