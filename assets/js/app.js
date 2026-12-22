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
  const sport = (s) => L.sport[s] || 'Spor türü bilinmiyor';
  const shortId = (id) => String(id).slice(-8).toUpperCase();

  const CITIES = 'Adana,Adıyaman,Afyonkarahisar,Ağrı,Aksaray,Amasya,Ankara,Antalya,Ardahan,Artvin,Aydın,Balıkesir,Bartın,Batman,Bayburt,Bilecik,Bingöl,Bitlis,Bolu,Burdur,Bursa,Çanakkale,Çankırı,Çorum,Denizli,Diyarbakır,Düzce,Edirne,Elazığ,Erzincan,Erzurum,Eskişehir,Gaziantep,Giresun,Gümüşhane,Hakkari,Hatay,Iğdır,Isparta,İstanbul,İzmir,Kahramanmaraş,Karabük,Karaman,Kars,Kastamonu,Kayseri,Kilis,Kırıkkale,Kırklareli,Kırşehir,Kocaeli,Konya,Kütahya,Malatya,Manisa,Mardin,Mersin,Muğla,Muş,Nevşehir,Niğde,Ordu,Osmaniye,Rize,Sakarya,Samsun,Şanlıurfa,Siirt,Sinop,Şırnak,Sivas,Tekirdağ,Tokat,Trabzon,Tunceli,Uşak,Van,Yalova,Yozgat,Zonguldak'.split(',');
  const cityOptions = (sel) => `<option value="">İl seç</option>${CITIES.map((c) => `<option${c === sel ? ' selected' : ''}>${c}</option>`).join('')}${sel && !CITIES.includes(sel) ? `<option selected>${esc(sel)}</option>` : ''}`;

  /* ---------- Ortak parçalar ---------- */
  const errorBox = (e, retry) => `<div class="msg msg--error" role="alert"><p>${esc(e?.message || 'İşlemi şu anda tamamlayamadık. Lütfen tekrar dene.')}</p>${e?.requestId && (e.status >= 500 || e.kind === 'unknown') ? `<p class="msg__id">Destek için kod: <code>${esc(e.requestId)}</code></p>` : ''}${retry ? '<button class="btn btn--sm btn--ghost" type="button" data-retry>Tekrar dene</button>' : ''}</div>`;
  const loading = (text = 'Bilgilerin hazırlanıyor…') => `<div class="skel" role="status" aria-live="polite"><span class="sr-only">${text}</span><i></i><i></i><i></i></div>`;
  const badge = (tone, text) => `<span class="badge badge--${tone}"><span class="badge__dot" aria-hidden="true"></span>${esc(text)}</span>`;
  const ACT_TONE = { PENDING: 'warn', ACTIVATED: 'ok', EXPIRED: 'muted', INELIGIBLE: 'muted', REVOKED: 'bad' };
  const ORD_TONE = { RECEIVED: 'info', PREPARING: 'warn', SHIPPED: 'info', DELIVERED: 'ok', CANCELLED: 'muted' };
  const placeholder = `<span class="ph" aria-hidden="true"><img src="assets/brand/amblem-siyah.png" alt=""></span>`;
  const rewardPic = (r, w = 600, h = 500) => (r?.imageUrl ? `<img src="${esc(r.imageUrl)}" alt="${esc(r.name)}" loading="lazy" width="${w}" height="${h}" onerror="this.replaceWith(Object.assign(document.createElement('span'),{className:'ph'}))">` : placeholder);

  // Sunucuya ulaşılamazsa (önizleme, bakım) herzamanaktif.com'daki mevcut hediyeler örnek olarak gösterilir.
  // Puan değerleri yeni kurallarla belirlenecek; bu yüzden puan yazılmaz ve sipariş açılmaz.
  const ORNEK = [
    ['corap-seti', 'Spor Çorap Seti', null], ['havlu', 'Mikrofiber Spor Havlusu', null],
    ['matara', 'Termal Spor Matara', 'CYCLING'], ['bel-cantasi', 'Koşu Bel Çantası', 'RUNNING'],
    ['kosu-yelegi', 'Koşu Yeleği', 'RUNNING'], ['bisiklet-kaski', 'Aero Bisiklet Kaskı', 'CYCLING'],
    ['dambil', 'Ayarlanabilir Dambıl', 'FITNESS'], ['spor-bileklik', 'Akıllı Spor Bileklik', 'FITNESS'],
  ].map(([id, name, sp]) => ({ id, name, sport: sp, imageUrl: `assets/img/hediye/${id}.webp` }));
  const offline = (e) => ['network', 'timeout', 'server'].includes(e?.kind);
  const ornekNot = '<li class="gifts__note" role="note"><strong>Örnek katalog.</strong> Mağazaya şu anda ulaşamıyoruz; kulübün mevcut hediyelerinden örnekler gösteriliyor. Puan değerleri yakında. <button class="link" type="button" data-retry>Yeniden dene</button></li>';
  const ornekKart = (r) => `<li class="gift gift--ornek"><div class="gift__pic">${rewardPic(r)}</div><div class="gift__text"><h3>${esc(r.name)}</h3><p class="gift__points">${r.sport ? esc(sport(r.sport)) + ' · ' : ''}Puan değeri yakında</p></div></li>`;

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
  };
  const header = async () => {
    const signed = HZA.me.signedIn();
    $$('[data-login]').forEach((a) => { a.hidden = signed; });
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
      roll(els, shown, bal); shown = bal;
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
    const steps = (at) => `<ol class="steps" aria-label="Üyelik adımları">${['Hesap', 'Profil', 'Strava bağlantısı', 'Tamamlandı'].map((s, i) => `<li${i === at ? ' aria-current="step"' : ''}${i < at ? ' class="is-done"' : ''}><span>${i + 1}</span>${s}</li>`).join('')}</ol>`;
    let pending = null; // { provider, proof: { idToken } | { identityTicket }, email, profile }
    const msg = (html, tone = 'info') => { const m = $('[data-auth-msg]', authBox); if (m) { m.innerHTML = html; m.dataset.tone = tone; } };
    const off = (label) => `<button class="btn btn--line-dark btn--block" type="button" disabled>${label}</button>`;

    const choose = () => {
      authBox.innerHTML = `${authBox.dataset.auth === 'katil' ? steps(0) : ''}
        <div class="auth-providers">
          <div class="auth-google" data-google>${off('Google ile devam et')}</div>
          <button class="btn btn--dark btn--block auth-apple" type="button" data-apple disabled><svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M16.37 12.6c-.03-2.6 2.12-3.85 2.22-3.91-1.21-1.77-3.09-2.01-3.76-2.04-1.6-.16-3.12.94-3.93.94-.81 0-2.06-.92-3.39-.89-1.74.03-3.35 1.01-4.25 2.57-1.81 3.14-.46 7.79 1.3 10.34.86 1.25 1.89 2.65 3.24 2.6 1.3-.05 1.79-.84 3.36-.84 1.57 0 2.01.84 3.38.81 1.4-.03 2.29-1.27 3.14-2.53.99-1.45 1.4-2.86 1.42-2.93-.03-.01-2.72-1.04-2.75-4.12zM13.79 4.97c.72-.87 1.2-2.07 1.07-3.27-1.03.04-2.28.69-3.02 1.55-.66.77-1.24 2-1.09 3.18 1.15.09 2.32-.58 3.04-1.46z"/></svg>Apple ile devam et</button>
        </div>
        <p class="auth-note" data-auth-note></p>
        <p class="auth-msg" role="status" aria-live="polite" data-auth-msg></p>`;
      const g = $('[data-google]', authBox), apple = $('[data-apple]', authBox);
      const notes = [];
      const note = (t) => { notes.push(t); $('[data-auth-note]', authBox).textContent = notes.join(' '); };
      apple.addEventListener('click', (e) => busy(e.currentTarget, () => HZA.auth.startApple().catch((err) => msg(esc(err.message), 'error'))));
      // Backend hangi girişleri sunuyorsa onlar açılır. Google istemci kimliği de oradan gelir.
      HZA.auth.providers().then((pv) => {
        if (!authBox.contains(g)) return; // ekran bu arada değişti
        const googleId = pv ? pv.google.clientId : HZA.config.googleClientId;
        if (googleId) HZA.auth.renderGoogle(g, (t) => withToken('GOOGLE', { idToken: t }, { email: emailOf(t) }), googleId).catch((e) => { g.innerHTML = off('Google ile devam et'); msg(esc(e.message), 'error'); });
        else note('Google ile giriş henüz açılmadı.');
        if (!pv || pv.apple.enabled) apple.disabled = false;
        else note('Apple ile giriş henüz açılmadı.');
      });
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
      authBox.innerHTML = `${steps(1)}
        <p class="sub">Üyeliğini tamamlamak için birkaç bilgi gerekiyor${pending.email ? `. E-posta: <strong>${esc(pending.email)}</strong>` : ''}.</p>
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
      bal.innerHTML = m.kind === 'member' ? `Bakiyen <strong class="${m.balance < 0 ? 'is-negative' : ''}">${num(m.balance)} Aktif Puan</strong>`
        : m.kind === 'onboarding' ? '<a class="link" href="hesabim.html">Sipariş için üyeliğini tamamla</a>'
        : `<a class="link" href="${loginHref('hediyeler.html')}">Giriş yap</a> ya da <a class="link" href="katil.html">kulübe katıl</a>`;
      const dir = $('[data-sort]').value === 'azalan' ? -1 : 1;
      const shownList = rewards.filter((r) => sportFilter === 'ALL' || r.sport === sportFilter).sort((a, b) => (a.pointsCost - b.pointsCost) * dir);
      count.textContent = `${shownList.length} hediye`;
      if (!rewards.length) { grid.innerHTML = '<li class="empty">Hediye kataloğu hazırlanıyor. Yakında burada olacak.</li>'; return; }
      if (!shownList.length) { grid.innerHTML = '<li class="empty">Bu sporda henüz hediye yok. Başka bir spor seç.</li>'; return; }
      grid.innerHTML = shownList.map((r) => {
        const short = m.kind === 'member' && m.balance < r.pointsCost;
        const label = m.kind !== 'member' ? 'İncele' : short ? `${num(r.pointsCost - m.balance)} puan daha` : 'Puanla al';
        return `<li class="gift">
          <div class="gift__pic">${rewardPic(r)}</div>
          <div class="gift__text"><h3>${esc(r.name)}</h3><p class="gift__points"><strong>${num(r.pointsCost)}</strong> Aktif Puan · ${esc(sport(r.sport))}</p></div>
          <button class="btn btn--sm ${short || m.kind !== 'member' ? 'btn--ghost' : 'btn--light'}" type="button" data-gift="${esc(r.id)}" aria-label="${esc(r.name)}: ${label}">${label}</button>
        </li>`;
      }).join('');
    } catch (e) {
      if (offline(e)) {
        const shown = ORNEK.filter((r) => sportFilter === 'ALL' || r.sport === sportFilter);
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
  const addrLine = (a) => [a.recipientName, a.phone, `${a.district}, ${a.city}`, a.line1, a.postalCode].filter(Boolean).map(esc).join(' · ');

  const drawClaim = async (r) => {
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
      dialog.innerHTML = shell(r, `${intro(r)}<div class="bar" aria-hidden="true"><i style="width:${Math.max(0, Math.min(100, (m.balance / r.pointsCost) * 100))}%"></i></div>
        <p>Bu hediye için yeterli puanın bulunmuyor. Bakiyen <strong>${num(m.balance)}</strong>, gereken <strong>${num(r.pointsCost)}</strong> puan.</p>
        <div class="claim__actions"><a class="btn btn--dark" href="puan-topla.html">Puan nasıl kazanılır?</a></div>`);
      return;
    }
    // Adres seçimi
    let addresses = [];
    try { addresses = await HZA.me.addresses(); } catch (e) { dialog.innerHTML = shell(r, `${intro(r)}${errorBox(e)}`); return; }
    const pick = (selected, showNew = !addresses.length, error) => {
      dialog.innerHTML = shell(r, `${intro(r)}
        <form class="claim__form" data-pick novalidate>
          <fieldset class="field--wide addr-pick"><legend>Teslimat adresi</legend>
            ${addresses.map((a) => `<label class="addr-opt"><input type="radio" name="addressId" value="${esc(a.id)}"${a.id === selected ? ' checked' : ''}><span><strong>${esc(a.title)}</strong><span>${addrLine(a)}</span></span></label>`).join('')}
            <label class="addr-opt"><input type="radio" name="addressId" value="__new"${showNew ? ' checked' : ''}><span><strong>Yeni adres ekle</strong></span></label>
          </fieldset>
          <div class="claim__form field--wide" data-new ${showNew ? '' : 'hidden'}>${addressForm({}, 'c')}</div>
          <div class="field--wide" data-err>${error ? errorBox(error) : ''}</div>
          <button class="btn btn--dark btn--block field--wide" type="submit">Devam et</button>
        </form>`);
      const f = $('[data-pick]', dialog), box = $('[data-new]', f);
      const toggle = () => { const isNew = f.elements.addressId.value === '__new'; box.hidden = !isNew; $$('[required]', box).forEach((el) => { el.disabled = !isNew; }); };
      f.addEventListener('change', toggle); toggle();
      f.addEventListener('submit', (e) => {
        e.preventDefault();
        const v = f.elements.addressId.value;
        if (!v) { $('[data-err]', f).innerHTML = errorBox({ message: 'Bir teslimat adresi seç.' }); return; }
        if (v !== '__new') return summary(addresses.find((a) => a.id === v));
        if (!checkRequired(box)) return;
        busy(e.submitter, async () => {
          try { const a = await HZA.me.addAddress(addressData(box)); addresses = [a, ...addresses]; summary(a); }
          catch (err) { $('[data-err]', f).innerHTML = errorBox(err); }
        });
      });
    };
    const summary = (a, error) => {
      dialog.innerHTML = shell(r, `<h2 id="claim-title" tabindex="-1">Sipariş özeti</h2>
        <dl class="kv">
          <div><dt>Hediye</dt><dd>${esc(r.name)}</dd></div>
          <div><dt>Puan bedeli</dt><dd>${num(r.pointsCost)}</dd></div>
          <div><dt>Mevcut bakiye</dt><dd>${num(m.balance)}</dd></div>
          <div><dt>İşlem sonrası tahmini bakiye</dt><dd><strong>${num(m.balance - r.pointsCost)}</strong></dd></div>
          <div><dt>Teslimat</dt><dd>${esc(a.title)} · ${addrLine(a)}</dd></div>
        </dl>
        <p class="claim__legal">Kargo ücretini kulüp karşılar. Sipariş kargoya verilmeden iptal edilirse puanın otomatik iade edilir.</p>
        <div data-err>${error ? errorBox(error) : ''}</div>
        <div class="claim__actions"><button class="btn btn--dark" type="button" data-place>Siparişi oluştur</button><button class="btn btn--line-dark" type="button" data-back>Adresi değiştir</button></div>`);
      $('#claim-title', dialog).focus();
      $('[data-back]', dialog).addEventListener('click', () => pick(a.id, false));
      $('[data-place]', dialog).addEventListener('click', (e) => {
        const key = HZA.orders.newKey(); // bu tıklamaya ait; ağ tekrarlarında aynı kalır
        const btn = e.currentTarget;
        busy(btn, async () => {
          btn.textContent = 'Sipariş oluşturuluyor…';
          dialog.dataset.busy = '1';
          try {
            const o = await HZA.orders.create({ rewardId: r.id, addressId: a.id }, key);
            dialog.innerHTML = shell(r, `<h2 id="claim-title" tabindex="-1">Siparişin alındı</h2>
              <dl class="kv"><div><dt>Sipariş numarası</dt><dd><strong>${shortId(o.id)}</strong></dd></div><div><dt>Durum</dt><dd>${badge(ORD_TONE[o.status], L.order[o.status])}</dd></div><div><dt>Harcanan puan</dt><dd>${num(o.pointsSpent)}</dd></div></dl>
              <p>Durumunu hesabından takip edebilirsin.</p>
              <div class="claim__actions"><a class="btn btn--dark" href="hesabim.html#siparislerim">Siparişlerim</a><button class="btn btn--line-dark" type="button" data-close>Mağazaya dön</button></div>`);
            $('#claim-title', dialog).focus();
            live('Siparişin alındı.');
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
      dialog.addEventListener('close', () => {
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

  /* ---------- Seçili hediyeler (ana sayfa, puan topla) ---------- */
  const drawFeatured = async () => {
    const box = $('[data-featured]');
    if (!box) return;
    try {
      const all = (await HZA.rewards.list()).slice().sort((a, b) => a.pointsCost - b.pointsCost).slice(0, 4);
      box.innerHTML = all.length ? all.map((r) => `<li><a class="gift" href="hediyeler.html?hediye=${encodeURIComponent(r.id)}"><div class="gift__pic">${rewardPic({ ...r, name: '' }, 600, 550)}</div>
        <div class="gift__text"><h3>${esc(r.name)}</h3><p class="gift__points"><strong>${num(r.pointsCost)}</strong> Aktif Puan</p></div></a></li>`).join('')
        : '<li class="empty">Hediye kataloğu hazırlanıyor. Yakında burada olacak.</li>';
    } catch {
      box.innerHTML = ORNEK.slice(2, 6).map((r) => `<li><a class="gift" href="hediyeler.html#magaza"><div class="gift__pic">${rewardPic({ ...r, name: '' }, 600, 550)}</div>
        <div class="gift__text"><h3>${esc(r.name)}</h3><p class="gift__points">Puan değeri yakında</p></div></a></li>`).join('');
    }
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
    <div class="acc-out__pic"><img class="fill" src="assets/img/foto/camlik-alan.webp" alt="Çamlıktaki açıklıkta kettlebell, ip ve şınavla çalışan üç kişi, yukarıdan"></div></div>`;

  const stravaCard = (p, st) => {
    const c = p.sportConnection, on = c && !c.disconnectedAt;
    return `<div class="acc-strava">
      <p><strong>Strava</strong><span>${on ? `Bağlı · ${date(c.connectedAt)}` : c?.disconnectedAt ? `Bağlantı ${date(c.disconnectedAt)} tarihinde kaldırıldı` : 'Bağlı değil'}</span></p>
      ${on ? '<button class="btn btn--sm btn--ghost" type="button" data-act="strava-kes">Bağlantıyı kaldır</button>'
        : st?.configured === false ? '<p class="small muted">Strava bağlantısı henüz açılmadı.</p>'
        : '<button class="btn btn--sm btn--light" type="button" data-act="strava-bagla">Strava’ya bağlan</button>'}
    </div>`;
  };

  const sideNav = (p) => `<nav class="acc-links" aria-label="Hesap bölümleri">
      <a href="#aktiviteler">Aktivitelerim</a><a href="#puanlar">Puanlarım</a><a href="#siparislerim">Siparişlerim</a><a href="#adresler">Adreslerim</a><a href="#profil">Profil</a>
      ${p.adminRoles?.length ? '<a href="yonetim.html">Yönetim</a>' : ''}
    </nav>
    <button class="link acc__out" type="button" data-act="cikis">Çıkış yap</button>`;

  const stravaInfo = `<p class="small muted">Strava’dan yalnızca spor türü, hareket süresi ve aktivite zamanı alınır; puan hakkını belirlemek için kullanılır. Ham ayrıntılar yedi gün sonra, bağlantını kaldırdığında ise hemen silinir. <a class="link" href="kvkk.html">KVKK metni</a></p>`;

  const onboarding = (p, st) => `
    <div class="acc acc--onb">
      <div class="acc__main">
        ${noticeHtml()}
        <section aria-labelledby="h-onb">
          <h1 id="h-onb" class="display">Merhaba, ${esc(p.firstName)}</h1>
          <ol class="steps steps--dark" aria-label="Üyelik adımları"><li class="is-done"><span>1</span>Hesap</li><li class="is-done"><span>2</span>Profil</li><li aria-current="step"><span>3</span>Strava bağlantısı</li><li><span>4</span>Tamamlandı</li></ol>
          <p class="lead">Üyeliğin, Strava hesabını bağladığında tamamlanır. Ardından uygun aktivitelerin puan hakkı kazandırır.</p>
          ${stravaCard(p, st)}
          ${stravaInfo}
        </section>
        ${profileSection(p)}
        <button class="link acc__out" type="button" data-act="cikis">Çıkış yap</button>
      </div>
    </div>`;

  const activityRow = (a) => {
    const when = a.startedAt ? dateTime(a.startedAt) : a.activityDay ? day(a.activityDay) : 'Ayrıntı saklanmıyor';
    const meta = [when, a.movingTimeSeconds != null ? `Hareket süresi ${duration(a.movingTimeSeconds)}` : ''].filter(Boolean).join(' · ');
    const why = (a.status === 'INELIGIBLE' || a.status === 'REVOKED') && a.ineligibilityReason ? `<p class="rows__why">${esc(L.reason[a.ineligibilityReason] || 'Puan koşullarını sağlamadı.')}</p>` : '';
    return `<li><div><h3>${esc(sport(a.sport))}</h3><p>${esc(meta)}</p>${why}</div>${badge(ACT_TONE[a.status] || 'muted', L.activity[a.status] || a.status)}</li>`;
  };

  const pendingCard = (x) => {
    const left = new Date(x.expiresAt).getTime() - Date.now(), soon = left < 2 * 864e5;
    const a = x.activity || {};
    return `<li class="right${soon ? ' right--soon' : ''}">
      <p class="right__pts"><strong>1</strong> puanlık hak</p>
      <h3>${esc(sport(a.sport))}</h3>
      <p>${esc(a.startedAt ? dateTime(a.startedAt) : a.activityDay ? day(a.activityDay) : 'Ayrıntı saklanmıyor')}</p>
      <p class="right__end">${soon ? badge('warn', 'Süresi yaklaşıyor') : ''} Son gün: <strong>${esc(dateTime(x.expiresAt))}</strong></p>
    </li>`;
  };

  const timeline = (o) => {
    if (o.status === 'CANCELLED') return `<p class="small muted">İptal edildi${o.cancelledAt ? ` · ${date(o.cancelledAt)}` : ''}. Puanın iade edildi.</p>`;
    const at = HZA.ORDER_FLOW.indexOf(o.status);
    return `<ol class="otl" aria-label="Sipariş durumu">${HZA.ORDER_FLOW.map((s, i) => `<li class="${i <= at ? 'is-done' : ''}"${i === at ? ' aria-current="step"' : ''}>${L.order[s]}</li>`).join('')}</ol>`;
  };

  const orderRow = (o) => {
    const ship = o.shippingAddress || {};
    return `<li class="order">
      <div class="order__pic">${o.reward?.imageUrl ? `<img src="${esc(o.reward.imageUrl)}" alt="" width="72" height="60" loading="lazy">` : placeholder}</div>
      <div class="order__main">
        <h3>${esc(o.reward?.name || 'Hediye')}</h3>
        <p>No ${shortId(o.id)} · ${date(o.createdAt)} · ${num(o.pointsSpent)} puan</p>
        ${timeline(o)}
        ${o.cargoCompany || o.trackingNumber ? `<p class="small">Kargo: ${esc(o.cargoCompany || '')}${o.trackingNumber ? ` · Takip no: <strong>${esc(o.trackingNumber)}</strong>` : ''}</p>` : ''}
        <details class="order__addr"><summary>Teslimat adresi</summary><p>${esc(ship.title || '')} · ${addrLine(ship)}</p></details>
      </div>
      <div class="order__side">${badge(ORD_TONE[o.status], L.order[o.status])}
        ${o.status === 'RECEIVED' || o.status === 'PREPARING' ? `<button class="btn btn--sm btn--ghost" type="button" data-cancel="${esc(o.id)}">İptal et</button>` : ''}</div>
    </li>`;
  };

  const profileSection = (p) => `
    <section aria-labelledby="profil" class="acc-sec">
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

  const addressSection = (list, editing) => `
    <section aria-labelledby="adresler" class="acc-sec">
      <h2 id="adresler" class="display">Adreslerim</h2>
      ${list.length ? `<ul class="rows">${list.map((a) => editing === a.id ? `<li class="rows__edit"><form class="panel panel-form" data-addr="${esc(a.id)}" novalidate>${addressForm(a, `e${a.id.slice(-4)}`)}<div class="field--wide" data-err></div><div class="actions field--wide"><button class="btn btn--dark" type="submit">Kaydet</button><button class="btn btn--line-dark" type="button" data-addr-cancel>Vazgeç</button></div></form></li>`
        : `<li><div><h3>${esc(a.title)}</h3><p>${addrLine(a)}</p></div><div class="actions"><button class="btn btn--sm btn--ghost" type="button" data-addr-edit="${esc(a.id)}" aria-label="${esc(a.title)} adresini düzenle">Düzenle</button><button class="btn btn--sm btn--ghost" type="button" data-addr-del="${esc(a.id)}" aria-label="${esc(a.title)} adresini sil">Sil</button></div></li>`).join('')}</ul>`
        : '<p class="muted">Kayıtlı adresin yok. İlk siparişinde de ekleyebilirsin.</p>'}
      ${editing === 'new' ? `<form class="panel panel-form" data-addr="new" novalidate>${addressForm({}, 'n')}<div class="field--wide" data-err></div><div class="actions field--wide"><button class="btn btn--dark" type="submit">Adresi ekle</button><button class="btn btn--line-dark" type="button" data-addr-cancel>Vazgeç</button></div></form>`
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
        const [d, addrs] = await Promise.all([HZA.me.dashboard(), HZA.me.addresses()]);
        const neg = d.balance < 0;
        acc.innerHTML = `
        <div class="acc">
          <aside class="acc__side">
            <div class="acc-card${neg ? ' acc-card--neg' : ''}">
              <h1>Merhaba, ${esc(p.firstName)}</h1>
              <p class="acc-card__num" data-balance-num>${num(d.balance)}</p><p>Aktif Puan</p>
              ${neg ? '<p class="acc-card__note">Bakiyen eksiye düştü. Bir aktivitenin sağlayıcı tarafından silinmesi ya da geçersiz hale gelmesi nedeniyle bakiye düzeltmesi yapılmış olabilir.</p>' : ''}
              <a class="btn btn--dark btn--block" href="hediyeler.html#magaza">Hediyelere git</a>
            </div>
            ${stravaCard(p, st)}
            ${sideNav(p)}
          </aside>
          <div class="acc__main">
            ${noticeHtml()}
            <section aria-labelledby="h-hak" class="acc-sec">
              <h2 id="h-hak" class="display">Aktivasyon bekleyen haklar</h2>
              ${d.pendingActivations.length ? `<p class="muted">Her hak için e-postana bir aktivasyon bağlantısı gönderilir. Puan, bağlantıyı son günden önce açtığında bakiyene eklenir.</p><ul class="rights">${d.pendingActivations.map(pendingCard).join('')}</ul>`
                : '<p class="muted">Bekleyen hakkın yok. Uygun bir aktivite tamamladığında burada görünür.</p>'}
            </section>
            <section aria-labelledby="aktiviteler" class="acc-sec">
              <h2 id="aktiviteler" class="display">Aktivitelerim</h2>
              <p class="info">Koşu, bisiklet, padel ve fitness; hareket süresi 30 dakikayı aşan aktiviteler uygundur. İstanbul saatine göre her günün yalnızca ilk iki uygun aktivitesi hak kazanır. Sonradan silinen bir aktivitenin yerine günün üçüncü aktivitesi geriye dönük hak kazanmaz.</p>
              ${d.activities.length ? `<ul class="rows">${d.activities.map(activityRow).join('')}</ul>` : '<p class="muted">Henüz bir aktiviten görünmüyor. Strava bağlantını kontrol edip ilk hareketini tamamlayabilirsin.</p>'}
            </section>
            <section aria-labelledby="puanlar" class="acc-sec">
              <h2 id="puanlar" class="display">Puan hareketleri</h2>
              ${d.pointHistory.length ? `<ul class="rows">${d.pointHistory.map((h) => `<li><div><h3>${esc(L.ledger[h.type] || 'Puan hareketi')}</h3><p>${dateTime(h.createdAt)}</p></div><strong class="pts ${h.amount < 0 ? 'pts--minus' : 'pts--plus'}">${signed(h.amount)}</strong></li>`).join('')}</ul>` : '<p class="muted">Henüz puan hareketin yok.</p>'}
            </section>
            <section aria-labelledby="siparislerim" class="acc-sec">
              <h2 id="siparislerim" class="display">Siparişlerim</h2>
              ${d.orders.length ? `<ul class="orders">${d.orders.map(orderRow).join('')}</ul>` : '<p class="muted">Henüz bir hediye siparişin yok. <a class="link" href="hediyeler.html#magaza">Hediyelere git</a></p>'}
            </section>
            ${addressSection(addrs, addrEditing)}
            ${profileSection(p)}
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
    const b = e.target.closest('[data-act],[data-cancel],[data-addr-edit],[data-addr-del],[data-addr-cancel],[data-retry]');
    if (!b) return;
    notice = null;
    try {
      if (b.matches('[data-retry]')) return drawAccount();
      if (b.dataset.act === 'cikis') { await busy(b, HZA.auth.logout); location.href = 'index.html'; return; }
      if (b.dataset.act === 'strava-bagla') { await busy(b, HZA.strava.connect); return; }
      if (b.dataset.act === 'strava-kes') {
        const ok = await confirmBox({ title: 'Strava bağlantısı kaldırılsın mı?', ok: 'Bağlantıyı kaldır',
          body: '<p>Bağlantıyı kaldırınca yeni aktivitelerin alınmaz ve Strava’dan gelen ayrıntılar silinir.</p><p>Aktivasyon bekleyen hakların kendi son günlerine kadar geçerli kalır; kazandığın puanlar ve siparişlerin etkilenmez.</p>' });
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
      if (!token) return view('Aktivasyon bağlantısı bulunamadı', '<p class="sub">E-postandaki bağlantıyı yeniden açmayı dene. Bağlantı her hak için bir kez kullanılır.</p>', '<a class="btn btn--dark" href="hesabim.html">Hesabıma git</a>');
      if (!HZA.me.signedIn()) return view('Hakkını aktifleştir', '<p class="sub">Hakkını puana çevirmek için hesabına giriş yap. Girişten sonra bu sayfaya döneceksin.</p>', `<a class="btn btn--dark" href="${loginHref('aktiflestir.html')}">Giriş yap</a>`);
      act.innerHTML = `<h1 id="sayfa-baslik">Puanın aktifleştiriliyor</h1>${loading('Puanın aktifleştiriliyor…')}`;
      try {
        await HZA.me.activate(token);
        done();
        const bal = await HZA.me.balance().catch(() => null);
        view('1 puan bakiyene eklendi', `<p class="sub">Tebrikler, hakkın puana dönüştü.${bal !== null ? ` Güncel bakiyen <strong>${num(bal)} Aktif Puan</strong>.` : ''}</p>`, '<a class="btn btn--dark" href="hediyeler.html#magaza">Hediyelere git</a><a class="btn btn--line-dark" href="hesabim.html">Hesabıma git</a>');
        if (!calm) act.classList.add('is-win');
        header();
      } catch (e) {
        if (e.kind === 'network' || e.kind === 'timeout' || e.kind === 'server' || e.kind === 'rate-limit') return view('Puanın şu anda aktifleştirilemedi', errorBox(e), '<button class="btn btn--dark" type="button" data-again>Tekrar dene</button>');
        if (e.kind === 'onboarding') return view('Üyeliğini tamamla', `<p class="sub">${esc(e.message)}</p>`, '<a class="btn btn--dark" href="hesabim.html">Hesabıma git</a>');
        if (e.status === 401) return run();
        done();
        const title = /süresi dolmuş/.test(e.message) ? 'Hakkın süresi dolmuş' : /daha önce/.test(e.message) ? 'Bu hak zaten kullanıldı' : 'Bu bağlantı kullanılamıyor';
        view(title, `<p class="sub">${esc(e.message)}</p>${e.status === 404 ? '<p class="sub">Başka bir hesapla giriş yapmış olabilirsin.</p>' : ''}`, '<a class="btn btn--dark" href="hesabim.html">Hesabıma git</a>');
      }
    };
    act.addEventListener('click', (e) => { if (e.target.closest('[data-again]')) run(); });
    run();
  }

  /* ---------- Çizim ---------- */
  if (page === 'hesabim') stravaReturn();
  const draw = () => { header(); drawStore(); drawFeatured(); drawAccount(); };
  addEventListener('hza:oturum', draw);
  draw();
  // Ana sayfadan ya da girişten seçilen hediye, mağazada penceresiyle açılır.
  const wanted = new URLSearchParams(location.search).get('hediye');
  if (grid && wanted) addEventListener('load', () => setTimeout(() => { $('#magaza').scrollIntoView({ behavior: 'instant' }); openClaim(wanted, wanted); }, 80));
  if (acc && /^#[\w-]+$/.test(location.hash)) {
    const go = () => { const t = $(location.hash); if (t) t.scrollIntoView({ behavior: 'instant' }); else setTimeout(go, 150); };
    addEventListener('load', () => setTimeout(go, 60));
  }

  window.HZAUI = { esc, num, signed, date, dateTime, day, duration, sport, badge, errorBox, loading, confirmBox, busy, live, shortId, rewardPic, ORD_TONE, ACT_TONE, loginHref };
})();
