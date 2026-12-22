/* HerZamanAktif — hareket (v14)
   Tek fikir: logodaki eğik çizgi. Fotoğraflar eğik kesimle açılır, başlık kelimeleri satırın altından çıkar,
   çizgiler çizilir, puanlar sayılır. Sayfa girişi ve sayfa geçişi CSS'tedir (style.css, v14).
   GSAP yüklenmezse ya da kullanıcı hareketi azalttıysa hiçbir şey gizlenmez. */
(() => {
  const gecisli = !!window.hzaGecis;
  const basla = () => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !window.gsap || !window.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);
  const root = document.documentElement;
  root.classList.add('hareket');
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const wide = matchMedia('(min-width: 961px)').matches;
  const num = (n) => Math.round(n).toLocaleString('tr-TR');

  /* ---------- Yardımcılar ---------- */
  const hazir = []; // geçişten sonra zaten ekranda olanlar: son hâlinde kalır
  const once = (trigger, start = 'top 80%') => {
    const tl = gsap.timeline({ scrollTrigger: { trigger, start, once: true } });
    const el = typeof trigger === 'string' ? $(trigger) : trigger;
    if (gecisli && el.getBoundingClientRect().top < innerHeight) hazir.push(tl);
    return tl;
  };

  // Metni kelimelere böler; metin ekran okuyucu için aynı kalır.
  const split = (el, cls, inner) => {
    const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    const nodes = []; while (walk.nextNode()) nodes.push(walk.currentNode);
    const made = [];
    nodes.forEach((n) => {
      const f = document.createDocumentFragment();
      n.data.split(/(\s+)/).forEach((w) => {
        if (!w.trim()) { f.append(w && ' '); return; }
        const o = document.createElement('i'); o.className = cls;
        if (inner) { const x = document.createElement('i'); x.textContent = w; o.append(x); made.push(x); } else { o.textContent = w; made.push(o); }
        f.append(o);
      });
      n.replaceWith(f);
    });
    return made;
  };

  const SHUT = 'polygon(0% 0%, 0% 0%, -30% 100%, -30% 100%)';
  const OPEN = 'polygon(0% 0%, 130% 0%, 100% 100%, -30% 100%)';
  const cut = (tl, boxes, at = 0, stagger = 0.12) => {
    const imgs = boxes.map((b) => $('img', b)).filter(Boolean);
    tl.fromTo(boxes, { clipPath: SHUT }, { clipPath: OPEN, duration: 1.25, ease: 'expo.inOut', stagger, clearProps: 'clipPath' }, at);
    tl.fromTo(imgs, { scale: 1.35 }, { scale: 1, duration: 1.7, ease: 'expo.out', stagger, clearProps: 'scale,transform' }, at + 0.35);
    return tl;
  };
  const count = (el, to, tl, at, fmt = num) => {
    const o = { v: 0 };
    el.textContent = fmt(0);
    tl.to(o, { v: to, duration: 1.2, ease: 'power3.out', onUpdate: () => { el.textContent = fmt(o.v); } }, at);
  };
  const lines = (tl, rows, at = 0) => {
    tl.fromTo(rows, { '--ln': 0 }, { '--ln': 1, duration: 1.1, ease: 'expo.inOut', stagger: 0.12 }, at);
    tl.fromTo(rows.flatMap((r) => [...r.children]), { y: 28, opacity: 0 }, { y: 0, opacity: 1, duration: 0.9, ease: 'expo.out', stagger: 0.05, clearProps: 'transform,opacity' }, at + 0.25);
  };

  /* ---------- Başlıklar: kelimeler satırın altından çıkar ---------- */
  $$('main h2.display').filter((h) => !h.closest('[data-enter]')).forEach((h) => {
    const words = split(h, 'w', true);
    once(h, 'top 88%').from(words, { yPercent: 125, rotate: 5, duration: 1.15, ease: 'expo.out', stagger: 0.08 });
  });

  /* ---------- Cümleler: okudukça yanar ---------- */
  $$('.inline-statement, .d-about__text').forEach((el) => {
    const words = split(el, 'lw');
    const tl = gsap.timeline({ scrollTrigger: { trigger: el, start: 'top 82%', end: 'bottom 48%', scrub: 0.6 } });
    tl.fromTo(words, { opacity: 0.14 }, { opacity: 1, duration: 1, stagger: 0.35, ease: 'none' }, 0);
    const pics = $$('.inline-pic', el);
    if (pics.length) tl.fromTo(pics, { clipPath: 'inset(0 100% 0 0 round 99px)' }, { clipPath: 'inset(0 0% 0 0 round 99px)', duration: 2, stagger: tl.duration() / 4, ease: 'none' }, tl.duration() * 0.2);
  });

  /* ---------- Fotoğraflar: eğik kesimle açılır, kaydırdıkça içinde kayar ---------- */
  $$('.spot__pic, .acc-out__pic').forEach((p) => cut(once(p, 'top 78%'), [p]));
  $$('.trio').forEach((g) => cut(once(g), $$('.photo', g), 0, 0.16).from($$('h3, p', g), { y: 24, opacity: 0, duration: 0.8, ease: 'expo.out', stagger: 0.05, clearProps: 'all' }, 0.7));
  $$('.step-cards').forEach((g) => {
    if (!wide) return $$('.step-card__pic', g).forEach((p) => cut(once(p), [p]));
    cut(once(g, 'top 75%'), $$('.step-card__pic', g), 0, 0.2)
      .from($$('.step-tag', g), { scale: 0, rotate: -40, duration: 0.7, ease: 'back.out(2.2)', stagger: 0.2 }, 0.9)
      .from($$('.step-card > p', g), { y: 24, opacity: 0, duration: 0.8, ease: 'expo.out', stagger: 0.2, clearProps: 'all' }, 0.8);
  });
  $$('.spot__pic, .duel__frame, .board, .hero-c__frame, .hero-d__frame, .hero-s__pic').forEach((box) => {
    const hero = !!box.closest('[data-enter]');
    gsap.fromTo(box, { '--py': hero ? '0%' : '-7%' }, { '--py': '7%', ease: 'none', scrollTrigger: { trigger: box, start: hero ? 'top top' : 'top bottom', end: 'bottom top', scrub: true } });
  });
  $$('.spot__text').forEach((t) => {
    const rest = [...t.children].filter((c) => !c.matches('h2'));
    once(t, 'top 72%').from(rest, { y: 32, opacity: 0, duration: 0.95, ease: 'expo.out', stagger: 0.09, clearProps: 'transform,opacity' }, 0.3);
  });

  /* ---------- Açılış bölümleri kaydırırken geride kalır ---------- */
  const leave = (sel, vars, trigger) => $(sel) && gsap.to(sel, { ...vars, ease: 'none', scrollTrigger: { trigger: trigger || $(sel).closest('section'), start: 'top top', end: 'bottom 25%', scrub: true } });
  leave('.hero-c__copy', { y: 130, opacity: 0 });
  leave('.hero-d__title', { y: 150, opacity: 0 });
  if (wide) leave('.hero-a__frame', { scale: 0.92, opacity: 0.35 });
  $$('.collage .photo').forEach((p, i) => gsap.to(p, { y: [-40, -110, -170][i], ease: 'none', scrollTrigger: { trigger: '.hero-m', start: 'top top', end: 'bottom top', scrub: true } }));

  /* ---------- Satırlar: çizgi çizilir, içerik yerine oturur ---------- */
  $$('.steps3').forEach((l) => lines(once(l, 'top 78%'), $$('li', l)));
  $$('.rules dl').forEach((l) => lines(once(l, 'top 78%'), $$(':scope > div', l)));
  $$('main > .band .faq').forEach((l) => lines(once(l, 'top 80%'), $$('details', l)));

  /* ---------- Puanlar sayılır ---------- */
  $$('.sum').forEach((s) => {
    const tl = once(s, 'top 75%');
    const cells = $$(':scope > div', s);
    tl.fromTo(cells, { clipPath: SHUT }, { clipPath: OPEN, duration: 1.1, ease: 'expo.inOut', stagger: 0.3, clearProps: 'clipPath' }, 0);
    cells.forEach((c, i) => { const d = $('dd', c); const v = d.textContent.trim(); if (/^\d+$/.test(v)) count(d, Number(v), tl, 0.5 + i * 0.35); });
  });
  const total = $('[data-total]');
  if (total && !gecisli) {
    const goal = Number(total.textContent); const tl = gsap.timeline({ delay: 0.9 });
    count(total, goal, tl, 0);
    $('[data-calc]').addEventListener('input', () => tl.kill(), { once: true });
  }

  /* ---------- Meydan okuma adımları: çizgi ilerler, noktalar sırayla yanar ---------- */
  $$('.timeline').forEach((t) => {
    const dots = $$('.timeline__dot', t);
    const tl = once(t, 'top 78%');
    tl.fromTo(t, { '--tl': 0 }, { '--tl': 1, duration: 2, ease: 'power2.inOut' }, 0);
    dots.forEach((d, i) => tl.from(d, { scale: 0, duration: 0.6, ease: 'back.out(2)' }, 0.15 + i * 0.42).from([d.nextElementSibling, d.nextElementSibling.nextElementSibling], { y: 20, opacity: 0, duration: 0.7, ease: 'expo.out', stagger: 0.08, clearProps: 'all' }, 0.3 + i * 0.42));
  });

  /* ---------- Kulüp ---------- */
  $$('.d-cards').forEach((g) => {
    const cards = $$('.d-card', g);
    if (wide) once(g, 'top 72%').fromTo(cards, { x: (i) => -80 - i * 110, rotate: -5, opacity: 0 }, { x: 0, rotate: 0, opacity: 1, duration: 1.3, ease: 'expo.out', stagger: 0.1, clearProps: 'transform,opacity' });
    else cards.forEach((c) => cut(once(c), [c]));
  });
  $$('.v-grid').forEach((g) => once(g, 'top 78%').from($$('li', g), { y: 44, opacity: 0, duration: 1, ease: 'expo.out', stagger: 0.09, clearProps: 'all' }));
  $$('.duo > div > p').forEach((p) => once(p, 'top 86%').from(p, { y: 36, opacity: 0, duration: 1.1, ease: 'expo.out', clearProps: 'all' }, 0.2));
  if ($('.route__word')) gsap.fromTo('.route__word', { xPercent: -7 }, { xPercent: 7, ease: 'none', scrollTrigger: { trigger: '.route', start: 'top bottom', end: 'bottom top', scrub: 0.5 } });

  /* ---------- Katıl: telefonlar farklı hızla yükselir ---------- */
  if ($('.phones')) {
    once('.phones', 'top 82%').from('.phone', { y: (i) => 140 + i * 70, rotate: (i) => (i - 1) * 5, opacity: 0, duration: 1.4, ease: 'expo.out', stagger: 0.12, clearProps: 'all' });
  }

  /* ---------- Kapanış: koşucu kaydırdıkça koşar ---------- */
  if ($('.close__runner')) gsap.fromTo('.close__runner', { xPercent: -150 }, { xPercent: 0, ease: 'none', scrollTrigger: { trigger: '.close', start: 'top 95%', end: 'bottom 85%', scrub: 0.8 } });
  $$('.next').forEach((n) => once(n, 'top 90%').from($$('.next__a', n), { y: 70, opacity: 0, duration: 1.1, ease: 'expo.out', stagger: 0.1, clearProps: 'transform,opacity' }));
  if ($('[data-footer-word]')) gsap.fromTo('[data-footer-word]', { yPercent: 100 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: '.site-footer__word', start: 'top 100%', end: 'bottom 88%', scrub: 0.5 } });

  /* ---------- Sonradan çizilen listeler: hediyeler ve meydan okumalar ---------- */
  const later = (box, draw) => {
    if (!box) return;
    const go = () => { if (!box.children.length) return false; draw(box); ScrollTrigger.refresh(); return true; };
    if (go()) return;
    const mo = new MutationObserver(() => { if (go()) mo.disconnect(); });
    mo.observe(box, { childList: true });
  };
  const deal = (box) => once(box, 'top 84%').from([...box.children], { y: 80, rotate: 2.5, opacity: 0, transformOrigin: '0% 100%', duration: 1.1, ease: 'expo.out', stagger: 0.07, clearProps: 'all' });
  $$('[data-featured], [data-store]').forEach((b) => later(b, deal));
  $$('[data-challenges]').forEach((b) => later(b, (box) => {
    const tl = once(box, 'top 84%');
    lines(tl, [...box.children]);
    $$('.chal__bonus strong', box).forEach((s, i) => count(s, parseInt(s.textContent.replace(/\D/g, ''), 10), tl, 0.35 + i * 0.15, (v) => `+${num(v)}`));
  }));
  // Filtre ya da sıralama değişince kartlar yeniden dizilir.
  const store = $('[data-store]');
  if (store) {
    let asked = false;
    $$('[data-cat]').forEach((b) => b.addEventListener('click', () => { asked = true; }, true));
    $('[data-sort]')?.addEventListener('change', () => { asked = true; }, true);
    new MutationObserver(() => {
      if (!asked) return; asked = false;
      gsap.from([...store.children], { y: 36, scale: 0.96, opacity: 0, duration: 0.6, ease: 'expo.out', stagger: 0.04, clearProps: 'all' });
      ScrollTrigger.refresh();
    }).observe(store, { childList: true });
  }

  /* ---------- Hesabım: ilk çizimde ---------- */
  const acc = $('[data-account] .acc');
  if (acc && !gecisli) {
    const n = $('.acc-card__num', acc);
    const tl = gsap.timeline({ delay: root.classList.contains('gecis') ? 0.3 : 0.05 });
    tl.from($$('.acc__side > *', acc), { y: 50, opacity: 0, duration: 1, ease: 'expo.out', stagger: 0.08, clearProps: 'all' }, 0);
    tl.from($$('.acc__main > section:first-of-type > *, .acc__main .rows:first-of-type > li', acc), { x: 40, opacity: 0, duration: 0.9, ease: 'expo.out', stagger: 0.05, clearProps: 'all' }, 0.15);
    const to = Number(n.textContent.replace(/\D/g, ''));
    const o = { v: 0 }; tl.to(o, { v: to, duration: 1.3, ease: 'power3.out', onUpdate: () => { if (n.isConnected) n.textContent = num(o.v); } }, 0.15);
  }

  /* ---------- Düğmeler imlece hafifçe yaklaşır ---------- */
  if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
    document.addEventListener('pointermove', (e) => {
      const b = e.target.closest?.('.btn:not(.btn--sm, .btn--block, :disabled)');
      if (!b) return;
      const r = b.getBoundingClientRect();
      b.style.translate = `${((e.clientX - r.left) / r.width - 0.5) * 10}px ${((e.clientY - r.top) / r.height - 0.5) * 8}px`;
      if (!b.dataset.m) { b.dataset.m = '1'; b.addEventListener('pointerleave', () => { b.style.translate = ''; }); }
    }, { passive: true });
  }

  hazir.forEach((tl) => tl.progress(1));

  // Yazı tipi ve fotoğraflar geldikçe ölçüler tazelenir.
  document.fonts?.ready.then(() => ScrollTrigger.refresh());
  };
  gecisli ? window.hzaGecis.then(basla) : basla();
})();
