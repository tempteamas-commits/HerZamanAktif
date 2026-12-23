/* HerZamanAktif — v4
   Menü, sekmeler ve yumuşak kaydırma (Lenis). Kaydırma animasyonları motion.js'te,
   sayfa girişi ve geçişi style.css'in v14 bölümünde. */
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  /* Mobil menü */
  const menuBtn = $('[data-menu-btn]');
  const menu = $('[data-menu]');
  const setMenu = (open) => {
    if (!menuBtn || !menu) return;
    menuBtn.setAttribute('aria-expanded', String(open));
    $('.sr-only', menuBtn).textContent = open ? 'Menüyü kapat' : 'Menüyü aç';
    menu.hidden = !open;
    $$('main, .site-footer').forEach((el) => { el.inert = open; }); // menü açıkken odak arkadaki sayfaya geçmesin
    document.documentElement.style.overflow = open ? 'hidden' : '';
    window.__lenis && (open ? window.__lenis.stop() : window.__lenis.start());
  };
  menuBtn?.addEventListener('click', () => setMenu(menuBtn.getAttribute('aria-expanded') !== 'true'));
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu && !menu.hidden) { setMenu(false); menuBtn.focus(); } });
  matchMedia('(min-width: 861px)').addEventListener('change', (e) => { if (e.matches) setMenu(false); }); // tablet çevrilince sayfa kilitli kalmasın
  $$('a', menu || document.createElement('div')).forEach((a) => a.addEventListener('click', () => setMenu(false)));

  /* Üst menü: alt sayfalar */
  const navGroups = $$('[data-group]');
  const closeGroups = (except) => navGroups.forEach((g) => { if (g !== except) $('button', g).setAttribute('aria-expanded', 'false'); });
  navGroups.forEach((g) => {
    const b = $('button', g);
    const set = (v) => { closeGroups(g); b.setAttribute('aria-expanded', String(v)); };
    b.addEventListener('click', (e) => set(e.pointerType === 'mouse' || b.getAttribute('aria-expanded') !== 'true')); // fareyle zaten açık
    g.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') set(true); });
    g.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') set(false); });
    g.addEventListener('focusout', (e) => { if (!g.contains(e.relatedTarget)) b.setAttribute('aria-expanded', 'false'); });
    g.addEventListener('keydown', (e) => { if (e.key === 'Escape' && b.getAttribute('aria-expanded') === 'true') { set(false); b.focus(); } });
  });
  addEventListener('pointerdown', (e) => { if (!e.target.closest('[data-group]')) closeGroups(); });

  /* Telefon: alttaki düğme, sayfanın kendi "Kulübe katıl" düğmesi görünürken çekilir */
  const stick = $('[data-stick]');
  if (stick) {
    const btn = $('.btn', stick);
    const gorunur = (r) => r.height && r.bottom > 60 && r.top < innerHeight;
    const update = () => {
      // Adres her seferinde okunur: üye girince düğmeler Hesabım'a döner.
      stick.classList.toggle('is-away', $$('main a.btn[href="katil.html"], main a[data-member], .site-footer').some((a) => gorunur(a.getBoundingClientRect())));
      // Yeşil yüzeyin üstünde yeşil düğme kaybolur; orada siyaha döner.
      const b = { top: innerHeight - 12 - btn.offsetHeight, bottom: innerHeight - 12 };
      stick.classList.toggle('is-koyu', $$('.mini-acc, .sum__total, .close__card, main .btn--primary').some((e) => { const r = e.getBoundingClientRect(); return r.height && r.top < b.bottom && r.bottom > b.top; }));
    };
    addEventListener('scroll', update, { passive: true });
    addEventListener('resize', update);
    addEventListener('load', update);
    update();
  }

  /* Gidilecek sayfanın açılış fotoğrafını önceden indir */
  const warm = (e) => {
    const a = e.target.closest?.('a[href]'); if (!a || a.origin !== location.origin) return;
    const f = a.pathname.split('/').pop() || 'index.html', k = window.hzaKapak || {};
    (k[f] || []).forEach((src) => { new Image().src = src; }); delete k[f];
  };
  ['pointerover', 'focusin', 'touchstart'].forEach((t) => addEventListener(t, warm, { passive: true }));

  /* Henüz çalışmayan bağlantılar */
  $$('[aria-disabled="true"]').forEach((el) => el.addEventListener('click', (e) => e.preventDefault()));

  /* Üst menü: her zaman görünür */
  const header = $('[data-header]');
  let lastY = scrollY;
  const onScroll = () => {
    const y = scrollY;
    header?.classList.toggle('is-scrolled', y > 24);
    // Logo: sayfanın başında yazı, aşağıda yalnızca ikon. Sınırda gidip gelmesin diye iki ayrı eşik var.
    if (y > 90) header?.classList.add('is-ikon'); else if (y < 40) header?.classList.remove('is-ikon');
    header?.classList.toggle('is-down', y > 200 && y > lastY && (!menu || menu.hidden)); // yalnızca alt sekmeler çekilir, menü hep görünür
    lastY = y;
  };
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* Sekmeler (ana sayfa) — klavye ile ok tuşları */
  $$('[role="tablist"]').forEach((list) => {
    const tabs = $$('[role="tab"]', list);
    const select = (tab, focus) => {
      tabs.forEach((t) => {
        const on = t === tab;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
        const panel = document.getElementById(t.getAttribute('aria-controls'));
        if (!panel) return;
        panel.hidden = !on;
        if (on && !reduce) { panel.classList.remove('is-in'); void panel.offsetWidth; panel.classList.add('is-in'); }
      });
      if (focus) tab.focus();
    };
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => select(t));
      t.addEventListener('keydown', (e) => {
        const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
        if (d) { e.preventDefault(); select(tabs[(i + d + tabs.length) % tabs.length], true); }
      });
    });
  });

  /* Kapaktaki spor ikonları ilgili sekmeyi açar */
  $$('[data-open-tab]').forEach((a) => a.addEventListener('click', () => document.getElementById(a.dataset.openTab)?.click()));

  /* Seçili sekmenin zemini bir sekmeden diğerine kayar */
  $$('.tabs[role="tablist"], .store__cats').forEach((box) => {
    const pill = document.createElement('span');
    pill.className = 'tab-pill'; pill.setAttribute('aria-hidden', 'true');
    box.prepend(pill); box.classList.add('has-pill');
    const place = (instant) => {
      const on = box.querySelector('.tab[aria-selected="true"], .tab[aria-pressed="true"]');
      if (!on) return;
      if (instant || reduce) pill.style.transition = 'none';
      pill.style.width = on.offsetWidth + 'px'; pill.style.height = on.offsetHeight + 'px';
      pill.style.transform = 'translate(' + on.offsetLeft + 'px,' + on.offsetTop + 'px)';
      if (instant || reduce) { void pill.offsetWidth; pill.style.transition = ''; }
    };
    new MutationObserver(() => place()).observe(box, { subtree: true, attributes: true, attributeFilter: ['aria-selected', 'aria-pressed'] });
    addEventListener('resize', () => place(true));
    place(true);
    if (document.fonts) document.fonts.ready.then(() => place(true));
  });

  /* SSS: arama */
  const search = $('[data-faq-search]');
  if (search) {
    const items = $$('[data-faq] details');
    const groups = $$('[data-faq-group]');
    const empty = $('[data-faq-empty]');
    const norm = (s) => s.toLocaleLowerCase('tr').normalize('NFD').replace(/[̀-ͯ]/g, '');
    search.addEventListener('input', () => {
      const q = norm(search.value.trim());
      let shown = 0;
      items.forEach((d) => { const hit = !q || norm(d.textContent).includes(q); d.hidden = !hit; if (hit) shown++; if (q && hit) d.open = true; if (!q) d.open = false; });
      groups.forEach((g) => { g.hidden = !$$('details', g).some((d) => !d.hidden); });
      if (empty) empty.hidden = shown > 0;
    });
  }

  /* Yumuşak kaydırma + Kulüp sayfasındaki kapanış fotoğrafı */
  const start = () => {
    if (reduce) return;
    if (window.Lenis) {
      const lenis = new Lenis({ duration: 1.1, easing: (t) => 1 - Math.pow(1 - t, 4) });
      window.__lenis = lenis;
      if (window.gsap && window.ScrollTrigger) {
        gsap.registerPlugin(ScrollTrigger);
        lenis.on('scroll', ScrollTrigger.update);
        gsap.ticker.add((t) => lenis.raf(t * 1000));
        gsap.ticker.lagSmoothing(0);
      } else {
        const raf = (t) => { lenis.raf(t); requestAnimationFrame(raf); };
        requestAnimationFrame(raf);
      }
      $$('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
        const id = a.getAttribute('href');
        if (id.length < 2) return;
        const t = document.querySelector(id);
        if (!t) return;
        e.preventDefault();
        lenis.scrollTo(t, { offset: -90 });
        if (!t.matches('a, button, input, select, textarea, summary')) t.tabIndex = -1;
        t.focus({ preventScroll: true }); // klavye kullanıcısı da gidilen bölümden devam etsin
      }));
    }
    const ex = $('[data-expand]');
    if (ex && window.gsap && window.ScrollTrigger) {
      gsap.matchMedia().add('(min-width: 961px)', () => {
        const img = $('.fill', ex);
        if (!img) return;
        gsap.fromTo(img, { scale: 1.16 }, {
          scale: 1, ease: 'none',
          scrollTrigger: { trigger: ex, start: 'top 90%', end: 'top 20%', scrub: true },
        });
      });
    }
  };
  if (document.readyState === 'complete') start(); else addEventListener('load', start, { once: true });
})();
