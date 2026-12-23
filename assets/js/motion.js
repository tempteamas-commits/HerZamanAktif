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
  const once = (trigger, start = 'top 94%') => {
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
  const cut = (tl, boxes, at = 0, stagger = 0.05) => {
    const imgs = boxes.map((b) => $('img', b)).filter(Boolean);
    tl.fromTo(boxes, { clipPath: SHUT }, { clipPath: OPEN, duration: 0.7, ease: 'power2.out', stagger, clearProps: 'clipPath' }, at);
    tl.fromTo(imgs, { scale: 1.2 }, { scale: 1, duration: 0.95, ease: 'expo.out', stagger, clearProps: 'scale,transform' }, at);
    return tl;
  };
  const count = (el, to, tl, at, fmt = num) => {
    const o = { v: 0 };
    el.textContent = fmt(0);
    tl.to(o, { v: to, duration: 1.2, ease: 'power3.out', onUpdate: () => { el.textContent = fmt(o.v); } }, at);
  };
  const lines = (tl, rows, at = 0) => {
    tl.fromTo(rows.flatMap((r) => [...r.children]), { y: 16, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6, ease: 'expo.out', stagger: 0.025, clearProps: 'transform,opacity' }, at);
  };

  /* ---------- Başlıklar: kelimeler satırın altından çıkar ---------- */
  $$('main h2.display').filter((h) => !h.closest('[data-enter]')).forEach((h) => {
    const words = split(h, 'w', true);
    once(h, 'top 94%').from(words, { yPercent: 115, duration: 0.7, ease: 'expo.out', stagger: 0.02 });
  });

  /* ---------- Cümleler: okudukça yanar ---------- */
  $$('.inline-statement, .d-about__text').forEach((el) => {
    const words = split(el, 'lw');
    const tl = gsap.timeline({ scrollTrigger: { trigger: el, start: 'top 90%', end: 'top 55%', scrub: 0.4 } });
    tl.fromTo(words, { opacity: 0.35 }, { opacity: 1, duration: 1, stagger: 0.35, ease: 'none' }, 0);
    const pics = $$('.inline-pic', el);
    if (pics.length) tl.fromTo(pics, { clipPath: 'inset(0 100% 0 0 round 99px)' }, { clipPath: 'inset(0 0% 0 0 round 99px)', duration: 2, stagger: tl.duration() / 4, ease: 'none' }, tl.duration() * 0.2);
  });

  /* ---------- Fotoğraflar: eğik kesimle açılır, kaydırdıkça içinde kayar ---------- */
  $$('.spot__pic, .acc-out__pic').forEach((p) => cut(once(p), [p]));
  $$('.trio').forEach((g) => cut(once(g), $$('.photo', g)).from($$('h3, p', g), { y: 24, opacity: 0, duration: 0.7, ease: 'expo.out', stagger: 0.03, clearProps: 'all' }, 0.2));
  $$('.step-cards').forEach((g) => {
    if (!wide) return $$('.step-card__pic', g).forEach((p) => cut(once(p), [p]));
    cut(once(g), $$('.step-card__pic', g))
      .from($$('.step-tag', g), { scale: 0.6, opacity: 0, duration: 0.5, ease: 'expo.out', stagger: 0.05 }, 0.35)
      .from($$('.step-card__txt', g), { y: 24, opacity: 0, duration: 0.7, ease: 'expo.out', stagger: 0.05, clearProps: 'all' }, 0.15);
  });
  $$('.spot__pic, .duel__frame, .board, .hero-c__frame, .hero-d__frame, .hero-s__pic').forEach((box) => {
    const hero = !!box.closest('[data-enter]');
    gsap.fromTo(box, { '--py': hero ? '0%' : '-7%' }, { '--py': '7%', ease: 'none', scrollTrigger: { trigger: box, start: hero ? 'top top' : 'top bottom', end: 'bottom top', scrub: true } });
  });
  $$('.spot__text').forEach((t) => {
    const rest = [...t.children].filter((c) => !c.matches('h2'));
    once(t, 'top 85%').from(rest, { y: 28, opacity: 0, duration: 0.7, ease: 'expo.out', stagger: 0.06, clearProps: 'transform,opacity' }, 0.1);
  });

  /* ---------- Açılış bölümleri kaydırırken geride kalır ---------- */
  const leave = (sel, vars, trigger) => $(sel) && gsap.to(sel, { ...vars, ease: 'none', scrollTrigger: { trigger: trigger || $(sel).closest('section'), start: 'top top', end: 'bottom 25%', scrub: true } });
  leave('.hero-c__copy', { y: 130, opacity: 0 });
  leave('.hero-d__title', { y: 150, opacity: 0 });
  if (wide) leave('.hero-a__frame', { scale: 0.92, opacity: 0.35 });

  /* ---------- Satırlar: çizgi çizilir, içerik yerine oturur ---------- */
  $$('.steps3').forEach((l) => lines(once(l, 'top 90%'), $$('li', l)));
  $$('.rules dl').forEach((l) => lines(once(l, 'top 90%'), $$(':scope > div', l)));
  $$('main > .band .faq').forEach((l) => lines(once(l, 'top 90%'), $$('details', l)));
  $$('.etk').forEach((l) => lines(once(l, 'top 90%'), $$('summary', l)));

  /* ---------- Puanlar sayılır ---------- */
  $$('.sum').forEach((s) => {
    const tl = once(s, 'top 88%');
    const cells = $$(':scope > div', s);
    tl.fromTo(cells, { clipPath: SHUT }, { clipPath: OPEN, duration: 0.55, ease: 'power2.out', stagger: 0.12, clearProps: 'clipPath' }, 0);
    cells.forEach((c, i) => { const d = $('dd', c); const v = d.textContent.trim(); if (/^\d+$/.test(v)) count(d, Number(v), tl, 0.2 + i * 0.12); });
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
    dots.forEach((d, i) => tl.from(d, { scale: 0.4, opacity: 0, duration: 0.6, ease: 'expo.out' }, 0.15 + i * 0.42).from([d.nextElementSibling, d.nextElementSibling.nextElementSibling], { y: 20, opacity: 0, duration: 0.7, ease: 'expo.out', stagger: 0.08, clearProps: 'all' }, 0.3 + i * 0.42));
  });

  /* ---------- Kulüp ---------- */
  $$('.d-cards').forEach((g) => {
    const cards = $$('.d-card', g);
    if (wide) cut(once(g), cards);
    else cards.forEach((c) => cut(once(c), [c]));
  });
  $$('.v-grid').forEach((g) => once(g, 'top 90%').from($$('li', g), { y: 32, opacity: 0, duration: 0.7, ease: 'expo.out', stagger: 0.06, clearProps: 'all' }));
  $$('.duo > div > p').forEach((p) => once(p, 'top 92%').from(p, { y: 28, opacity: 0, duration: 0.7, ease: 'expo.out', clearProps: 'all' }, 0.05));

  /* ---------- Ana sayfa: puanın yolu. Çizgi ilerler, her adım sırası gelince yanar ---------- */
  $$('.flow4').forEach((f) => {
    const li = $$('li', f), yatay = wide || li[0].offsetTop === li[1]?.offsetTop;
    const kur = (l, i, tl, at) => {
      tl.fromTo($('.flow4__ico', l), { backgroundColor: '#dcdcd4', color: '#6d6d66', scale: 0.86 }, { backgroundColor: '#0b0b0b', color: '#9CF04A', scale: 1, duration: 0.6, ease: 'back.out(2)', clearProps: 'all' }, at)
        .from($$('h3, p', l), { y: 14, opacity: 0.25, duration: 0.7, ease: 'expo.out', stagger: 0.05, clearProps: 'all' }, at)
        .fromTo(l, { '--sg': 0 }, { '--sg': 1, duration: 0.55, ease: 'power2.inOut' }, at + 0.2);
    };
    if (yatay) { const tl = once(f, 'top 72%'); li.forEach((l, i) => kur(l, i, tl, i * 0.38)); }
    else li.forEach((l, i) => kur(l, i, once(l, 'top 78%'), 0));
  });
  // Baştaki sayı sayılır, birimi yerinde kalır.
  $$('.facts4').forEach((d) => {
    const tl = once(d, 'top 100%');
    $$('dd', d).forEach((n, i) => { const m = n.textContent.match(/^(\d+)(.*)$/); if (m && +m[1] > 1) count(n, +m[1], tl, i * 0.1, (v) => Math.round(v) + m[2]); });
  });
  $$('.mini-acc').forEach((m) => {
    const tl = once(m, 'top 82%');
    const dolu = $$('.cz .is-dolu', m);
    const yol = m.matches('.mini-acc--yol'); // "4 yol" paneli: sayaç yok, çizgiler tek tek dolar
    if (!yol) count($('.mini-acc__num', m), dolu.length, tl, 0.2);
    tl.from(dolu, { backgroundColor: yol ? 'rgba(255,255,255,.14)' : 'rgba(11,11,11,.16)', duration: 0.25, ease: 'none', stagger: yol ? 0.26 : 0.07, clearProps: 'backgroundColor' }, 0.2);
  });
  $$('.tabpanel:not([hidden])').forEach((g) => cut(once(g), $$('.p-card', g)));
  $$('.gun2').forEach((g) => once(g, 'top 92%').from($$('i', g), { scale: 0.5, opacity: 0, duration: 0.6, ease: 'back.out(2)', stagger: 0.16, clearProps: 'all' }, 0.5));

  /* ---------- Katıl: üç adım sırayla gelir, son adımda puan çubuğu dolar ---------- */
  $$('.uc-adim').forEach((u) => {
    if (wide) once(u).from($$('li', u), { y: 48, opacity: 0, duration: 0.8, ease: 'expo.out', stagger: 0.08, clearProps: 'all' });
    $$('.cz', u).forEach((c) => once(c, 'top 90%').from($$('.is-dolu', c), { backgroundColor: '#2c2c2a', duration: 0.25, ease: 'none', stagger: 0.07, clearProps: 'backgroundColor' }, wide ? 0.4 : 0.1));
  });

  /* ---------- Kapanış: koşucu kaydırdıkça koşar ---------- */
  $$('.next').forEach((n) => cut(once(n), $$('.next__a', n)));

  /* ---------- Sonradan çizilen listeler: hediyeler ve meydan okumalar ---------- */
  const later = (box, draw) => {
    if (!box) return;
    const go = () => { if (!box.children.length) return false; draw(box); ScrollTrigger.refresh(); return true; };
    if (go()) return;
    const mo = new MutationObserver(() => { if (go()) mo.disconnect(); });
    mo.observe(box, { childList: true });
  };
  const deal = (box) => once(box, 'top 92%').from([...box.children], { y: 60, rotate: 2, opacity: 0, transformOrigin: '0% 100%', duration: 0.8, ease: 'expo.out', stagger: 0.05, clearProps: 'all' });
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

  /* ---------- Hesabım: ilk çizimde (üyelik tamamlanmadıysa puan sayısı yoktur) ---------- */
  const acc = $('[data-account] .acc');
  if (acc && !gecisli) {
    const n = $('.acc-top__puan strong', acc);
    const tl = gsap.timeline({ delay: root.classList.contains('gecis') ? 0.3 : 0.05 });
    tl.from($$('.acc-panel:not([hidden]) > *', acc), { y: 44, opacity: 0, duration: 1, ease: 'expo.out', stagger: 0.09, clearProps: 'all' }, 0.05);
    if (n) { const to = Number(n.textContent.replace(/\D/g, '')); if (to > 0 && !/^[−-]/.test(n.textContent.trim())) { const o = { v: 0 }; tl.to(o, { v: to, duration: 1.1, ease: 'power3.out', onUpdate: () => { if (n.isConnected) n.textContent = num(o.v); } }, 0.1); } }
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
