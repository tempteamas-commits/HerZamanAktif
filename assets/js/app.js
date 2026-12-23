/* HerZamanAktif — üye ekranları: üst menü, giriş/üyelik, mağaza ve sipariş, hesabım, aktivasyon.
   Veri yalnızca HZA (api.js) üzerinden gelir. Puan, uygunluk ve sipariş kararlarını backend verir;
   burada yalnızca gösterilir. */
(() => {
  const { HZA } = window;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const L = HZA.labels;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const page = document.body.dataset.page;

  /* ---------- Biçim ---------- */
  const TZ = 'Europe/Istanbul';
  // Negatif bakiye gizlenmez, gerçek eksi işaretiyle yazılır.
  const num = (n) => { const v = Number(n) || 0; return (v < 0 ? '−' : '') + Math.abs(v).toLocaleString('tr-TR'); };
  const signed = (n) => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n).toLocaleString('tr-TR');
  const fmt = (o) => new Intl.DateTimeFormat('tr-TR', { timeZone: TZ, ...o });
  const date = (iso) => (iso ? fmt({ day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(iso)) : '');
  const dateTime = (iso) => (iso ? fmt({ day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }).format(new Date(iso)) : '');
  // activityDay saat bilgisi olmayan bir gündür; UTC olarak okunur ki gün kaymasın.
  const day = (iso) => (iso ? new Intl.DateTimeFormat('tr-TR', { timeZone: 'UTC', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(iso)) : '');
  const duration = (s) => { if (s == null) return ''; const m = Math.floor(s / 60), h = Math.floor(m / 60); return h ? `${h} sa ${m % 60} dk` : `${m} dk`; };
  const sport = (s) => L.sport[s] || 'Her spor';
  const shortId = (id) => String(id).slice(-8).toUpperCase();

  const CITIES = 'Adana,Adıyaman,Afyonkarahisar,Ağrı,Aksaray,Amasya,Ankara,Antalya,Ardahan,Artvin,Aydın,Balıkesir,Bartin,Batman,Bayburt,Bilecik,Bingöl,Bitlis,Bolu,Burdur,Bursa,Çanakkale,Çankırı,Çorum,Denizli,Diyarbakır,Düzce,Edirne,Elazığ,Erzincan,Erzurum,Eskişehir,Gaziantep,Giresun,Gümüşhane,Hakkari,Hatay,Iğdır,Isparta,İstanbul,İzmir,Kahramanmaraş,Karabük,Karaman,Kars,Kastamonu,Kayseri,Kilis,Kırıkkale,Kırklareli,Kırşehir,Kocaeli,Konya,Kütahya,Malatya,Manisa,Mardin,Mersin,Muğla,Muş,Nevşehir,Niğde,Ordu,Osmaniye,Rize,Sakarya,Samsun,Şanlıurfa,Siirt,Sinop,Şırnak,Sivas,Tekirdağ,Tokat,Trabzon,Tunceli,Uşak,Van,Yalova,Yozgat,Zonguldak'.split(',');
  const cityOptions = (sel) => `<option value="">İl seç</option>${CITIES.map((c) => `<option${c === sel ? ' selected' : ''}>${c}</option>`).join('')}${sel && !CITIES.includes(sel) ? `<option selected>${esc(sel)}</option>` : ''}`;

  /* ---------- Ortak parçalar ---------- */
  const errorBox = (e, retry) => `<div class="msg msg--error" role="alert"><p>${esc(e?.message || 'İşlemi şu anda tamamlayamadık. Lütfen tekrar dene.')}</p>${e?.requestId && (e.status >= 500 || e.kind === 'unknown') ? `<p class="msg__id">Destek için kod: <code>${esc(e.requestId)}</code></p>` : ''}${retry ? '<button class="btn btn--sm btn--ghost" type="button" data-retry>Tekrar dene</button>' : ''}</div>`;
  const loading = (text = 'Bilgilerin hazırlanıyor…') => `<div class="skel" role="status" aria-live="polite"><span class="sr-only">${text}</span><i></i><i></i><i></i></div>`;
  const badge = (tone, text) => `<span class="badge badge--${tone}"><span class="badge__dot" aria-hidden="true"></span>${esc(text)}</span>`;
  const ACT_TONE = { PENDING: 'warn', ACTIVATED: 'ok', EXPIRED: 'muted', INELIGIBLE: 'muted', REVOKED: 'bad' };
  const ORD_TONE = { RECEIVED: 'info', PREPARING: 'warn', SHIPPED: 'info', DELIVERED: 'ok', CANCELLED: 'muted' };
  const placeholder = `<span class="ph" aria-hidden="true"><img src="assets/brand/amblem-siyah.png" alt=""></span>`;
  const rewardPic = (r, w = 600, h = 500) => (r?.imageUrl ? `<img src="${esc(r.imageUrl)}" alt="${esc(r.name)}" loading="lazy" width="${w}" height="${h}" onerror="this.replaceWith(Object.assign(document.createElement('span'),{className:'ph'}))">` : placeholder);

  // Sunucuya ulaşılamazsa (önizleme, bakım) seçilen hediyeler örnek olarak gösterilir. Görseller temsilîdir; marka fotoğrafı değildir.
  // Puan değerleri yeni kurallarla belirlenecek; bu yüzden puan yazılmaz ve sipariş açılmaz.
  const ORNEK = [
    ['corap', 'Nike Running Lightweight Çorap', 'RUNNING'], ['suluk', 'Nike Hyperfuel Suluk', 'CYCLING'],
    ['tisort', 'Under Armour Tech 2.0 Tişört', 'FITNESS'], ['spor-cantasi', 'adidas Tiro League Spor Çantası', 'FITNESS'],
    ['kask', 'Van Rysel RoadR 500 Kask', 'CYCLING'], ['padel-raketi', 'adidas Drive 3.2 Padel Raketi', 'PADEL'],
    ['kosu-ayakkabisi', 'Nike Pegasus 41 Koşu Ayakkabısı', 'RUNNING'], ['saat', 'Garmin Forerunner 70 Saat', 'RUNNING'],
  ].map(([id, name, sp]) => ({ id, name, sport: sp, imageUrl: `assets/img/hediye/${id}.webp` }));
  const offline = (e) => ['network', 'timeout', 'server'].includes(e?.kind);
  const ornekNot = '<li class="gifts__note" role="note"><strong>Örnek katalog.</strong> Mağazaya şu anda ulaşamıyoruz; planlanan hediyelerden örnekler gösteriliyor. Puan değerleri yakında. <button class="link" type="button" data-retry>Yeniden dene</button></li>';
  const ornekKart = (r) => `<li class="gift gift--ornek"><div class="gift__pic">${rewardPic(r)}</div><div class="gift__text"><h3>${esc(r.name)}</h3><p class="gift__points">${r.sport ? esc(sport(r.sport)) + ' · ' : ''}Puan değeri yakında</p></div></li>`;

  /** Puan sayacı: her puan bir eğik çizgi. Uzun hedefte çizgiler okunmaz, tek çubuğa döner. */
  const cizgi = (hedef, dolu, { bekleyen = 0, yeni = false, etiket } = {}) => {
    const d = Math.max(0, Math.min(hedef, dolu)), b = Math.max(0, Math.min(hedef - d, bekleyen));
    const ad = etiket || `${num(hedef)} puanın ${num(d)} tanesi doldu${b ? `, ${num(b)} puan alınmayı bekliyor` : ''}`;
    if (hedef > 20) return `<div class="cz cz--uzun" role="img" aria-label="${ad}" style="--d:${(d / hedef) * 100}%;--b:${((d + b) / hedef) * 100}%"><i></i></div>`;
    return `<div class="cz${yeni ? ' cz--yeni' : ''}" role="img" aria-label="${ad}">${Array.from({ length: hedef }, (_, k) => `<i class="${k < d ? 'is-dolu' : k < d + b ? 'is-bekler' : ''}${yeni && k === d - 1 ? ' is-son' : ''}" style="--k:${k}"></i>`).join('')}</div>`;
  };

  /** Üye şu an nerede, sırada ne var? Hesabım'ın özeti ve ana sayfanın üstü aynı cevabı kullanır. */
  const uyeDurumu = (d, gifts) => {
    const sorted = gifts.slice().sort((a, b) => a.pointsCost - b.pointsCost);
    const alinir = sorted.filter((g) => g.pointsCost <= d.balance);
    const orders = d.orders.slice().sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    const son = orders[0];
    // Teslim edilen hediye iki hafta boyunca üstte kalır, sonra yerini yeni hedefe bırakır.
    const teslim = son?.status === 'DELIVERED' && Date.now() - new Date(son.updatedAt || son.createdAt) < 14 * 864e5 ? son : null;
    const bekleyen = d.pendingActivations.filter((x) => new Date(x.expiresAt) > Date.now()).sort((a, b) => new Date(a.expiresAt) - new Date(b.expiresAt));
    const siparis = orders.find((o) => o.status === 'SHIPPED') || orders.find((o) => ['PREPARING', 'RECEIVED'].includes(o.status)) || teslim;
    const uzak = sorted.filter((g) => g.pointsCost > d.balance), ayni = siparis && (siparis.rewardId || siparis.reward?.id);
    return {
      siparis,
      acikSiparis: orders.filter((o) => ['SHIPPED', 'PREPARING', 'RECEIVED'].includes(o.status)).length,
      bekleyen, alinir, sonraki: uzak.find((g) => g.id !== ayni) || uzak[0], // yeni hedef, az önce alınan hediyeden farklı olsun
    };
  };
  const SIPARIS_BASLIK = { RECEIVED: 'Siparişin alındı', PREPARING: 'Hediyen hazırlanıyor', SHIPPED: 'Hediyen yolda', DELIVERED: 'Hediyen sende' };
  const kalanSure = (iso) => {
    const h = Math.floor((new Date(iso).getTime() - Date.now()) / 36e5), g = Math.floor(h / 24);
    return h < 0 ? 'Süresi doldu' : g >= 1 ? `<strong>${g} gün</strong> kaldı` : `<strong>${Math.max(1, h)} saat</strong> kaldı`;
  };

  // Canlı bildirim alanı: işlem sonuçları ekran okuyucuya duyurulur.
  const live = (() => { const el = document.createElement('div'); el.className = 'toast'; el.setAttribute('role', 'status'); el.setAttribute('aria-live', 'polite'); document.body.append(el); let t; return (text, tone = 'ok') => { el.textContent = text; el.dataset.tone = tone; el.classList.add('is-on'); clearTimeout(t); t = setTimeout(() => el.classList.remove('is-on'), 5000); }; })();

  /** Onay penceresi. Odak içeride kalır (modal dialog), kapanınca tetikleyen öğeye döner. */
  const confirmBox = ({ title, body, ok = 'Onayla', cancel = 'Vazgeç' }) => new Promise((resolve) => {
    const opener = document.activeElement;
    const d = document.createElement('dialog');
    d.className = 'modal'; d.setAttribute('aria-labelledby', 'modal-t'); d.setAttribute('data-lenis-prevent', '');
    d.innerHTML = `<h2 id="modal-t">${esc(title)}</h2><div class="modal__body">${body}</div><div class="modal__actions"><button class="btn btn--dark" type="button" value="ok">${esc(ok)}</button><button class="btn btn--line-dark" type="button" value="no" autofocus>${esc(cancel)}</button></div>`;
    document.body.append(d);
    let answer = false;
    d.addEventListener('click', (e) => { const b = e.target.closest('button[value]'); if (b) { answer = b.value === 'ok'; d.close(); } else if (e.target === d) d.close(); });
    d.addEventListener('close', () => { d.remove(); window.__lenis?.start(); opener?.focus?.({ preventScroll: true }); resolve(answer); });
    window.__lenis?.stop();
    d.showModal();
  });

  // Düğme işlem sürerken kilitlenir; çift tıklama ikinci istek göndermez.
  const busy = async (btn, fn) => {
    if (btn?.disabled) return;
    const text = btn?.innerHTML;
    if (btn) { btn.disabled = true; btn.setAttribute('aria-busy', 'true'); }
    try { return await fn(); } finally { if (btn?.isConnected) { btn.disabled = false; btn.removeAttribute('aria-busy'); btn.innerHTML = text; } }
  };

  // Giriş sonrası dönülecek sayfa: yalnızca bu sitenin bir .html sayfası olabilir.
  const safeNext = (v) => (v && /^[a-z0-9-]+\.html(\?[\w=&%.-]*)?(#[\w-]*)?$/i.test(v) ? v : '');
  const loginHref = (next = location.pathname.split('/').pop() + location.search) => `giris.html?sonra=${encodeURIComponent(safeNext(next) || 'hesabim.html')}`;

  /* ---------- Üst menü ---------- */
  let shown = null;
  const roll = (els, a, b) => {
    if (calm || a === null || a === b) { els.forEach((el) => { el.textContent = num(b); }); return; }
    const t0 = performance.now();
    const step = (t) => { const p = Math.min(1, (t - t0) / 900), v = a + (b - a) * (1 - Math.pow(1 - p, 4)); els.forEach((el) => { el.textContent = num(Math.round(v)); }); if (p < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
    // Değişim anı: hap kısa bir parlama yapar, fark yukarı süzülür
    els.forEach((el) => {
      const cta = el.closest('[data-cta]'); if (!cta) return;
      cta.classList.remove('is-flash'); void cta.offsetWidth; cta.classList.add('is-flash');
      const d = document.createElement('span'); d.className = 'cta-delta'; d.setAttribute('aria-hidden', 'true');
      d.textContent = (b > a ? '+' : '−') + num(Math.abs(b - a)); cta.append(d);
      d.addEventListener('animationend', () => d.remove(), { once: true });
    });
  };
  const header = async () => {
    const signed = HZA.me.signedIn();
    $$('[data-login]').forEach((a) => { a.hidden = signed; });
    $$('[data-guest]').forEach((el) => { el.hidden = signed; });
    $$('[data-uye]').forEach((el) => { el.hidden = !signed; });
    $$('main a.btn[href="katil.html"], main a[data-member]').forEach((a) => {
      a.dataset.member = ''; a.href = signed ? 'hesabim.html' : 'katil.html'; a.textContent = signed ? 'Hesabıma git' : 'Kulübe katıl';
    });
    $$('[data-cta]').forEach((a) => {
      a.href = signed ? 'hesabim.html' : 'katil.html';
      a.innerHTML = signed ? 'Hesabım <span class="cta-points" hidden></span>' : 'Kulübe katıl';
      const here = page === (signed ? 'hesabim' : 'katil');
      here ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current');
      a.removeAttribute('aria-label');
    });
    $$('[data-admin-link]').forEach((el) => { el.hidden = true; });
    if (!signed) { shown = null; return; }
    try {
      const p = await HZA.me.profile();
      if (!p) return header();
      $$('[data-admin-link]').forEach((el) => { el.hidden = !p.adminRoles?.length; });
      if (!p.onboardingCompletedAt) return;
      const bal = await HZA.me.balance();
      const els = $$('.cta-points');
      els.forEach((el) => { el.hidden = false; });
      let prev = shown;
      if (prev === null) { try { const k = sessionStorage.getItem('hza-bakiye'); prev = k === null ? null : Number(k); } catch { prev = null; } }
      roll(els, prev, bal); shown = bal;
      try { sessionStorage.setItem('hza-bakiye', String(bal)); } catch { /* gizli pencere */ }
      $$('[data-cta]').forEach((a) => a.setAttribute('aria-label', `Hesabım, ${num(bal)} Aktif Puan`));
    } catch { /* menü, veri gelmese de çalışır */ }
  };

  /* =====================================================================
     Giriş ve üyelik (giris.html, katil.html)
     Yalnız Google ve Apple. Kimlik token'ı yalnızca bu sayfanın belleğinde durur.
     ===================================================================== */
  const authBox = $('[data-auth]');
  if (authBox) {
    const params = new URLSearchParams(location.search);
    const next = safeNext(params.get('sonra')) || 'hesabim.html';
    // Davet kodu Apple dönüşünde kaybolmasın diye sekme içinde tutulur.
    let davet = (params.get('davet') || '').match(/^[\w-]{3,32}$/)?.[0] || '';
    try { davet ? sessionStorage.setItem('hza-davet', davet) : (davet = sessionStorage.getItem('hza-davet') || ''); } catch { /* yalnızca bu sayfada */ }
    const ADIMLAR = ['Hesap', 'Profil', 'Strava'];
    const steps = (at) => `<ol class="steps" aria-label="Üyelik adımları">${ADIMLAR.map((s, i) => `<li${i === at ? ' aria-current="step"' : ''}${i < at ? ' class="is-done"' : ''}>${s}</li>`).join('')}</ol>`;
    let pending = null; // { provider, proof: { idToken } | { identityTicket }, email, profile }
    const msg = (html, tone = 'info') => { const m = $('[data-auth-msg]', authBox); if (m) { m.innerHTML = html; m.dataset.tone = tone; } };
    const off = (label) => `<button class="btn btn--line-dark btn--block auth-g" type="button" data-google-kapali><svg viewBox="0 0 48 48" aria-hidden="true" width="18" height="18"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.6 13.2l7.9 6.2C12.4 13.7 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.6 6.9l7.4 5.8c4.3-4 6.9-9.9 6.9-17.2z"/><path fill="#FBBC05" d="M10.5 28.6c-.5-1.4-.8-3-.8-4.6s.3-3.2.8-4.6l-7.9-6.2C1 16.5 0 20.1 0 24s1 7.5 2.6 10.8l7.9-6.2z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.4-5.8c-2.1 1.4-4.8 2.3-8.5 2.3-6.3 0-11.6-4.2-13.5-9.9l-7.9 6.2C6.6 42.6 14.6 48 24 48z"/></svg>${label}</button>`;

    // Giriş sayfasında başlık adıma göre değişir; ilk kez gelen kişi "kaldığı yerden devam" etmez.
    const basliklar = $$('.giris h1 > span:not(.sr-only)'), ilk = basliklar.map((x) => x.textContent);
    const baslik = (yazi) => basliklar.forEach((x, i) => { x.textContent = yazi[i]; });

    const choose = () => {
      baslik(ilk);
      const yonetici = authBox.dataset.auth === 'giris' && window.HZA_ORNEK; // yalnızca localhost'ta tanımlıdır
      authBox.innerHTML = `${authBox.dataset.auth === 'katil' ? steps(0) : ''}${davet && authBox.dataset.auth === 'katil' ? '<p class="auth-davet">Arkadaşın seni davet etti.</p>' : ''}
        ${yonetici ? '<div class="auth-yerel"><button class="btn btn--dark btn--block" type="button" data-yonetici>Yönetici olarak gir</button><p>Örnek hesap, 500 puan. Yalnızca bu bilgisayarda görünür.</p></div>' : ''}
        <div class="auth-providers">
          <div class="auth-google" data-google>${off('Google ile devam et')}</div>
          <button class="btn btn--dark btn--block auth-apple" type="button" data-apple><svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M16.37 12.6c-.03-2.6 2.12-3.85 2.22-3.91-1.21-1.77-3.09-2.01-3.76-2.04-1.6-.16-3.12.94-3.93.94-.81 0-2.06-.92-3.39-.89-1.74.03-3.35 1.01-4.25 2.57-1.81 3.14-.46 7.79 1.3 10.34.86 1.25 1.89 2.65 3.24 2.6 1.3-.05 1.79-.84 3.36-.84 1.57 0 2.01.84 3.38.81 1.4-.03 2.29-1.27 3.14-2.53.99-1.45 1.4-2.86 1.42-2.93-.03-.01-2.72-1.04-2.75-4.12zM13.79 4.97c.72-.87 1.2-2.07 1.07-3.27-1.03.04-2.28.69-3.02 1.55-.66.77-1.24 2-1.09 3.18 1.15.09 2.32-.58 3.04-1.46z"/></svg>Apple ile devam et</button>
          <button class="btn btn--line-dark btn--block auth-e" type="button" data-eposta><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" width="18" height="18"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="m4 7.5 8 6 8-6"/></svg>E-posta ile devam et</button>
        </div>
        <p class="auth-msg" role="status" aria-live="polite" data-auth-msg></p>`;
      $('[data-yonetici]', authBox)?.addEventListener('click', () => { if (yonetici.gir()) location.assign(next); else msg('Tarayıcın oturum kaydına izin vermiyor. Gizli pencereyi kapatıp yeniden dene.', 'error'); });
      const g = $('[data-google]', authBox), apple = $('[data-apple]', authBox);
      const kapali = (ad) => msg(`${ad} ile giriş şu anda açık değil. E-postanla devam edebilirsin.`, 'error');
      let durum = null; // sunucunun açık giriş yolları
      g.addEventListener('click', (e) => { if (e.target.closest('[data-google-kapali]')) kapali('Google'); });
      $('[data-eposta]', authBox).addEventListener('click', () => { eposta(); });
      apple.addEventListener('click', (e) => (durum && !durum.apple.enabled ? kapali('Apple') : busy(e.currentTarget, () => HZA.auth.startApple().catch((err) => (err.kind === 'network' || /henüz açılmadı/.test(err.message) ? kapali('Apple') : msg(esc(err.message), 'error'))))));
      // Backend hangi girişleri sunuyorsa onlar açılır. Google istemci kimliği de oradan gelir.
      HZA.auth.providers().then((pv) => {
        if (!authBox.contains(g)) return; // ekran bu arada değişti
        durum = pv;
        const googleId = pv ? pv.google.clientId : HZA.config.googleClientId;
        if (googleId) HZA.auth.renderGoogle(g, (t) => withToken('GOOGLE', { idToken: t }, { email: emailOf(t) }), googleId).catch((e) => { g.innerHTML = off('Google ile devam et'); msg(esc(e.message), 'error'); });
      });
    };

    /* E-posta ile giriş ve üyelik: adres → 6 haneli kod → üyeyse Hesabım, değilse profil formu. */
    const EPOSTA = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    const eposta = (deger = '') => {
      authBox.innerHTML = `${authBox.dataset.auth === 'katil' ? steps(0) : ''}
        <form class="auth-form" data-eposta-form novalidate>
          <div class="field"><label for="g-eposta">E-posta adresin</label><input id="g-eposta" name="email" type="email" inputmode="email" autocomplete="email" autocapitalize="none" spellcheck="false" required maxlength="254" value="${esc(deger)}" aria-describedby="g-eposta-not"><p class="field__hint" id="g-eposta-not">Sana 6 haneli bir kod göndereceğiz. Şifre gerekmez.</p></div>
          <p class="auth-msg" role="status" aria-live="polite" data-auth-msg></p>
          <button class="btn btn--dark btn--block" type="submit">Kod gönder</button>
          <button class="link join__signin" type="button" data-restart>Diğer giriş yolları</button>
        </form>`;
      const f = $('[data-eposta-form]', authBox), alan = f.elements.email;
      $('[data-restart]', f).addEventListener('click', choose);
      f.addEventListener('submit', (e) => {
        e.preventDefault();
        const adres = alan.value.trim();
        alan.removeAttribute('aria-invalid');
        if (!EPOSTA.test(adres)) { alan.setAttribute('aria-invalid', 'true'); msg('Geçerli bir e-posta adresi yaz.', 'error'); alan.focus(); return; }
        busy(e.submitter || $('[type=submit]', f), async () => { try { kod(adres, await HZA.auth.emailStart(adres)); } catch (err) { msg(esc(err.message), 'error'); } });
      });
      alan.focus();
    };

    const kod = (adres, { deneme } = {}) => {
      const denemeNotu = (k) => (k ? `Deneme: e-posta gönderilmedi, kodun <strong>${esc(k)}</strong>.` : '');
      authBox.innerHTML = `${authBox.dataset.auth === 'katil' ? steps(0) : ''}
        <form class="auth-form" data-kod-form novalidate>
          <div class="field"><label for="g-kod">6 haneli kod</label><input id="g-kod" class="auth-kod" name="code" type="text" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]*" maxlength="6" required aria-describedby="g-kod-not"><p class="field__hint" id="g-kod-not">${deneme ? `<strong>${esc(adres)}</strong> ile devam ediyorsun.` : `<strong>${esc(adres)}</strong> adresine gönderdik. Gelmediyse istenmeyen klasörüne bak.`}</p></div>
          <p class="auth-msg" role="status" aria-live="polite" data-auth-msg>${denemeNotu(deneme)}</p>
          <button class="btn btn--dark btn--block" type="submit">Devam et</button>
          <div class="auth-alt"><button class="link join__signin" type="button" data-yeniden>Yeni kod iste</button><button class="link join__signin" type="button" data-degistir>E-postayı değiştir</button></div>
        </form>`;
      const f = $('[data-kod-form]', authBox), alan = f.elements.code, tekrar = $('[data-yeniden]', f), gonder = $('[type=submit]', f);
      // Arka arkaya kod istenmesin: 30 saniye bekletilir.
      const bekle = (sn) => { if (!tekrar.isConnected) return; tekrar.disabled = sn > 0; tekrar.textContent = sn > 0 ? `Yeni kod iste (${sn})` : 'Yeni kod iste'; if (sn > 0) setTimeout(bekle, 1000, sn - 1); };
      bekle(30);
      $('[data-degistir]', f).addEventListener('click', () => eposta(adres));
      tekrar.addEventListener('click', async () => {
        tekrar.disabled = true;
        try { const r = await HZA.auth.emailStart(adres); msg(denemeNotu(r.deneme) || 'Yeni kod gönderildi.'); alan.value = ''; alan.focus(); bekle(30); } catch (err) { msg(esc(err.message), 'error'); tekrar.disabled = false; }
      });
      alan.addEventListener('input', () => { alan.value = alan.value.replace(/\D/g, ''); alan.removeAttribute('aria-invalid'); if (alan.value.length === 6 && !gonder.disabled) f.requestSubmit(gonder); });
      f.addEventListener('submit', (e) => {
        e.preventDefault();
        if (alan.value.length !== 6) { alan.setAttribute('aria-invalid', 'true'); msg('E-postandaki 6 haneli kodu yaz.', 'error'); alan.focus(); return; }
        busy(gonder, async () => {
          try { const r = await HZA.auth.emailVerify(adres, alan.value); await withToken('EMAIL', { identityTicket: r.identityTicket }, { email: r.identity?.email || adres }); }
          catch (err) { alan.setAttribute('aria-invalid', 'true'); msg(esc(err.message), 'error'); alan.select(); }
        });
      });
      alan.focus();
    };

    // Google kimlik token'ındaki e-posta yalnızca formda göstermek için okunur; doğrulamayı backend yapar.
    const emailOf = (t) => { try { return JSON.parse(decodeURIComponent(escape(atob(t.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))))).email || ''; } catch { return ''; } };

    const withToken = async (provider, proof, extra = {}) => {
      msg('Giriş yapılıyor…');
      try {
        const r = await HZA.auth.login(provider, proof);
        if (r.registered) { location.replace(next); return; }
        pending = { provider, proof, email: extra.email || '', profile: extra.profile || {} };
        register();
      } catch (e) { msg(esc(e.message), 'error'); }
    };

    const register = (error) => {
      const p = pending.profile || {};
      baslik(['Üyeliğini ', 'tamamla.']);
      authBox.innerHTML = `${steps(1)}
        <p class="sub">Üyeliğini tamamlamak için birkaç bilgi gerekiyor${pending.email ? `. <span class="bol-me">E-posta:</span> <strong>${esc(pending.email)}</strong>` : ''}.</p>
        <form class="join__form" data-register novalidate>
          <div class="field"><label for="r-ad">Ad</label><input id="r-ad" name="firstName" autocomplete="given-name" required value="${esc(p.firstName || '')}"></div>
          <div class="field"><label for="r-soyad">Soyad</label><input id="r-soyad" name="lastName" autocomplete="family-name" required value="${esc(p.lastName || '')}"></div>
          <div class="field"><label for="r-dogum">Doğum tarihi</label><input id="r-dogum" name="birthDate" type="date" autocomplete="bday" required aria-describedby="r-dogum-not"><p class="field__hint" id="r-dogum-not">Üyelik 18 yaş ve üzeri içindir.</p></div>
          <div class="field"><label for="r-tel">Telefon</label><input id="r-tel" name="phone" type="tel" inputmode="tel" autocomplete="tel" required></div>
          <div class="field"><label for="r-il">Şehir</label><select id="r-il" name="city" required>${cityOptions()}</select></div>
          <fieldset class="field checks"><legend>İlgilendiğin sporlar</legend>${Object.entries(L.sport).map(([k, v]) => `<label><input type="checkbox" name="sports" value="${k}"><span>${v}</span></label>`).join('')}</fieldset>
          <label class="join__check"><input type="checkbox" name="kvkk" required><span><a href="kvkk.html" target="_blank" rel="noopener">KVKK Aydınlatma Metni</a>’ni okudum.</span></label>
          <div data-form-error>${error ? errorBox(error) : ''}</div>
          <button class="btn btn--dark btn--block" type="submit">Üyeliğimi oluştur</button>
          <button class="link join__signin" type="button" data-restart>Başka hesapla devam et</button>
        </form>`;
      const f = $('[data-register]', authBox);
      $('[data-restart]', f).addEventListener('click', () => { pending = null; choose(); });
      f.addEventListener('submit', (e) => {
        e.preventDefault();
        const fd = new FormData(f), sports = fd.getAll('sports');
        const bad = [...f.querySelectorAll('input[required], select[required]')].filter((el) => (el.type === 'checkbox' ? !el.checked : !el.value.trim()));
        f.querySelectorAll('[aria-invalid]').forEach((el) => el.removeAttribute('aria-invalid'));
        bad.forEach((el) => el.setAttribute('aria-invalid', 'true'));
        const errBox = $('[data-form-error]', f);
        if (bad.length || !sports.length) { errBox.innerHTML = errorBox({ message: !sports.length && !bad.length ? 'En az bir spor seç.' : 'Lütfen işaretli alanları doldur.' }); (bad[0] || f.querySelector('[name=sports]')).focus(); return; }
        busy(e.submitter, async () => {
          try {
            await HZA.auth.register({ provider: pending.provider, ...pending.proof, firstName: fd.get('firstName').trim(), lastName: fd.get('lastName').trim(), birthDate: fd.get('birthDate'), phone: fd.get('phone').trim(), city: fd.get('city'), sports });
            if (davet) { await HZA.me.useInvite(davet).catch(() => {}); try { sessionStorage.removeItem('hza-davet'); } catch { /* yok */ } }
            pending = null;
            location.replace(next === 'hesabim.html' ? 'hesabim.html?yeni=1' : next);
          } catch (err) {
            if (err.kind === 'auth') { pending = null; choose(); msg('Giriş süresi doldu. Lütfen hesabınla yeniden devam et.', 'error'); return; }
            if (/Account already registered/.test(err.message) || err.status === 409 && /zaten üyesin/.test(err.message)) { const t = pending; pending = null; return withToken(t.provider, t.proof, { email: t.email, profile: t.profile }); }
            errBox.innerHTML = errorBox(err);
            (err.fields || []).forEach((n) => f.elements[n]?.setAttribute?.('aria-invalid', 'true'));
            errBox.querySelector('[role=alert]')?.focus?.();
          }
        });
      });
      $('#r-ad', f).focus();
    };

    if (HZA.me.signedIn() && !location.hash) { location.replace(next); }
    else {
      choose();
      // Apple dönüşü: #apple=<tek kullanımlık kod> ya da #apple-hata=<neden>. Adres hemen temizlenir.
      const h = new URLSearchParams(location.hash.slice(1));
      if (h.has('apple') || h.has('apple-hata')) {
        history.replaceState(null, '', location.pathname + location.search);
        if (h.get('apple-hata')) msg(h.get('apple-hata') === 'iptal' ? 'Apple ile giriş iptal edildi.' : 'Apple ile giriş tamamlanamadı. Lütfen tekrar dene.', 'error');
        else {
          msg('Apple hesabın doğrulanıyor…');
          HZA.auth.appleExchange(h.get('apple'))
            .then((r) => withToken('APPLE', { identityTicket: r.identityTicket }, { email: r.identity?.email, profile: r.profile }))
            .catch((e) => msg(esc(e.kind === 'auth' ? 'Apple girişinin süresi doldu. Lütfen tekrar dene.' : e.message), 'error'));
        }
      }
    }
  }

  /* =====================================================================
     Mağaza (hediyeler.html) ve sipariş penceresi
     ===================================================================== */
  const grid = $('[data-store]');
  let list = [], sportFilter = 'ALL', dialog, opener;

  // Üyenin mağazadaki durumu: misafir, üyeliği eksik ya da bakiyesi bilinen üye.
  const memberState = async () => {
    if (!HZA.me.signedIn()) return { kind: 'guest' };
    const p = await HZA.me.profile().catch(() => null);
    if (!p) return { kind: 'guest' };
    if (!p.onboardingCompletedAt) return { kind: 'onboarding', profile: p };
    return { kind: 'member', profile: p, balance: await HZA.me.balance() };
  };

  const drawStore = async () => {
    if (!grid) return;
    const count = $('[data-count]'), bal = $('[data-balance]');
    grid.setAttribute('aria-busy', 'true');
    if (!list.length) grid.innerHTML = Array.from({ length: 4 }, () => '<li class="gift gift--skel" aria-hidden="true"><div class="gift__pic"></div><div class="gift__text"><i></i><i></i></div></li>').join('');
    try {
      const [rewards, m] = await Promise.all([HZA.rewards.list(), memberState()]);
      list = rewards; $('[data-sort]').disabled = false;
      bal.innerHTML = m.kind === 'member' ? `<span>Bakiyen</span><strong class="${m.balance < 0 ? 'is-negative' : ''}" data-balance-num>${num(m.balance)}</strong><span>Aktif Puan</span>`
        : m.kind === 'onboarding' ? '<a class="link" href="hesabim.html">Sipariş için üyeliğini tamamla</a>'
        : `<span class="store__guest"><a class="link" href="${loginHref('hediyeler.html')}">Giriş yap</a> ya da <a class="link" href="katil.html">kulübe katıl</a>, bakiyeni burada gör.</span>`;
      const dir = $('[data-sort]').value === 'azalan' ? -1 : 1;
      const shownList = rewards.filter((r) => sportFilter === 'ALL' || !r.sport || r.sport === sportFilter).sort((a, b) => (a.pointsCost - b.pointsCost) * dir);
      count.textContent = `${shownList.length} hediye`;
      if (!rewards.length) { grid.innerHTML = '<li class="empty">Hediye kataloğu hazırlanıyor. Yakında burada olacak.</li>'; return; }
      if (!shownList.length) { grid.innerHTML = '<li class="empty">Bu sporda henüz hediye yok. Başka bir spor seç.</li>'; return; }
      const before = new Map($$('li[data-key]', grid).map((li) => [li.dataset.key, li.getBoundingClientRect()]));
      grid.innerHTML = shownList.map((r) => {
        const short = m.kind === 'member' && m.balance < r.pointsCost;
        const label = m.kind !== 'member' ? 'İncele' : short ? `${num(r.pointsCost - m.balance)} puan daha` : 'Puanla al';
        return `<li class="gift${short ? ' gift--short' : ''}" data-key="${esc(r.id)}">
          <div class="gift__pic">${rewardPic(r)}</div>
          <div class="gift__text"><h3>${esc(r.name)}</h3><p class="gift__points"><strong>${num(r.pointsCost)}</strong> Aktif Puan <span>· ${esc(sport(r.sport))}</span></p>
            ${short ? cizgi(r.pointsCost, m.balance) : ''}</div>
          <button class="${m.kind !== 'member' ? 'gift__ac' : `btn btn--sm ${short ? 'btn--ghost' : 'btn--primary'}`}" type="button" data-gift="${esc(r.id)}" aria-label="${esc(r.name)}: ${label}">${label}</button>
        </li>`;
      }).join('');
      if (before.size && !calm) $$('li[data-key]', grid).forEach((li, i) => {
        const was = before.get(li.dataset.key), now = li.getBoundingClientRect();
        if (was) li.animate([{ transform: `translate(${was.left - now.left}px, ${was.top - now.top}px)` }, { transform: 'none' }], { duration: 550, easing: 'cubic-bezier(.16,1,.3,1)' });
        else li.animate([{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'none' }], { duration: 450, delay: 60 + i * 30, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' });
      });
    } catch (e) {
      if (offline(e)) {
        const shown = ORNEK.filter((r) => sportFilter === 'ALL' || !r.sport || r.sport === sportFilter);
        count.textContent = `${shown.length} örnek hediye`;
        bal.textContent = ''; $('[data-sort]').disabled = true;
        grid.innerHTML = ornekNot + (shown.length ? shown.map(ornekKart).join('') : '<li class="empty">Bu sporda örnek hediye yok. Başka bir spor seç.</li>');
        return;
      }
      count.textContent = '';
      grid.innerHTML = `<li class="empty">${errorBox(e, true)}</li>`;
    } finally { grid.removeAttribute('aria-busy'); }
  };

  const shell = (r, inner) => `
    <button class="claim__close" type="button" data-close aria-label="Kapat"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button>
    <div class="claim__pic">${rewardPic(r, 600, 700)}</div>
    <div class="claim__body">${inner}</div>`;
  const intro = (r) => `<h2 id="claim-title" tabindex="-1">${esc(r.name)}</h2><p>${esc(r.description)}</p><p class="claim__points"><strong>${num(r.pointsCost)}</strong> Aktif Puan · ${esc(sport(r.sport))}</p>`;

  const addressForm = (a = {}, prefix = 'a') => `
    <div class="field"><label for="${prefix}-baslik">Adres başlığı</label><input id="${prefix}-baslik" name="title" required placeholder="Ev, iş…" value="${esc(a.title)}"></div>
    <div class="field"><label for="${prefix}-alici">Alıcı adı</label><input id="${prefix}-alici" name="recipientName" autocomplete="name" required value="${esc(a.recipientName)}"></div>
    <div class="field"><label for="${prefix}-tel">Telefon</label><input id="${prefix}-tel" name="phone" type="tel" inputmode="tel" autocomplete="tel" required value="${esc(a.phone)}"></div>
    <div class="field"><label for="${prefix}-il">Şehir</label><select id="${prefix}-il" name="city" required>${cityOptions(a.city)}</select></div>
    <div class="field"><label for="${prefix}-ilce">İlçe</label><input id="${prefix}-ilce" name="district" autocomplete="address-level2" required value="${esc(a.district)}"></div>
    <div class="field"><label for="${prefix}-posta">Posta kodu <span class="opt">(isteğe bağlı)</span></label><input id="${prefix}-posta" name="postalCode" inputmode="numeric" autocomplete="postal-code" value="${esc(a.postalCode)}"></div>
    <div class="field field--wide"><label for="${prefix}-adres">Açık adres</label><textarea id="${prefix}-adres" name="line1" rows="2" autocomplete="street-address" required placeholder="Mahalle, cadde, sokak, bina ve daire no">${esc(a.line1)}</textarea></div>`;
  // Bir <form> ya da form içindeki bir kutudan okunur (siparişteki yeni adres alanları ayrı bir form değildir).
  const addressData = (box) => { const d = Object.fromEntries([...box.querySelectorAll('[name]')].map((el) => [el.name, el.value])); const out = {}; ['title', 'recipientName', 'phone', 'city', 'district', 'line1'].forEach((k) => { out[k] = String(d[k] || '').trim(); }); if (String(d.postalCode || '').trim()) out.postalCode = String(d.postalCode).trim(); return out; };
  const checkRequired = (form) => { const bad = [...form.querySelectorAll('[required]')].filter((el) => (el.type === 'checkbox' ? !el.checked : !String(el.value).trim())); form.querySelectorAll('[aria-invalid]').forEach((el) => el.removeAttribute('aria-invalid')); bad.forEach((el) => el.setAttribute('aria-invalid', 'true')); bad[0]?.focus(); return !bad.length; };
  const addrLine = (a) => [a.recipientName, a.phone, [a.district, a.city].filter(Boolean).join(', '), a.line1, a.postalCode].filter(Boolean).map(esc).join(' · ');

  // Telefonda formun önünü açar: büyük fotoğraf yerine küçük bir satır.
  const kucuk = (r, sonra) => `<div class="claim__ur">${rewardPic({ ...r, name: '' }, 120, 110)}<p><strong>${esc(r.name)}</strong><span>${num(r.pointsCost)} puan · sonra bakiyen ${num(sonra)}</span></p></div>`;

  const drawClaim = async (r) => {
    dialog.classList.remove('claim--form');
    dialog.innerHTML = shell(r, `${intro(r)}${loading()}`);
    let m;
    try { m = await memberState(); } catch (e) { dialog.innerHTML = shell(r, `${intro(r)}${errorBox(e)}`); return; }
    if (m.kind === 'guest') {
      dialog.innerHTML = shell(r, `${intro(r)}<p>Hediye kataloğu herkese açık. Sipariş vermek için üye olman gerekiyor.</p>
        <div class="claim__actions"><a class="btn btn--dark" href="katil.html?sonra=${encodeURIComponent(`hediyeler.html?hediye=${r.id}`)}">Üye ol</a><a class="btn btn--line-dark" href="${loginHref(`hediyeler.html?hediye=${r.id}`)}">Giriş yap</a></div>`);
      return;
    }
    if (m.kind === 'onboarding') {
      dialog.innerHTML = shell(r, `${intro(r)}<p>Sipariş için üyeliğinin tamamlanması gerekiyor. Strava hesabını bağlaman yeterli.</p><div class="claim__actions"><a class="btn btn--dark" href="hesabim.html">Üyeliğimi tamamla</a></div>`);
      return;
    }
    if (m.balance < r.pointsCost) {
      dialog.innerHTML = shell(r, `${intro(r)}${cizgi(r.pointsCost, m.balance)}
        <p><strong>${num(r.pointsCost - m.balance)} puan</strong> daha gerekiyor. Bakiyen <strong>${num(m.balance)}</strong>, hediye <strong>${num(r.pointsCost)}</strong> puan.</p>
        <div class="claim__actions"><a class="btn btn--dark" href="nasil-calisir.html">Puan nasıl kazanılır?</a></div>`);
      return;
    }
    // Adres seçimi
    let addresses = [];
    try { addresses = await HZA.me.addresses(); } catch (e) { dialog.innerHTML = shell(r, `${intro(r)}${errorBox(e)}`); return; }
    // Ad, telefon ve şehir üyelikten bilinir; üye yalnızca eksik olanı yazar.
    const p = m.profile, bilinen = { title: addresses.some((a) => a.title === 'Ev') ? '' : 'Ev', recipientName: [p.firstName, p.lastName].filter(Boolean).join(' '), phone: p.phone, city: p.city };
    const eksik = !bilinen.title || !bilinen.recipientName || !bilinen.phone || !bilinen.city;
    const yeniAdres = `<div class="kimlik field--wide" data-kimlik${eksik ? ' hidden' : ''}><p><span>Profilinden alındı</span><strong>${esc(bilinen.recipientName)}</strong><br>${esc(bilinen.phone)} · ${esc(bilinen.city)}</p><button class="link" type="button" data-degistir>Değiştir</button></div>
          <div class="claim__form field--wide" data-bilinen${eksik ? '' : ' hidden'}>
            <div class="field"><label for="c-baslik">Adres başlığı</label><input id="c-baslik" name="title" required placeholder="Ev, iş…" value="${esc(bilinen.title)}"></div>
            <div class="field"><label for="c-alici">Alıcı adı</label><input id="c-alici" name="recipientName" autocomplete="name" required value="${esc(bilinen.recipientName)}"></div>
            <div class="field"><label for="c-tel">Telefon</label><input id="c-tel" name="phone" type="tel" inputmode="tel" autocomplete="tel" required value="${esc(bilinen.phone)}"></div>
            <div class="field"><label for="c-il">Şehir</label><select id="c-il" name="city" required>${cityOptions(bilinen.city)}</select></div>
          </div>
          <div class="field field--wide"><label for="c-ilce">İlçe</label><input id="c-ilce" name="district" autocomplete="address-level2" required></div>
          <div class="field field--wide"><label for="c-adres">Açık adres</label><textarea id="c-adres" name="line1" rows="2" autocomplete="street-address" required placeholder="Mahalle, cadde, sokak, bina ve daire no"></textarea></div>
          <div class="field field--wide"><label for="c-posta">Posta kodu <span class="opt">(isteğe bağlı)</span></label><input id="c-posta" name="postalCode" inputmode="numeric" autocomplete="postal-code"></div>`;
    dialog.classList.add('claim--form');
    // Beden yalnızca hediyenin `sizes` listesi doluysa sorulur. Seçim, adres değiştirilip geri dönülünce korunur.
    const bedenler = Array.isArray(r.sizes) ? r.sizes : [];
    let beden = bedenler.length === 1 ? bedenler[0] : '';
    const pick = (selected, showNew = !addresses.length, error) => {
      dialog.innerHTML = shell(r, `${kucuk(r, m.balance - r.pointsCost)}<h2 id="claim-title" tabindex="-1">${bedenler.length ? 'Beden ve adres' : 'Nereye gelsin?'}</h2>
        <form class="claim__form" data-pick novalidate>
          ${bedenler.length ? `<fieldset class="field--wide beden" aria-describedby="beden-hata"><legend>Bedenin</legend><div class="beden__liste">
            ${bedenler.map((b) => `<label><input type="radio" name="size" value="${esc(b)}"${b === beden ? ' checked' : ''}><span>${esc(b)}</span></label>`).join('')}</div><p class="beden__hata" id="beden-hata" role="alert"></p></fieldset>` : ''}
          <fieldset class="field--wide addr-pick"${addresses.length ? '' : ' hidden'}><legend>Teslimat adresi</legend>
            ${addresses.map((a) => `<label class="addr-opt"><input type="radio" name="addressId" value="${esc(a.id)}"${a.id === selected ? ' checked' : ''}><span><strong>${esc(a.title)}</strong><span>${addrLine(a)}</span></span></label>`).join('')}
            <label class="addr-opt"><input type="radio" name="addressId" value="__new"${showNew ? ' checked' : ''}><span><strong>Yeni adres ekle</strong></span></label>
          </fieldset>
          <div class="claim__form field--wide" data-new ${showNew ? '' : 'hidden'}>${yeniAdres}</div>
          <div class="field--wide" data-err>${error ? errorBox(error) : ''}</div>
          <div class="claim__alt field--wide"><button class="btn btn--dark btn--block" type="submit">Devam et</button></div>
        </form>`);
      const f = $('[data-pick]', dialog), box = $('[data-new]', f);
      const toggle = () => { const isNew = f.elements.addressId.value === '__new'; box.hidden = !isNew; $$('[required]', box).forEach((el) => { el.disabled = !isNew; }); };
      f.addEventListener('change', toggle); toggle();
      f.addEventListener('change', (e) => { if (e.target.name === 'size') { beden = e.target.value; $('.beden', f).classList.remove('is-hata'); $('#beden-hata', f).textContent = ''; } });
      const ac = () => { $('[data-kimlik]', f).hidden = true; $('[data-bilinen]', f).hidden = false; };
      $('[data-degistir]', f).addEventListener('click', () => { ac(); $('#c-alici', f).focus(); });
      f.addEventListener('submit', (e) => {
        e.preventDefault();
        if (bedenler.length && !beden) { $('.beden', f).classList.add('is-hata'); $('#beden-hata', f).textContent = 'Devam etmek için bedenini seç.'; $('[name="size"]', f).focus(); return; }
        const v = f.elements.addressId.value;
        if (!v) { $('[data-err]', f).innerHTML = errorBox({ message: 'Bir teslimat adresi seç.' }); return; }
        if (v !== '__new') return summary(addresses.find((a) => a.id === v));
        if ($$('[required]', $('[data-bilinen]', f)).some((el) => !el.value.trim())) ac();
        if (!checkRequired(box)) return;
        busy(e.submitter, async () => {
          try { const a = await HZA.me.addAddress(addressData(box)); addresses = [a, ...addresses]; summary(a); }
          catch (err) { ac(); $('[data-err]', f).innerHTML = errorBox(err); (err.fields || []).forEach((n) => f.elements[n]?.setAttribute?.('aria-invalid', 'true')); }
        });
      });
    };
    const summary = (a, error) => {
      dialog.innerHTML = shell(r, `<h2 id="claim-title" tabindex="-1">Sipariş özeti</h2>
        <dl class="kv">
          <div><dt>Hediye</dt><dd>${esc(r.name)}</dd></div>
          ${beden ? `<div><dt>Beden</dt><dd><strong>${esc(beden)}</strong></dd></div>` : ''}
          <div><dt>Puan bedeli</dt><dd>${num(r.pointsCost)}</dd></div>
          <div><dt>Mevcut bakiye</dt><dd>${num(m.balance)}</dd></div>
          <div><dt>İşlem sonrası tahmini bakiye</dt><dd><strong>${num(m.balance - r.pointsCost)}</strong></dd></div>
          <div><dt>Teslimat</dt><dd>${esc(a.title)} · ${addrLine(a)}</dd></div>
        </dl>
        <p class="claim__legal">Kargo ücretini kulüp karşılar. Sipariş kargoya verilmeden iptal edilirse puanın otomatik iade edilir.</p>
        <div data-err>${error ? errorBox(error) : ''}</div>
        <div class="claim__actions"><button class="btn btn--primary" type="button" data-place>${num(r.pointsCost)} puanla sipariş ver</button><button class="btn btn--line-dark" type="button" data-back>${beden ? 'Beden ya da adresi değiştir' : 'Adresi değiştir'}</button></div>`);
      $('#claim-title', dialog).focus();
      $('[data-back]', dialog).addEventListener('click', () => pick(a.id, false));
      $('[data-place]', dialog).addEventListener('click', (e) => {
        const key = HZA.orders.newKey(); // bu tıklamaya ait; ağ tekrarlarında aynı kalır
        const btn = e.currentTarget;
        busy(btn, async () => {
          btn.textContent = 'Sipariş oluşturuluyor…';
          dialog.dataset.busy = '1';
          try {
            const o = await HZA.orders.create({ rewardId: r.id, addressId: a.id, size: beden }, key);
            dialog.classList.remove('claim--form');
            dialog.innerHTML = shell(r, `<p class="claim__ok" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg></p><h2 id="claim-title" tabindex="-1">Siparişin alındı</h2>
              <dl class="kv"><div><dt>Sipariş numarası</dt><dd><strong>${shortId(o.id)}</strong></dd></div>${beden ? `<div><dt>Beden</dt><dd>${esc(beden)}</dd></div>` : ''}<div><dt>Durum</dt><dd>${badge(ORD_TONE[o.status], L.order[o.status])}</dd></div><div><dt>Harcanan puan</dt><dd>${num(o.pointsSpent)}</dd></div></dl>
              <p>Kargoya verilince firma ve takip numarası hesabında görünür. Kargoya verilene kadar iptal edebilirsin.</p>
              <div class="claim__actions"><a class="btn btn--dark" href="hesabim.html">Siparişimi takip et</a><button class="btn btn--line-dark" type="button" data-close>Mağazaya dön</button></div>`);
            $('#claim-title', dialog).focus();
            dialog.classList.add('is-done');
            header(); drawStore();
          } catch (err) {
            if (err.kind === 'conflict') m.balance = await HZA.me.balance().catch(() => m.balance);
            summary(a, err);
          } finally { delete dialog.dataset.busy; }
        });
      });
    };
    pick(addresses[0]?.id);
  };

  const openClaim = async (id, from) => {
    let r = list.find((x) => x.id === id);
    if (!r) { try { r = await HZA.rewards.get(id); } catch (e) { live(e.message, 'error'); return; } }
    if (!dialog) {
      dialog = document.createElement('dialog');
      dialog.className = 'claim';
      dialog.setAttribute('aria-labelledby', 'claim-title');
      dialog.setAttribute('data-lenis-prevent', '');
      document.body.append(dialog);
      dialog.addEventListener('cancel', (e) => { if (dialog.dataset.busy) e.preventDefault(); }); // sipariş sürerken kapanmaz
      dialog.addEventListener('click', (e) => { if (dialog.dataset.busy) return; if (e.target === dialog || e.target.closest('[data-close]')) dialog.close(); });
      dialog.addEventListener('close', () => { dialog.classList.remove('is-done');
        document.documentElement.style.overflow = ''; window.__lenis?.start();
        $(`[data-gift="${CSS.escape(opener || '')}"]`)?.focus({ preventScroll: true });
        drawStore(); header();
      });
    }
    opener = from;
    dialog.showModal();
    document.documentElement.style.overflow = 'hidden'; window.__lenis?.stop();
    drawClaim(r);
  };

  if (grid) {
    grid.addEventListener('click', (e) => { const b = e.target.closest('[data-gift]'); if (b) openClaim(b.dataset.gift, b.dataset.gift); if (e.target.closest('[data-retry]')) drawStore(); });
    $('[data-sort]').addEventListener('change', drawStore);
    $$('[data-cat]').forEach((b) => b.addEventListener('click', () => {
      sportFilter = b.dataset.cat;
      $$('[data-cat]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      drawStore();
    }));
  }

  /* ---------- Seçili hediyeler (ana sayfa) ---------- */
  const drawFeatured = async () => {
    const box = $('[data-featured]');
    if (!box) return;
    try {
      const all = (await HZA.rewards.list()).slice().sort((a, b) => a.pointsCost - b.pointsCost).slice(0, 4);
      box.innerHTML = all.length ? all.map((r) => `<li><a class="gift" href="hediyeler.html?hediye=${encodeURIComponent(r.id)}"><div class="gift__pic">${rewardPic({ ...r, name: '' }, 600, 550)}</div>
        <div class="gift__text"><h3>${esc(r.name)}</h3><p class="gift__points"><strong>${num(r.pointsCost)}</strong> Aktif Puan</p></div></a></li>`).join('')
        : '<li class="empty">Hediye kataloğu hazırlanıyor. Yakında burada olacak.</li>';
    } catch {
      box.innerHTML = ORNEK.slice(3, 7).map((r) => `<li><a class="gift" href="hediyeler.html#magaza"><div class="gift__pic">${rewardPic({ ...r, name: '' }, 600, 550)}</div>
        <div class="gift__text"><h3>${esc(r.name)}</h3><p class="gift__points">Puan değeri yakında</p></div></a></li>`).join('');
    }
  };

  /* ---------- Ana sayfa: üye tanıtım yerine kendi durumunu görür ---------- */
  const drawHome = async () => {
    const box = page === 'index' && $('.hero-c__copy');
    if (!box || !HZA.me.signedIn()) return;
    box.classList.add('is-bekle');
    try {
      const p = await HZA.me.profile();
      if (!p?.onboardingCompletedAt) return;
      const [d, gifts] = await Promise.all([HZA.me.dashboard(), HZA.rewards.list().catch(() => [])]);
      const u = uyeDurumu(d, gifts), hedef = u.alinir.at(-1) || u.sonraki, b = u.bekleyen.length;
      const yolda = u.siparis && u.siparis.status !== 'DELIVERED' ? u.siparis : null;
      const soz = b ? `<strong>${num(b)} puanın hazır.</strong> Hesabından al, bakiyene eklensin.`
        : yolda ? `<strong>${SIPARIS_BASLIK[yolda.status]}.</strong> ${esc(yolda.reward?.name || '')}`
        : u.alinir.length ? `<strong>Puanın yetiyor.</strong> ${esc(hedef.name)} seni bekliyor.`
        : hedef ? `<strong>${esc(hedef.name)}</strong> için ${num(hedef.pointsCost - d.balance)} puan kaldı.` : `Bakiyen <strong>${num(d.balance)} Aktif Puan</strong>.`;
      const al = !b && !yolda && u.alinir.length;
      box.classList.add('hero-uye');
      box.innerHTML = `<h1 id="hero-baslik" class="display"><span>Merhaba,</span><span>${esc(p.firstName)}<span class="slash">/</span></span></h1>
        <div class="hero-uye__durum">${yolda && !b ? cizgi(4, HZA.ORDER_FLOW.indexOf(yolda.status) + 1, { etiket: `Sipariş durumu: ${L.order[yolda.status]}` }) : hedef ? cizgi(hedef.pointsCost, d.balance, { bekleyen: b }) : ''}<p class="lead">${soz}</p></div>
        <div class="actions"><a class="btn btn--primary" href="${al ? `hediyeler.html?hediye=${encodeURIComponent(hedef.id)}` : b ? 'hesabim.html#puan-ekle' : 'hesabim.html'}">${al ? 'Hediyeni al' : b ? 'Puanımı al' : yolda ? 'Siparişimi takip et' : 'Hesabıma git'}</a><a class="btn btn--ghost" href="hediyeler.html">Hediyelere bak</a></div>`;
    } catch { /* veri gelmezse tanıtım ekranı kalır */ } finally { box.classList.remove('is-bekle'); }
  };

  /* =====================================================================
     Hesabım
     ===================================================================== */
  const acc = $('[data-account]');
  let notice = null;

  const say = (text, tone = 'ok') => { notice = { text, tone }; };
  const noticeHtml = () => (notice ? `<p class="msg msg--${notice.tone === 'error' ? 'error' : 'ok'}" role="${notice.tone === 'error' ? 'alert' : 'status'}" tabindex="-1" data-notice>${esc(notice.text)}</p>` : '');

  // Strava'dan dönüş: ?strava=bagli | hata&neden=...
  const stravaReturn = () => {
    const q = new URLSearchParams(location.search);
    const s = q.get('strava');
    if (!s) return;
    const why = { iptal: 'Strava bağlantısı iptal edildi.', izin: 'Aktivitelerinin okunmasına izin verilmedi. Bağlarken “aktivitelerini görüntüle” iznini açık bırak.', 'baska-hesap': 'Bu Strava hesabı başka bir üyeliğe bağlı.', eksik: 'Strava bağlantısı tamamlanamadı.', genel: 'Strava bağlantısı tamamlanamadı. Lütfen tekrar dene.' };
    s === 'bagli' ? say('Strava hesabın bağlandı. Üyeliğin tamamlandı.') : say(why[q.get('neden')] || why.genel, 'error');
    q.delete('strava'); q.delete('neden');
    history.replaceState(null, '', location.pathname + (q.toString() ? `?${q}` : '') + location.hash);
  };

  const signedOut = () => `<div class="acc-out"><div class="acc-out__text"><h1 class="display display--1">Hesabım</h1><p class="lead">Puanların, aktivitelerin ve siparişlerin burada. Görmek için giriş yap.</p>
    <div class="actions"><a class="btn btn--primary" href="giris.html">Giriş yap</a><a class="btn btn--ghost" href="katil.html">Kulübe katıl</a></div></div>
    <div class="acc-out__pic"><img class="fill" src="assets/img/foto/kettlebell-eller.webp" alt="Kettlebell tutan tebeşirli eller, göğe karşı"></div></div>`;

  const stravaCard = (p, st) => {
    const c = p.sportConnection, on = c && !c.disconnectedAt;
    return `<div class="acc-strava">
      <p><strong>Strava</strong><span>${on ? `Bağlı · ${date(c.connectedAt)}` : c?.disconnectedAt ? `Bağlantı ${date(c.disconnectedAt)} tarihinde kaldırıldı` : 'Bağlı değil'}</span></p>
      ${on ? '<button class="btn btn--sm btn--ghost" type="button" data-act="strava-kes">Bağlantıyı kaldır</button>'
        : st?.configured === false ? '<p class="small muted">Strava bağlantısı henüz açılmadı.</p>'
        : '<button class="btn btn--sm btn--light" type="button" data-act="strava-bagla">Strava’ya bağlan</button>'}
    </div>`;
  };

  const TIK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>';
  const stravaInfo = `<p class="small muted">Strava’dan yalnızca spor türü, hareket süresi ve aktivite zamanı alınır; puan hakkını belirlemek için kullanılır. Ham ayrıntılar yedi gün sonra, bağlantını kaldırdığında ise hemen silinir. <a class="link" href="kvkk.html">KVKK metni</a></p>`;

  const onboarding = (p, st) => {
    const eski = p.sportConnection?.disconnectedAt;
    return `
    <div class="acc acc--onb">
      ${noticeHtml()}
      <section class="onbx" aria-labelledby="h-onb">
        <ol class="steps" aria-label="Üyelik adımları"><li class="is-done">Hesap</li><li class="is-done">Profil</li><li aria-current="step">Strava</li></ol>
        <h1 id="h-onb" class="display">Son adım,<br>Strava’yı bağla</h1>
        <p class="lead">Aktivitelerin buradan gelir. Okuduğumuz yalnızca üç bilgi:</p>
        <ul class="onbx__li"><li>${TIK}Spor türü</li><li>${TIK}Hareket süresi</li><li>${TIK}Aktivite zamanı</li></ul>
        ${st?.configured === false ? '<p class="msg">Strava bağlantısı henüz açılmadı. Açıldığında üyeliğini buradan tamamlayabilirsin.</p>'
          : `<button class="btn btn--primary btn--block" type="button" data-act="strava-bagla">Strava’ya ${eski ? 'yeniden bağlan' : 'bağlan'}</button>`}
        <p class="small muted">Ham ayrıntılar yedi gün sonra, bağlantını kaldırdığında ise hemen silinir. Bağlantını istediğin zaman kaldırabilirsin. <a class="link" href="kvkk.html">KVKK metni</a></p>
      </section>
      <details class="onbx__pro"><summary>Bilgilerimi düzenle</summary>${profileSection(p)}</details>
      <button class="link acc__out" type="button" data-act="cikis">Çıkış yap</button>
    </div>`;
  };

  const SPORT_ICON = { RUNNING: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="14" cy="4.5" r="1.8"/><path d="m6 21 3.5-6 3 2.5V22M9.5 15l1.5-5.5 4 2 2.5 3M11 9.5 8 11l-2 3"/></svg>', CYCLING: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="5.5" cy="16.5" r="3.5"/><circle cx="18.5" cy="16.5" r="3.5"/><path d="M5.5 16.5 9 9h6l3.5 7.5M9 9 12 16.5h-6.5M14 6h2.5"/></svg>', PADEL: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.5 3.5a6 6 0 0 1 0 8.5 6 6 0 0 1-8.5-8.5 6 6 0 0 1 8.5 0ZM7.4 12.6 3 17l1.5 1.5 4.4-4.4"/><circle cx="18.5" cy="18" r="2"/></svg>', FITNESS: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 9v6M6 7v10M18 7v10M21 9v6M6 12h12"/></svg>' };
  const reasonText = (a) => {
    if (a.ineligibilityReason === 'MOVING_TIME_NOT_OVER_1800' && a.movingTimeSeconds != null) return `Hareket süresi ${duration(a.movingTimeSeconds)}; en az 30 dakikayı aşmalı.`;
    return L.reason[a.ineligibilityReason] || 'Puan koşullarını sağlamadı.';
  };
  const activityRow = (a) => {
    const when = a.startedAt ? dateTime(a.startedAt) : a.activityDay ? day(a.activityDay) : 'Ayrıntı saklanmıyor';
    const meta = [when, a.movingTimeSeconds != null ? `Hareket süresi ${duration(a.movingTimeSeconds)}` : ''].filter(Boolean).join(' · ');
    const why = (a.status === 'INELIGIBLE' || a.status === 'REVOKED') && a.ineligibilityReason ? `<p class="rows__why">${esc(reasonText(a))}</p>` : '';
    return `<li class="act"><span class="act__ico" aria-hidden="true">${SPORT_ICON[a.sport] || ''}</span><div><h3>${esc(sport(a.sport))}</h3><p>${esc(meta)}</p>${why}</div>${badge(ACT_TONE[a.status] || 'muted', L.activity[a.status] || a.status)}</li>`;
  };

  // Siparişin yolu: dikey çizgi, bulunulan adım vurgulu.
  const yol = (o) => {
    const at = HZA.ORDER_FLOW.indexOf(o.status);
    return `<ol class="yol" aria-label="Sipariş durumu">${HZA.ORDER_FLOW.map((s, i) => {
      const ek = s === 'RECEIVED' ? date(o.createdAt) : s === 'SHIPPED' && i <= at ? o.cargoCompany : '';
      return `<li class="${i <= at ? 'is-done' : ''}"${i === at ? ' aria-current="step"' : ''}><span>${s === 'PREPARING' && i < at ? 'Hazırlandı' : L.order[s]}</span>${ek ? `<em>${esc(ek)}</em>` : ''}</li>`;
    }).join('')}</ol>`;
  };
  const takip = (o) => (o.trackingNumber ? `<div class="takip"><p><span>${esc(o.cargoCompany || 'Kargo')} takip no</span><strong>${esc(o.trackingNumber)}</strong></p><button class="btn btn--sm btn--ghost" type="button" data-kopya="${esc(o.trackingNumber)}">Kopyala</button></div>` : '');
  const siparisKarti = (o, ozet) => {
    const ship = o.shippingAddress || {}, H = ozet ? 'h2' : 'h3', bitti = o.status === 'DELIVERED';
    const ayrinti = ozet ? '<button class="link" type="button" data-sekme-git="siparis">Sipariş ayrıntısı</button>' : `
        <p class="small muted">No ${shortId(o.id)} · ${num(o.pointsSpent)} puan</p>
        <details class="order__addr"><summary>Teslimat adresi</summary><p>${esc(ship.title || '')} · ${addrLine(ship)}</p></details>
        ${o.status === 'RECEIVED' || o.status === 'PREPARING' ? `<button class="link" type="button" data-cancel="${esc(o.id)}">Siparişi iptal et</button>` : ''}`;
    return `<article class="sip${bitti ? ' sip--bitti' : ''}">
      <div class="sip__pic">${rewardPic({ ...o.reward, name: '' }, 600, 550)}</div>
      <div class="sip__main"><${H} class="display">${SIPARIS_BASLIK[o.status]}</${H}><p class="sip__ad">${esc(o.reward?.name || 'Hediye')}${o.size ? ` · Beden ${esc(o.size)}` : ''}</p>
        ${bitti && ozet ? '' : yol(o)}${bitti && ozet ? '' : takip(o)}<div class="sip__alt">${ayrinti}</div></div>
    </article>`;
  };
  const orderRow = (o) => (['DELIVERED', 'CANCELLED'].includes(o.status) ? `<li class="order">
      <div class="order__pic">${o.reward?.imageUrl ? `<img src="${esc(o.reward.imageUrl)}" alt="" width="72" height="60" loading="lazy">` : placeholder}</div>
      <div class="order__main"><h3>${esc(o.reward?.name || 'Hediye')}</h3>
        <p>${o.size ? `Beden ${esc(o.size)} · ` : ''}No ${shortId(o.id)} · ${date(o.createdAt)} · ${num(o.pointsSpent)} puan</p>
        ${o.status === 'CANCELLED' ? `<p>İptal edildi${o.cancelledAt ? ` · ${date(o.cancelledAt)}` : ''}. Puanın iade edildi.</p>` : o.trackingNumber ? `<p>${esc(o.cargoCompany || 'Kargo')} · ${esc(o.trackingNumber)}</p>` : ''}
        <details class="order__addr"><summary>Teslimat adresi</summary><p>${esc(o.shippingAddress?.title || '')} · ${addrLine(o.shippingAddress || {})}</p></details></div>
      <div class="order__side">${badge(ORD_TONE[o.status], L.order[o.status])}</div></li>`
    : `<li>${siparisKarti(o)}</li>`);

  /* Özet: üstte bekleyen puan, sonra yoldaki hediye, sonra hedef. Ekran başına tek yeşil vurgu. */
  const ozetHtml = (d, gifts, p, st) => {
    const u = uyeDurumu(d, gifts), b = u.bekleyen.length, eksi = d.balance < 0;
    const bagli = p.sportConnection && !p.sportConnection.disconnectedAt;
    const hedef = u.alinir.at(-1) || u.sonraki, yeter = !!u.alinir.length;
    const vurgu = b || (u.siparis?.status === 'DELIVERED') ? 'btn--light' : 'btn--primary';
    const yeni = !d.activities.length;
    return `
      ${b ? `<section class="hazir" aria-labelledby="h-hazir"><div><h2 id="h-hazir">${num(b)} puanın hazır</h2><p>${b > 1 ? 'İlki için ' : ''}${kalanSure(u.bekleyen[0].expiresAt)}</p></div>${b > 1 ? '<button class="btn btn--siyah" type="button" data-sekme-git="puan">Puanlarımı al</button>' : `<button class="btn btn--siyah" type="button" data-al="${esc(u.bekleyen[0].id)}">Puanımı al</button>`}</section>` : ''}
      ${eksi ? '<p class="msg">Bakiyen eksiye düştü. Bir aktivitenin sağlayıcı tarafından silinmesi ya da geçersiz hale gelmesi nedeniyle bakiye düzeltmesi yapılmış olabilir.</p>' : ''}
      ${u.siparis ? siparisKarti(u.siparis, true) : ''}
      ${u.acikSiparis > 1 ? `<p class="ozet__cok"><button class="link" type="button" data-sekme-git="siparis">${num(u.acikSiparis)} açık siparişinin hepsini gör</button></p>` : ''}
      ${hedef ? `<section class="hedef${u.siparis ? ` hedef--dar${u.siparis.status === 'DELIVERED' ? '' : ' hedef--yolda'}` : ''}" aria-labelledby="h-hedef">
        <div class="hedef__pic">${rewardPic({ ...hedef, name: '' }, 600, 550)}</div>
        <div class="hedef__main"><p class="hedef__ust">${yeter ? 'Puanın yetiyor' : u.siparis ? 'Yeni hedefin' : 'En yakın hediyen'}</p>
          <h2 id="h-hedef" class="display">${esc(hedef.name)}</h2>
          ${cizgi(hedef.pointsCost, d.balance, { bekleyen: b })}
          <p class="hedef__puan"><strong>${num(yeter ? hedef.pointsCost : d.balance)}</strong> / ${num(hedef.pointsCost)} puan${yeter ? '' : `, <b>${num(hedef.pointsCost - d.balance)} puan</b> kaldı`}</p>
          ${yeter ? `<a class="btn ${vurgu}" href="hediyeler.html?hediye=${encodeURIComponent(hedef.id)}">Hediyeni al</a>${u.sonraki ? `<p class="small muted">Sıradaki hediye ${esc(u.sonraki.name)}: ${num(u.sonraki.pointsCost - d.balance)} puan kaldı.</p>` : ''}`
            : yeni ? '' : `<a class="btn ${vurgu}" href="hediyeler.html#magaza">Hediyelere bak</a>`}</div>
      </section>` : ''}
      ${bagli ? '' : `<section class="siradaki"><h2>Strava bağlı değil</h2><p>Yeni aktivitelerin alınmıyor. Puan kazanmaya devam etmek için yeniden bağlan.</p>${st?.configured === false ? '' : '<button class="btn btn--light" type="button" data-act="strava-bagla">Strava’ya bağlan</button>'}</section>`}
      ${yeni ? (bagli ? `<section class="siradaki"><h2>Sırada ilk sporun var</h2><p>30 dakikayı aşan koşu, bisiklet, padel ya da fitness. Strava’ya kaydet, aktiviten burada görünsün.</p><button class="btn ${vurgu}" type="button" data-sekme-git="puan">Puan kazanma yolları</button></section>` : '')
        : `<section class="acc-sec" aria-labelledby="h-son"><div class="acc-sec__bas"><h2 id="h-son" class="display">Son aktivitelerin</h2><button class="link" type="button" data-sekme-git="aktivite">Tümünü gör</button></div><ul class="rows">${d.activities.slice(0, 3).map(activityRow).join('')}</ul></section>`}`;
  };

  /* Puan ekle: üstte alınmayı bekleyen puanlar, altta dört yol. Yolların kuralını ve puanını backend verir;
     henüz açılmamış yol formsuz, "Yakında" etiketiyle görünür. */
  const IKON = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const YOL_IKON = { spor: SPORT_ICON.RUNNING, kod: IKON('<rect x="3" y="6" width="18" height="12" rx="3"/><path d="M7.5 12h.01M12 12h.01M16.5 12h.01"/>'),
    meydan: IKON('<path d="M5 21V4M5 5h11l-2 3.5 2 3.5H5"/>'), davet: IKON('<circle cx="9" cy="8" r="3.4"/><path d="M3 20c.6-3.6 2.9-5.5 6-5.5s5.4 1.9 6 5.5M18.5 8v6M15.5 11h6"/>') };
  const istGun = (t = Date.now()) => new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(new Date(t));
  const yolKart = (k, baslik, puan, metin, ic, acik = true) => `<section class="ekle__kart${acik ? '' : ' is-yakinda'}" aria-labelledby="yol-${k}">
      <div class="ekle__ust"><span class="ekle__ico">${YOL_IKON[k]}</span>${acik ? `<span class="ekle__puan">${puan}</span>` : badge('muted', 'Yakında')}</div>
      <h3 id="yol-${k}">${baslik}</h3><p>${metin}</p>${acik && ic ? `<div class="ekle__ic">${ic}</div>` : ''}</section>`;
  const puanHtml = (d, y, p, st) => {
    const hak = d.pendingActivations.filter((x) => new Date(x.expiresAt) > Date.now()).sort((a, b) => new Date(a.expiresAt) - new Date(b.expiresAt));
    const bagli = p.sportConnection && !p.sportConnection.disconnectedAt, gun = istGun();
    const bugun = Math.min(2, d.activities.filter((a) => String(a.activityDay || '').slice(0, 10) === gun && ['PENDING', 'ACTIVATED'].includes(a.status)).length);
    const foto = y?.photo?.items || [], m = (y?.challenges || [])[0], dv = y?.invite, arti = (n) => `+${num(n)} puan`;
    return `
      <section class="acc-sec" aria-labelledby="h-hak">
        <h2 id="h-hak" class="display">${hak.length ? 'Alınmayı bekleyen puanlar' : 'Bekleyen puanın yok'}</h2>
        ${hak.length ? `<ul class="rows bekle">${hak.map((x) => { const a = x.activity || {}; return `<li><span class="act__ico" aria-hidden="true">${SPORT_ICON[a.sport] || ''}</span>
          <div><h3>${esc(sport(a.sport))}</h3><p>${esc(a.startedAt ? dateTime(a.startedAt) : a.activityDay ? day(a.activityDay) : 'Ayrıntı saklanmıyor')}${a.movingTimeSeconds != null ? ` · ${duration(a.movingTimeSeconds)}` : ''}</p><p class="bekle__sure">${kalanSure(x.expiresAt)}</p></div>
          <button class="btn btn--sm btn--primary" type="button" data-al="${esc(x.id)}" aria-label="${esc(sport(a.sport))} için 1 puanı al">Puanımı al</button></li>`; }).join('')}</ul>`
          : '<p class="muted">Uygun bir aktiviten olduğunda puanın burada belirir. Yedi gün içinde alman gerekir.</p>'}
      </section>
      <section class="acc-sec" aria-labelledby="h-yollar">
        <h2 id="h-yollar" class="display">Puan kazanmanın dört yolu</h2>
        <div class="ekle__izgara">
          ${yolKart('spor', 'Spor yap', '+1 puan', '30 dakikayı aşan koşu, bisiklet, padel ya da fitness. Strava’dan kendiliğinden gelir.', `
            ${bagli ? `<div class="ekle__durum">${cizgi(2, bugun, { etiket: `Bugün iki aktiviteden ${bugun} tanesi sayıldı` })}<p><strong>${bugun} / 2</strong> bugün sayılan aktivite</p></div>`
              : st?.configured === false ? '' : '<button class="btn btn--light" type="button" data-act="strava-bagla">Strava’ya bağlan</button>'}
            ${y?.photo ? `<div class="ekle__foto"><p>Strava’ya kaydedemedin mi?</p><button class="link" type="button" data-foto>Fotoğraf gönder</button></div>` : ''}
            ${foto.length ? `<ul class="ekle__liste" aria-label="Gönderdiğin fotoğraflar">${foto.slice(0, 3).map((f) => `<li><span>${esc(sport(f.sport))} · ${esc(day(f.day))}</span>${badge({ REVIEW: 'warn', APPROVED: 'ok', REJECTED: 'bad' }[f.status] || 'muted', L.photo[f.status] || f.status)}</li>`).join('')}</ul>` : ''}`)}
          ${yolKart('kod', 'Kod gir', 'Koda göre', 'Etkinliklerde ve kampanyalarda aldığın kodu yaz, puanı hemen eklensin.', `
            <form class="ekle__kod" data-kod novalidate><label class="sr-only" for="puan-kod">Kodun</label><input id="puan-kod" name="code" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="32" placeholder="HZA-" aria-describedby="puan-kod-not"><button class="btn btn--light" type="submit">Puanı ekle</button></form>
            <p class="ekle__not" id="puan-kod-not" role="status" data-kod-not>${window.HZA_ORNEK?.acik() ? 'Denemek için: HZA-ETKINLIK' : `Her kod bir kez kullanılır${y?.code?.perDay ? `, günde en fazla ${num(y.code.perDay)} kod` : ''}.`}</p>`, !!y?.code)}
          ${yolKart('meydan', m ? esc(m.title) : 'Meydan okuma tamamla', m ? arti(m.points) : '', m ? `Hedefe ulaşınca bonus puan eklenir. Katılman gerekmez, puanını aldığın aktiviteler sayılır.` : 'Hedefe ulaşınca bonus puan eklenir.', m ? `
            <div class="ekle__durum">${cizgi(m.target, m.progress, { etiket: `${num(m.target)} ${esc(m.unit)} hedefin ${num(m.progress)} ${esc(m.unit)} kadarı tamam` })}<p><strong>${num(m.progress)} / ${num(m.target)}</strong> ${esc(m.unit)}${m.completedAt ? ' · Tamamlandı' : ` · Son gün ${esc(fmt({ day: 'numeric', month: 'long' }).format(new Date(m.endsAt)))}`}</p></div>` : '', !!m)}
          ${yolKart('davet', 'Arkadaşını davet et', dv ? arti(dv.points) : '', 'Davetinle üye olan arkadaşın ilk Strava puanını alınca sana puan eklenir.', dv ? `
            <button class="btn btn--light" type="button" data-davet="${esc(dv.code)}">Davet bağlantını kopyala</button>
            <p class="ekle__not">${dv.joined ? `${num(dv.joined)} arkadaşın katıldı, ${num(dv.earned)} tanesi puan getirdi.` : 'Henüz davetinle katılan olmadı.'}</p>` : '', !!dv)}
        </div>
        <p class="acc-hint"><a class="link" href="nasil-calisir.html#kurallar">Puan kuralları</a></p>
      </section>`;
  };

  // Fotoğraf gönderme penceresi
  const fotoPenceresi = () => {
    const opener = document.activeElement, dlg = document.createElement('dialog'), gun = istGun(), ilk = istGun(Date.now() - 6 * 864e5);
    dlg.className = 'modal foto-m'; dlg.setAttribute('aria-labelledby', 'foto-t'); dlg.setAttribute('data-lenis-prevent', '');
    dlg.innerHTML = `<h2 id="foto-t">Fotoğraf gönder</h2><p>Aktivitenin süresi ve tarihi görünen bir ekran görüntüsü ya da fotoğraf seç. Kulüp inceler, onaylanınca 1 puan eklenir.</p>
      <form class="foto-f" novalidate>
        <label class="foto-f__sec"><input class="sr-only" type="file" name="file" accept="image/jpeg,image/png,image/webp" required><span data-on>Fotoğraf seç</span></label>
        <div class="field"><label for="f-spor">Spor</label><select id="f-spor" name="sport" required><option value="">Seç</option>${Object.entries(L.sport).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select></div>
        <div class="field"><label for="f-gun">Gün</label><input id="f-gun" name="day" type="date" min="${ilk}" max="${gun}" value="${gun}" required></div>
        <div class="field"><label for="f-dk">Süre (dakika)</label><input id="f-dk" name="minutes" type="number" inputmode="numeric" min="31" max="1440" step="1" required aria-describedby="f-dk-not"><p class="field__hint" id="f-dk-not">30 dakikayı aşmalı.</p></div>
        <div data-err></div>
        <div class="modal__actions"><button class="btn btn--dark" type="submit">Gönder</button><button class="btn btn--line-dark" type="button" data-kapat>Vazgeç</button></div>
      </form>`;
    document.body.append(dlg);
    const f = $('form', dlg), err = $('[data-err]', dlg), kutu = $('.foto-f__sec', dlg), el = f.elements;
    let url = '';
    el.file.addEventListener('change', () => {
      URL.revokeObjectURL(url); const x = el.file.files[0]; kutu.classList.toggle('is-dolu', !!x); kutu.removeAttribute('data-hata');
      if (!x) { $('[data-on]', kutu).textContent = 'Fotoğraf seç'; return; }
      url = URL.createObjectURL(x); $('[data-on]', kutu).innerHTML = `<img src="${url}" alt="Seçtiğin fotoğraf"><b>Değiştir</b>`;
    });
    f.addEventListener('input', (e) => { e.target.removeAttribute('aria-invalid'); err.innerHTML = ''; });
    dlg.addEventListener('click', (e) => { if (e.target === dlg || e.target.closest('[data-kapat]')) dlg.close(); });
    dlg.addEventListener('close', () => { URL.revokeObjectURL(url); dlg.remove(); window.__lenis?.start(); if (opener?.isConnected) opener.focus({ preventScroll: true }); });
    f.addEventListener('submit', (e) => {
      e.preventDefault(); err.innerHTML = '';
      const kotu = [...f.querySelectorAll('[required]')].filter((x) => !x.value || !x.validity.valid);
      f.querySelectorAll('[aria-invalid]').forEach((x) => x.removeAttribute('aria-invalid')); kotu.forEach((x) => x.setAttribute('aria-invalid', 'true')); kutu.toggleAttribute('data-hata', kotu.includes(el.file));
      if (kotu.length) { err.innerHTML = errorBox({ message: kotu.includes(el.file) ? 'Bir fotoğraf seç.' : kotu.includes(el.minutes) && el.minutes.value ? 'Aktivite 30 dakikayı aşmalı.' : kotu.includes(el.day) && el.day.value ? 'Yalnızca son yedi günün aktivitesi gönderilebilir.' : 'Lütfen işaretli alanları doldur.' }); kotu[0].focus(); return; }
      busy(e.submitter || $('[type=submit]', f), async () => {
        try { await HZA.me.sendPhoto({ sport: el.sport.value, day: el.day.value, minutes: el.minutes.value, file: el.file.files[0] }); dlg.close(); say('Fotoğrafın gönderildi. Onaylanınca 1 puan eklenecek.'); refreshAccount(true); }
        catch (ex) { err.innerHTML = errorBox(ex); }
      });
    });
    window.__lenis?.stop(); dlg.showModal();
  };

  // Eski bağlantılar (#siparislerim, #adresler…) doğru sekmeyi açar.
  const SEKME = { ozet: 'Özet', puan: 'Puan ekle', aktivite: 'Aktiviteler', siparis: 'Siparişler', ayar: 'Ayarlar' };
  const SEKME_HASH = { '#puan-ekle': 'puan', '#h-hak': 'puan', '#aktiviteler': 'aktivite', '#puanlar': 'aktivite', '#siparislerim': 'siparis', '#adresler': 'ayar', '#profil': 'ayar', '#ayarlar': 'ayar', '#ozet': 'ozet' };
  const HASH_SEKME = { ozet: '', puan: '#puan-ekle', aktivite: '#aktiviteler', siparis: '#siparislerim', ayar: '#ayarlar' };
  let sekme = SEKME_HASH[location.hash] || 'ozet';
  const sekmeAc = (k, odak) => {
    sekme = k;
    $$('[data-sekme]', acc).forEach((b) => { const on = b.dataset.sekme === k; b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; if (on) b.parentElement.scrollLeft = b.offsetLeft - 60; if (on && odak) b.focus({ preventScroll: true }); });
    $$('[data-panel]', acc).forEach((el) => { el.hidden = el.dataset.panel !== k; });
    history.replaceState(null, '', location.pathname + location.search + HASH_SEKME[k]);
  };
  const sekmeGit = (k) => { sekmeAc(k, true); const y = $('.acc-top', acc).getBoundingClientRect().top + scrollY - 98; if (scrollY > y) scrollTo({ top: Math.max(0, y), behavior: 'instant' }); };
  acc?.addEventListener('keydown', (e) => {
    const b = e.target.closest('[data-sekme]'), ks = Object.keys(SEKME); if (!b) return;
    const i = ks.indexOf(b.dataset.sekme), to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: ks.length - 1 }[e.key];
    if (to === undefined) return; e.preventDefault(); sekmeAc(ks[(to + ks.length) % ks.length], true);
  });
  addEventListener('hashchange', () => { if (acc && SEKME_HASH[location.hash] && $('.acc-top', acc)) sekmeGit(SEKME_HASH[location.hash]); });

  const profileSection = (p) => `
    <section aria-labelledby="profil" class="acc-sec acc-sec--set">
      <h2 id="profil" class="display">Profil</h2>
      <form class="panel panel-form" data-profile novalidate>
        <div class="field field--wide"><span class="field__label">E-posta</span><p class="field__static">${esc(p.email)} <span class="opt">(giriş hesabından gelir, değiştirilemez)</span></p></div>
        <div class="field"><label for="p-ad">Ad</label><input id="p-ad" name="firstName" autocomplete="given-name" required value="${esc(p.firstName)}"></div>
        <div class="field"><label for="p-soyad">Soyad</label><input id="p-soyad" name="lastName" autocomplete="family-name" required value="${esc(p.lastName)}"></div>
        <div class="field"><label for="p-dogum">Doğum tarihi</label><input id="p-dogum" name="birthDate" type="date" required value="${esc(String(p.birthDate || '').slice(0, 10))}"></div>
        <div class="field"><label for="p-tel">Telefon</label><input id="p-tel" name="phone" type="tel" autocomplete="tel" required value="${esc(p.phone)}"></div>
        <div class="field"><label for="p-il">Şehir</label><select id="p-il" name="city" required>${cityOptions(p.city)}</select></div>
        <fieldset class="field checks field--wide"><legend>İlgilendiğin sporlar</legend>${Object.entries(L.sport).map(([k, v]) => `<label><input type="checkbox" name="sports" value="${k}"${p.sports?.includes(k) ? ' checked' : ''}><span>${v}</span></label>`).join('')}</fieldset>
        <div class="field--wide" data-err></div>
        <button class="btn btn--dark" type="submit">Profili kaydet</button>
      </form>
    </section>`;

  const addressSection = (list, editing, p) => `
    <section aria-labelledby="adresler" class="acc-sec acc-sec--set">
      <h2 id="adresler" class="display">Adreslerim</h2>
      ${list.length ? `<ul class="rows">${list.map((a) => editing === a.id ? `<li class="rows__edit"><form class="panel panel-form" data-addr="${esc(a.id)}" novalidate>${addressForm(a, `e${a.id.slice(-4)}`)}<div class="field--wide" data-err></div><div class="actions field--wide"><button class="btn btn--dark" type="submit">Kaydet</button><button class="btn btn--line-dark" type="button" data-addr-cancel>Vazgeç</button></div></form></li>`
        : `<li><div><h3>${esc(a.title)}</h3><p>${addrLine(a)}</p></div><div class="actions"><button class="btn btn--sm btn--ghost" type="button" data-addr-edit="${esc(a.id)}" aria-label="${esc(a.title)} adresini düzenle">Düzenle</button><button class="btn btn--sm btn--ghost" type="button" data-addr-del="${esc(a.id)}" aria-label="${esc(a.title)} adresini sil">Sil</button></div></li>`).join('')}</ul>`
        : '<p class="muted">Kayıtlı adresin yok. İlk siparişinde de ekleyebilirsin.</p>'}
      ${editing === 'new' ? `<form class="panel panel-form" data-addr="new" novalidate>${addressForm({ recipientName: `${p.firstName} ${p.lastName}`, phone: p.phone, city: p.city }, 'n')}<div class="field--wide" data-err></div><div class="actions field--wide"><button class="btn btn--dark" type="submit">Adresi ekle</button><button class="btn btn--line-dark" type="button" data-addr-cancel>Vazgeç</button></div></form>`
        : '<button class="btn btn--sm btn--light" type="button" data-addr-edit="new">Yeni adres ekle</button>'}
    </section>`;

  let addrEditing = null;
  const drawAccount = async (focusNotice) => {
    if (!acc) return;
    if (!HZA.me.signedIn()) { acc.innerHTML = signedOut(); return; }
    if (!acc.children.length || acc.querySelector('.acc-out')) acc.innerHTML = loading();
    try {
      const [p, st] = await Promise.all([HZA.me.profile(), HZA.strava.status().catch(() => null)]);
      if (!p) { acc.innerHTML = signedOut(); return; }
      if (!p.onboardingCompletedAt) { acc.innerHTML = onboarding(p, st); }
      else {
        const [d, addrs, gifts, yollar] = await Promise.all([HZA.me.dashboard(), HZA.me.addresses(), HZA.rewards.list().catch(() => []), HZA.me.earn()]);
        // Puan hareketleri: her satırda o anki bakiye (en yeniden geriye doğru)
        let run = d.balance;
        const history = d.pointHistory.slice().sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).map((h) => { const after = run; run -= h.amount; return { ...h, after }; });
        acc.innerHTML = `
        <div class="acc">
          <header class="acc-top">
            <div class="acc-top__kim"><h1 class="display">Merhaba, ${esc(p.firstName)}</h1><p class="acc-top__puan${d.balance < 0 ? ' is-eksi' : ''}"><strong data-balance-num>${num(d.balance)}</strong> Aktif Puan</p></div>
            <div class="acc-tabs" role="tablist" aria-label="Hesap bölümleri">${Object.entries(SEKME).map(([k, ad]) => `<button type="button" role="tab" id="sekme-${k}" aria-controls="panel-${k}" data-sekme="${k}" aria-selected="${k === sekme}" tabindex="${k === sekme ? 0 : -1}">${ad}</button>`).join('')}</div>
          </header>
          ${noticeHtml()}
          <div class="acc-panel ozet" role="tabpanel" id="panel-ozet" aria-labelledby="sekme-ozet" data-panel="ozet"${sekme === 'ozet' ? '' : ' hidden'}>${ozetHtml(d, gifts, p, st)}</div>
          <div class="acc-panel ekle" role="tabpanel" id="panel-puan" aria-labelledby="sekme-puan" data-panel="puan"${sekme === 'puan' ? '' : ' hidden'}>${puanHtml(d, yollar, p, st)}</div>
          <div class="acc-panel acc-panel--iki" role="tabpanel" id="panel-aktivite" aria-labelledby="sekme-aktivite" data-panel="aktivite"${sekme === 'aktivite' ? '' : ' hidden'}>
            <section aria-labelledby="aktiviteler" class="acc-sec">
              <h2 id="aktiviteler" class="display">Aktivitelerim</h2>
              <p class="acc-hint">Hareket süresi 30 dakikayı aşmalı, günde ilk iki aktivite sayılır. <a class="link" href="nasil-calisir.html#kurallar">Kurallar</a></p>
              ${d.activities.length ? `<ul class="rows">${d.activities.map(activityRow).join('')}</ul>` : '<p class="muted">Henüz bir aktiviten görünmüyor. İlk hareketini Strava’ya kaydettiğinde burada olacak.</p>'}
            </section>
            <section aria-labelledby="puanlar" class="acc-sec">
              <h2 id="puanlar" class="display">Puan hareketleri</h2>
              ${history.length ? `<ul class="rows rows--ledger">${history.map((h) => `<li><div><h3>${esc(L.ledger[h.type] || 'Puan hareketi')}</h3><p>${dateTime(h.createdAt)}</p></div><span class="ledger__nums"><strong class="pts ${h.amount < 0 ? 'pts--minus' : 'pts--plus'}">${signed(h.amount)}</strong><span class="ledger__after">Bakiye ${num(h.after)}</span></span></li>`).join('')}</ul>` : '<p class="muted">Henüz puan hareketin yok.</p>'}
            </section>
          </div>
          <div class="acc-panel" role="tabpanel" id="panel-siparis" aria-labelledby="sekme-siparis" data-panel="siparis"${sekme === 'siparis' ? '' : ' hidden'}>
            <section aria-labelledby="siparislerim" class="acc-sec">
              <h2 id="siparislerim" class="display">Siparişlerim</h2>
              ${d.orders.length ? `<ul class="orders">${d.orders.slice().sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).map(orderRow).join('')}</ul>` : '<p class="muted">Henüz bir hediye siparişin yok.</p><a class="btn btn--light" href="hediyeler.html#magaza">Hediyelere bak</a>'}
            </section>
          </div>
          <div class="acc-panel acc-panel--ayar" role="tabpanel" id="panel-ayar" aria-labelledby="sekme-ayar" data-panel="ayar"${sekme === 'ayar' ? '' : ' hidden'}>
            <section aria-labelledby="h-strava" class="acc-sec acc-sec--set"><h2 id="h-strava" class="display">Bağlantı</h2>${stravaCard(p, st)}${stravaInfo}</section>
            ${addressSection(addrs, addrEditing, p)}
            ${profileSection(p)}
            <p class="acc-son">${p.adminRoles?.length ? '<a class="link" href="yonetim.html">Yönetim</a>' : ''}<button class="link" type="button" data-act="cikis">Çıkış yap</button></p>
          </div>
        </div>`;
      }
      if (focusNotice) $('[data-notice]', acc)?.focus({ preventScroll: false });
    } catch (e) {
      if (e.status === 401) { acc.innerHTML = signedOut(); return; }
      acc.innerHTML = `<div class="acc-out"><div class="acc-out__text"><h1 class="display display--1">Hesabım</h1>${errorBox(e, true)}</div></div>`;
    }
  };

  const refreshAccount = (focus) => { drawAccount(focus); header(); };

  acc?.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-act],[data-al],[data-foto],[data-davet],[data-sekme],[data-sekme-git],[data-kopya],[data-cancel],[data-addr-edit],[data-addr-del],[data-addr-cancel],[data-retry]');
    if (!b) return;
    if (b.dataset.sekme) return sekmeAc(b.dataset.sekme);
    if (b.dataset.sekmeGit) return sekmeGit(b.dataset.sekmeGit);
    if (b.dataset.kopya) {
      try { await navigator.clipboard.writeText(b.dataset.kopya); b.textContent = 'Kopyalandı'; live('Takip numarası kopyalandı.'); setTimeout(() => { if (b.isConnected) b.textContent = 'Kopyala'; }, 2200); }
      catch { live('Kopyalanamadı. Numarayı seçip kopyalayabilirsin.', 'error'); }
      return;
    }
    if (b.matches('[data-foto]')) return fotoPenceresi();
    if (b.dataset.davet) {
      const url = new URL(`katil.html?davet=${encodeURIComponent(b.dataset.davet)}`, location.href).href;
      try { await navigator.clipboard.writeText(url); live('Davet bağlantın kopyalandı.'); b.textContent = 'Kopyalandı'; setTimeout(() => { if (b.isConnected) b.textContent = 'Davet bağlantını kopyala'; }, 2200); }
      catch { b.insertAdjacentHTML('afterend', `<input class="ekle__url" readonly aria-label="Davet bağlantın" value="${esc(url)}">`); b.nextElementSibling.select(); b.hidden = true; }
      return;
    }
    notice = null;
    try {
      if (b.matches('[data-retry]')) return drawAccount();
      if (b.dataset.al) {
        try { await busy(b, () => HZA.me.claim(b.dataset.al)); say('1 puan bakiyene eklendi.'); }
        catch (ex) { if (ex.status !== 404) throw ex; say('Puanını şu anda e-postana gelen bağlantıyla alabilirsin.', 'error'); }
        return refreshAccount(true);
      }
      if (b.dataset.act === 'cikis') { await busy(b, HZA.auth.logout); location.href = 'index.html'; return; }
      if (b.dataset.act === 'strava-bagla') { await busy(b, HZA.strava.connect); return; }
      if (b.dataset.act === 'strava-kes') {
        const ok = await confirmBox({ title: 'Strava bağlantısı kaldırılsın mı?', ok: 'Bağlantıyı kaldır',
          body: '<p>Bağlantıyı kaldırınca yeni aktivitelerin alınmaz ve Strava’dan gelen ayrıntılar silinir.</p><p>Bekleyen bağlantıların kendi son günlerine kadar geçerli kalır; kazandığın puanlar ve siparişlerin etkilenmez.</p>' });
        if (!ok) return;
        await busy(b, HZA.strava.disconnect); say('Strava bağlantın kaldırıldı.'); return refreshAccount(true);
      }
      if (b.dataset.cancel) {
        const ok = await confirmBox({ title: 'Sipariş iptal edilsin mi?', ok: 'Siparişi iptal et', cancel: 'Siparişi koru', body: '<p>Sipariş kargoya verilmeden iptal edilebilir. Harcadığın puan bakiyene otomatik olarak bir kez iade edilir.</p>' });
        if (!ok) return;
        await busy(b, () => HZA.orders.cancel(b.dataset.cancel)); say('Siparişin iptal edildi, puanın iade edildi.'); return refreshAccount(true);
      }
      if (b.dataset.addrEdit) { addrEditing = b.dataset.addrEdit; await drawAccount(); $('[data-addr] input', acc)?.focus(); return; }
      if (b.matches('[data-addr-cancel]')) { addrEditing = null; return drawAccount(); }
      if (b.dataset.addrDel) {
        const ok = await confirmBox({ title: 'Adres silinsin mi?', ok: 'Adresi sil', body: '<p>Geçmiş siparişlerinde teslimat adresinin o anki kopyası saklanmaya devam eder.</p>' });
        if (!ok) return;
        await busy(b, () => HZA.me.deleteAddress(b.dataset.addrDel)); say('Adres silindi.'); return refreshAccount(true);
      }
    } catch (ex) {
      if (ex.status === 401) return drawAccount();
      say(ex.message, 'error'); drawAccount(true);
    }
  });

  acc?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = e.target, err = $('[data-err]', f);
    if (f.matches('[data-kod]')) {
      const alan = f.elements.code, not = $('[data-kod-not]', acc), kod = alan.value.trim(), uyar = (t) => { not.textContent = t; not.dataset.tone = 'error'; alan.setAttribute('aria-invalid', 'true'); alan.focus(); };
      if (!kod) return uyar('Kodunu yaz.');
      await busy(e.submitter || $('[type=submit]', f), async () => {
        try { const r = await HZA.me.redeem(kod); say(r?.points ? `${num(r.points)} puan bakiyene eklendi.` : 'Kodunun puanı bakiyene eklendi.'); refreshAccount(true); } catch (ex) { uyar(ex.message); }
      });
      return;
    }
    if (!checkRequired(f)) { err.innerHTML = errorBox({ message: 'Lütfen işaretli alanları doldur.' }); return; }
    notice = null;
    await busy(e.submitter, async () => {
      try {
        if (f.matches('[data-profile]')) {
          const fd = new FormData(f), sports = fd.getAll('sports');
          if (!sports.length) { err.innerHTML = errorBox({ message: 'En az bir spor seç.' }); return; }
          await HZA.me.updateProfile({ firstName: fd.get('firstName').trim(), lastName: fd.get('lastName').trim(), birthDate: fd.get('birthDate'), phone: fd.get('phone').trim(), city: fd.get('city'), sports });
          say('Profilin kaydedildi.');
        } else {
          const id = f.dataset.addr, d = addressData(f);
          id === 'new' ? await HZA.me.addAddress(d) : await HZA.me.updateAddress(id, d);
          addrEditing = null; say(id === 'new' ? 'Adres eklendi.' : 'Adres güncellendi.');
        }
        refreshAccount(true);
      } catch (ex) { err.innerHTML = errorBox(ex); (ex.fields || []).forEach((n) => f.elements[n]?.setAttribute?.('aria-invalid', 'true')); }
    });
  });

  /* =====================================================================
     Puan aktivasyonu (aktiflestir.html) — e-postadaki bağlantı buraya gelir: #token=...
     Token adres çubuğundan hemen silinir, ekranda gösterilmez; giriş gerekirse sekme içinde saklanır.
     ===================================================================== */
  const act = $('[data-activate]');
  if (act) {
    const KEY = 'hza-aktivasyon';
    const fromUrl = new URLSearchParams(location.hash.slice(1)).get('token') || new URLSearchParams(location.search).get('token');
    if (fromUrl) { try { sessionStorage.setItem(KEY, fromUrl); } catch { /* yalnızca bellekte */ } history.replaceState(null, '', location.pathname); }
    let token = fromUrl; try { token = token || sessionStorage.getItem(KEY); } catch { /* yok */ }
    const done = () => { try { sessionStorage.removeItem(KEY); } catch { /* yok */ } };
    const view = (title, body, actions = '') => { act.innerHTML = `<h1 id="sayfa-baslik" tabindex="-1">${title}</h1>${body}${actions ? `<div class="actions">${actions}</div>` : ''}`; $('#sayfa-baslik', act).focus(); };
    const run = async () => {
      if (!token) return view('Bağlantı bulunamadı', '<p class="sub">E-postandaki bağlantıyı yeniden açmayı dene. Her bağlantı bir kez kullanılır.</p>', '<a class="btn btn--dark" href="hesabim.html">Hesabıma git</a>');
      if (!HZA.me.signedIn()) return view('Puanın seni bekliyor', '<p class="sub">Puanı bakiyene eklemek için hesabına giriş yap. Girişten sonra bu sayfaya döneceksin.</p>', `<a class="btn btn--dark" href="${loginHref('aktiflestir.html')}">Giriş yap</a>`);
      act.innerHTML = `<h1 id="sayfa-baslik">Puanın ekleniyor</h1>${loading('Puanın ekleniyor…')}`;
      try {
        await HZA.me.activate(token);
        done();
        const [bal, gifts] = await Promise.all([HZA.me.balance().catch(() => null), HZA.rewards.list().catch(() => [])]);
        const sirali = gifts.slice().sort((a, b) => a.pointsCost - b.pointsCost), sonraki = bal === null ? null : sirali.find((g) => g.pointsCost > bal), yeter = bal !== null && sirali.some((g) => g.pointsCost <= bal);
        // Bakiye bir hediyenin puanına yeni ulaştıysa o hediye kutlanır, değilse sıradaki hedef gösterilir.
        const tam = sirali.find((g) => g.pointsCost === bal), hedef = tam || sonraki;
        view('Puan bakiyende', `<p class="act__arti" aria-hidden="true">+1</p>${hedef ? `${cizgi(hedef.pointsCost, bal, { yeni: true })}
          <p class="sub">${tam ? `<strong>${esc(tam.name)}</strong> için puanın tamamlandı.` : `<strong>${esc(hedef.name)}</strong> için <strong>${num(hedef.pointsCost - bal)} puan</strong> kaldı.`}</p>` : bal !== null ? `<p class="sub">Güncel bakiyen <strong>${num(bal)} Aktif Puan</strong>.</p>` : ''}`,
          tam ? `<a class="btn btn--dark" href="hediyeler.html?hediye=${encodeURIComponent(tam.id)}">Hediyeni al</a><a class="btn btn--line-dark" href="hesabim.html">Hesabıma git</a>` : `<a class="btn btn--dark" href="hesabim.html">Hesabıma git</a><a class="btn btn--line-dark" href="hediyeler.html#magaza">${yeter ? 'Hediyeni seç' : 'Hediyelere bak'}</a>`);
        if (!calm) act.classList.add('is-win');
        header();
      } catch (e) {
        if (e.kind === 'network' || e.kind === 'timeout' || e.kind === 'server' || e.kind === 'rate-limit') return view('Puanın şu anda eklenemedi', errorBox(e), '<button class="btn btn--dark" type="button" data-again>Tekrar dene</button>');
        if (e.kind === 'onboarding') return view('Üyeliğini tamamla', `<p class="sub">${esc(e.message)}</p>`, '<a class="btn btn--dark" href="hesabim.html">Hesabıma git</a>');
        if (e.status === 401) return run();
        done();
        const title = /süresi dolmuş/.test(e.message) ? 'Bağlantının süresi dolmuş' : /daha önce/.test(e.message) ? 'Bu bağlantı zaten kullanıldı' : 'Bu bağlantı kullanılamıyor';
        view(title, `<p class="sub">${esc(e.message)}</p>${e.status === 404 ? '<p class="sub">Başka bir hesapla giriş yapmış olabilirsin.</p>' : ''}`, '<a class="btn btn--dark" href="hesabim.html">Hesabıma git</a>');
      }
    };
    act.addEventListener('click', (e) => { if (e.target.closest('[data-again]')) run(); });
    run();
  }

  /* ---------- Çizim ---------- */
  if (page === 'hesabim') stravaReturn();
  const draw = () => { header(); drawStore(); drawFeatured(); drawAccount(); drawHome(); };
  addEventListener('hza:oturum', draw);
  draw();
  // Ana sayfadan ya da girişten seçilen hediye, mağazada penceresiyle açılır.
  const wanted = new URLSearchParams(location.search).get('hediye');
  if (grid && wanted) addEventListener('load', () => setTimeout(() => { $('#magaza').scrollIntoView({ behavior: 'instant' }); openClaim(wanted, wanted); }, 80));
  window.HZAUI = { esc, num, signed, date, dateTime, day, duration, sport, badge, errorBox, loading, confirmBox, busy, live, shortId, rewardPic, ORD_TONE, ACT_TONE, loginHref };
})();
