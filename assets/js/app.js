/* HerZamanAktif — mağaza, hesap ve meydan okuma ekranları. Veriyi yalnızca HZA (api.js) üzerinden alır. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (v) => String(v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const num = (n, d = 0) => Number(n).toLocaleString('tr-TR', { maximumFractionDigits: d });
  const day = (iso) => new Date(iso).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' });
  const CITIES = 'Adana,Adıyaman,Afyonkarahisar,Ağrı,Aksaray,Amasya,Ankara,Antalya,Ardahan,Artvin,Aydın,Balıkesir,Bartın,Batman,Bayburt,Bilecik,Bingöl,Bitlis,Bolu,Burdur,Bursa,Çanakkale,Çankırı,Çorum,Denizli,Diyarbakır,Düzce,Edirne,Elazığ,Erzincan,Erzurum,Eskişehir,Gaziantep,Giresun,Gümüşhane,Hakkari,Hatay,Iğdır,Isparta,İstanbul,İzmir,Kahramanmaraş,Karabük,Karaman,Kars,Kastamonu,Kayseri,Kilis,Kırıkkale,Kırklareli,Kırşehir,Kocaeli,Konya,Kütahya,Malatya,Manisa,Mardin,Mersin,Muğla,Muş,Nevşehir,Niğde,Ordu,Osmaniye,Rize,Sakarya,Samsun,Şanlıurfa,Siirt,Sinop,Şırnak,Sivas,Tekirdağ,Tokat,Trabzon,Tunceli,Uşak,Van,Yalova,Yozgat,Zonguldak'.split(',');
  const cityOptions = (sel) => `<option value="">İl seç</option>${CITIES.map((c) => `<option${c === sel ? ' selected' : ''}>${c}</option>`).join('')}`;

  /* ---------- Üst menü: giriş varsa bakiye ---------- */
  // Puan değişince eski sayıdan yenisine akar.
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let shown = HZA.member()?.points ?? null;
  const roll = (els, a, b) => {
    if (calm || a === null || a === b) return;
    const t0 = performance.now();
    els.forEach((el) => el.animate([{ scale: 1 }, { scale: 1.14 }, { scale: 1 }], { duration: 700, easing: 'cubic-bezier(.16,1,.3,1)' }));
    const step = (t) => { const p = Math.min(1, Math.max(0, (t - t0) / 900)), v = a + (b - a) * (1 - Math.pow(1 - p, 4)); els.forEach((el) => { el.textContent = num(Math.round(v)); }); if (p < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  };

  const header = () => {
    const m = HZA.member();
    $$('[data-login]').forEach((a) => { a.hidden = !!m; });
    // Üye, sayfa içindeki "Kulübe katıl" düğmelerinin yerinde hesabına giden düğmeyi görür.
    $$('main a.btn[href="katil.html"], main a[data-member]').forEach((a) => {
      if (a.closest('[data-account]')) return;
      a.dataset.member = '';
      a.href = m ? 'hesabim.html' : 'katil.html';
      a.textContent = m ? 'Hesabıma git' : 'Kulübe katıl';
    });
    $$('[data-cta]').forEach((a) => {
      a.href = m ? 'hesabim.html' : 'katil.html';
      a.innerHTML = m ? `Hesabım <span class="cta-points">${num(m.points)}</span>` : 'Kulübe katıl';
      const here = document.body.dataset.page === (m ? 'hesabim' : 'katil');
      here ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current');
      m ? a.setAttribute('aria-label', `Hesabım, ${num(m.points)} Aktif Puan`) : a.removeAttribute('aria-label');
    });
  };

  /* ---------- Mağaza ---------- */
  const grid = $('[data-store]');
  let gifts = [], category = 'Tümü', dialog, opener;

  const drawStore = async () => {
    if (!grid) return;
    gifts = await HZA.gifts();
    const m = HZA.member();
    const dir = $('[data-sort]').value === 'azalan' ? -1 : 1;
    const list = gifts.filter((g) => category === 'Tümü' || g.category === category).sort((a, b) => (a.points - b.points) * dir);
    $('[data-count]').textContent = `${list.length} hediye`;
    $('[data-balance]').innerHTML = m
      ? `Bakiyen <strong>${num(m.points)} Aktif Puan</strong>`
      : '<button class="link" type="button" data-demo>Örnek hesapla dene</button>';
    grid.innerHTML = list.map((g) => {
      const out = g.stock === 0, short = m && m.points < g.points;
      const label = out ? 'Tükendi' : short ? `${num(g.points - m.points)} puan daha` : 'Hediyeyi al';
      return `<li class="gift">
        <div class="gift__pic"><img src="${g.image}" alt="${esc(g.name)}" loading="lazy" width="600" height="500"></div>
        <div class="gift__text"><h3>${esc(g.name)}</h3><p class="gift__points"><strong>${num(g.points)}</strong> Aktif Puan</p>
        ${g.stock ? `<p class="gift__stock">Son ${g.stock} ürün</p>` : ''}</div>
        <button class="btn btn--sm ${out || short ? 'btn--ghost' : 'btn--light'}" type="button" data-gift="${g.id}"${out ? ' disabled' : ''} aria-label="${esc(g.name)}: ${label}">${label}</button>
      </li>`;
    }).join('');
  };

  /* ---------- Hediye penceresi ---------- */
  const shell = (g, inner) => `
    <button class="claim__close" type="button" data-close aria-label="Kapat"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button>
    <div class="claim__pic"><img src="${g.image}" alt="${esc(g.name)}"></div>
    <div class="claim__body">${inner}</div>`;

  const intro = (g) => `<h2 id="claim-title">${esc(g.name)}</h2><p>${esc(g.desc)}</p><p class="claim__points"><strong>${num(g.points)}</strong> Aktif Puan</p>`;

  const drawClaim = (g) => {
    const m = HZA.member();
    let inner;
    if (!m) {
      inner = `${intro(g)}<p>Bu hediyeyi almak için <a class="link" href="giris.html">hesabına gir</a>.</p>
        <div class="claim__actions"><a class="btn btn--dark" href="katil.html">Kulübe katıl</a><button class="btn btn--line-dark" type="button" data-demo>Örnek hesapla dene</button></div>`;
    } else if (m.points < g.points) {
      inner = `${intro(g)}<div class="bar" aria-hidden="true"><i style="width:${(m.points / g.points) * 100}%"></i></div>
        <p>${num(m.points)} puanın var. Bu hediye için <strong>${num(g.points - m.points)} puan</strong> daha gerekiyor.</p>
        <div class="claim__actions"><a class="btn btn--dark" href="hesabim.html">Antrenmanlarını onayla</a></div>`;
    } else {
      inner = `${intro(g)}
        <form class="claim__form" data-claim>
          <div class="field"><label for="c-ad">Ad soyad</label><input id="c-ad" name="name" autocomplete="name" required value="${m.demo ? '' : esc(m.name)}"></div>
          <div class="field"><label for="c-tel">Telefon</label><input id="c-tel" name="phone" type="tel" inputmode="tel" autocomplete="tel-national" placeholder="5XX XXX XX XX" pattern="(\\+?90|0)?[ ]*5[0-9 ]{9,13}" title="5 ile başlayan 10 haneli cep numarası" required></div>
          <div class="field"><label for="c-il">İl</label><select id="c-il" name="city" required>${cityOptions(m.city)}</select></div>
          <div class="field"><label for="c-ilce">İlçe</label><input id="c-ilce" name="district" autocomplete="address-level2" required></div>
          <div class="field field--wide"><label for="c-adres">Açık adres</label><textarea id="c-adres" name="address" rows="2" autocomplete="street-address" placeholder="Mahalle, cadde, sokak, bina ve daire no" required></textarea></div>
          <p class="claim__after field--wide"><span>Kalan bakiyen</span><strong>${num(m.points - g.points)} puan</strong></p>
          <p class="claim__error field--wide" role="alert" hidden></p>
          <button class="btn btn--dark btn--block field--wide" type="submit">${num(g.points)} puanla al</button>
          <p class="claim__legal field--wide">Ön izleme: gerçek gönderim yapılmaz, adresin kaydedilmez. <a class="link" href="kvkk.html">KVKK metni</a></p>
        </form>`;
    }
    dialog.innerHTML = shell(g, inner);
    dialog.scrollTop = 0;
    $('[data-claim]', dialog)?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = $('[type=submit]', e.target), err = $('.claim__error', e.target);
      btn.disabled = true;
      try {
        const { balance } = await HZA.claim(g.id, Object.fromEntries(new FormData(e.target)));
        dialog.innerHTML = shell(g, `<h2 id="claim-title" tabindex="-1">Hediyen hazırlanıyor</h2><p>${esc(g.name)} talebini aldık. Durumunu hesabından takip edebilirsin.</p>
          <p class="claim__after"><span>Kalan bakiyen</span><strong>${num(balance)} puan</strong></p>
          <div class="claim__actions"><button class="btn btn--dark" type="button" data-close>Mağazaya dön</button><a class="btn btn--line-dark" href="hesabim.html#hediyelerim">Hediyelerim</a></div>`);
        $('#claim-title', dialog).focus();
      } catch (ex) { err.textContent = ex.message; err.hidden = false; btn.disabled = false; }
    });
  };

  const openClaim = (id, from) => {
    const g = gifts.find((x) => x.id === id);
    if (!g) return;
    if (!dialog) {
      dialog = document.createElement('dialog');
      dialog.className = 'claim';
      dialog.setAttribute('aria-labelledby', 'claim-title');
      dialog.setAttribute('data-lenis-prevent', '');
      document.body.append(dialog);
      dialog.addEventListener('click', async (e) => {
        if (e.target === dialog || e.target.closest('[data-close]')) return dialog.close();
        if (e.target.closest('[data-demo]')) { e.stopPropagation(); await HZA.signInDemo(); drawClaim(gifts.find((x) => x.id === dialog.dataset.id)); }
      });
      dialog.addEventListener('close', () => {
        document.documentElement.style.overflow = '';
        window.__lenis?.start();
        $(`[data-gift="${opener}"]`)?.focus({ preventScroll: true });
      });
    }
    opener = from; dialog.dataset.id = id;
    drawClaim(g);
    dialog.showModal();
    document.documentElement.style.overflow = 'hidden';
    window.__lenis?.stop();
  };

  if (grid) {
    grid.addEventListener('click', (e) => { const b = e.target.closest('[data-gift]'); if (b) openClaim(b.dataset.gift, b.dataset.gift); });
    $('[data-balance]').addEventListener('click', (e) => { if (e.target.closest('[data-demo]')) HZA.signInDemo(); });
    $('[data-sort]').addEventListener('change', drawStore);
    $$('[data-cat]').forEach((b) => b.addEventListener('click', () => {
      category = b.dataset.cat;
      $$('[data-cat]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      drawStore();
    }));
  }

  /* ---------- Ana sayfa: seçili hediyeler ---------- */
  const drawFeatured = async () => {
    const box = $('[data-featured]');
    if (!box) return;
    const all = await HZA.gifts();
    box.innerHTML = box.dataset.featured.split(',').map((id) => all.find((g) => g.id === id)).filter(Boolean).map((g) => `<li>
      <a class="gift" href="hediyeler.html?hediye=${g.id}"><div class="gift__pic"><img src="${g.image}" alt="" loading="lazy" width="600" height="550"></div>
      <div class="gift__text"><h3>${esc(g.name)}</h3><p class="gift__points"><strong>${num(g.points)}</strong> Aktif Puan</p></div></a></li>`).join('');
  };

  /* ---------- Meydan okumalar ---------- */
  const drawChallenges = async () => {
    const box = $('[data-challenges]');
    if (!box) return;
    const m = HZA.member();
    box.innerHTML = (await HZA.challenges()).map((c) => {
      const p = Math.min(c.progress, c.target), done = p >= c.target;
      return `<li class="chal">
        <div><h3 class="h3">${esc(c.name)}</h3><p class="muted">${esc(c.desc)}</p></div>
        <p class="chal__bonus"><strong>+${c.bonus}</strong> Aktif Puan</p>
        <div class="chal__state">
          ${m ? `<div class="bar" role="progressbar" aria-label="${esc(c.name)}" aria-valuemin="0" aria-valuemax="${c.target}" aria-valuenow="${Math.round(p)}"><i style="width:${(p / c.target) * 100}%"></i></div>` : ''}
          <p>${m ? `<span>${done ? 'Tamamlandı' : `${num(p, 1)} / ${c.target} ${c.unit}`}</span>` : `<span>Hedef ${c.target} ${c.unit}</span>`}<span>${c.ended ? 'Sona erdi' : `Son gün ${day(c.end)}`}</span></p>
        </div></li>`;
    }).join('');
  };

  /* ---------- Hesabım ---------- */
  const acc = $('[data-account]');
  let notice = '';
  const drawAccount = () => {
    if (!acc) return;
    const m = HZA.member();
    if (!m) {
      acc.innerHTML = `<div class="acc-out"><div class="acc-out__text"><h1 class="display display--1">Hesabım</h1><p class="lead">Puanların, antrenmanların ve hediyelerin burada. Görmek için giriş yap.</p>
        <div class="actions"><a class="btn btn--primary" href="giris.html">Giriş yap</a><a class="btn btn--ghost" href="katil.html">Kulübe katıl</a></div>
        <button class="link" type="button" data-act="demo">Örnek hesapla dene</button></div>
        <div class="acc-out__pic"><img class="fill" src="assets/img/stock/salon.jpg" alt="Ağırlıkların dizili olduğu bir spor salonu"></div></div>`;
      return;
    }
    const wait = m.activities.filter((a) => !a.approved);
    const meta = (a) => [a.sport, a.km ? `${num(a.km, 1)} km` : '', `${a.minutes} dk`, day(a.date)].filter(Boolean).join(', ');
    const left = (a) => { const d = HZA.daysLeft(a); return d > 0 ? `Onay için ${d} gün kaldı` : ''; };
    acc.innerHTML = `
      <div class="acc">
        <aside class="acc__side">
          <div class="acc-card">
            <h1>Merhaba, ${esc(m.name)}</h1>
            <p class="acc-card__num">${num(m.points)}</p><p>Aktif Puan</p>
            <a class="btn btn--dark btn--block" href="hediyeler.html#magaza">Hediyelere git</a>
          </div>
          <div class="acc-strava">
            <p><strong>Strava</strong><span>${m.strava ? 'Bağlı (örnek)' : 'Bağlı değil'}</span></p>
            <button class="btn btn--sm btn--ghost" type="button" data-act="${m.strava ? 'kes' : 'bagla'}">${m.strava ? 'Bağlantıyı kes' : 'Strava’yı bağla'}</button>
          </div>
          <form class="acc-code" data-code novalidate>
            <label for="kod-hesap">Kodun var mı?</label>
            <div><input id="kod-hesap" name="code" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="Kodunu yaz"><button class="btn btn--sm btn--light" type="submit">Ekle</button></div>
          </form>
          <button class="link acc__out" type="button" data-act="cikis">Çıkış yap</button>
        </aside>
        <div class="acc__main">
          <p class="acc-note" role="status"${notice ? '' : ' hidden'}>${esc(notice)}</p>
          <section aria-labelledby="h-ant"><h2 id="h-ant" class="display">Onay bekleyen antrenmanlar</h2>
            ${!m.strava ? '<p class="muted">Antrenmanlarının burada görünmesi için Strava hesabını bağla.</p>'
              : !wait.length ? '<p class="muted">Onay bekleyen antrenmanın yok.</p>'
              : `<ul class="rows">${wait.map((a) => { const p = HZA.pointsFor(a), d = left(a); return `<li><div><h3>${esc(a.name)}</h3><p>${esc(meta(a))}</p>${p && d ? `<p>${d}</p>` : ''}</div>${p && !d ? '<p class="rows__no">Onay süresi doldu</p>' : p ? `<strong>+${p}</strong><button class="btn btn--sm btn--light" type="button" data-approve="${esc(a.id)}" aria-label="${esc(a.name)} antrenmanını onayla">Onayla</button>` : '<p class="rows__no">30 dakikayı aşmadığı için puana uygun değil</p>'}</li>`; }).join('')}</ul>`}
          </section>
          <section aria-labelledby="kanit"><h2 id="kanit" class="display">Strava kullanmıyorsan</h2>
            <p class="muted">30 dakikayı aşan antrenmanının fotoğrafını ya da ekran görüntüsünü gönder. Onaylanırsa ${HZA.rules.proofPoints} puan eklenir.</p>
            <form class="proof" data-proof>
              <div class="field"><label for="k-spor">Spor</label><select id="k-spor" name="sport"><option>Koşu</option><option>Bisiklet</option><option>Fitness</option></select></div>
              <div class="field"><label for="k-sure">Süre (dakika)</label><input id="k-sure" name="minutes" type="number" min="1" max="1440" inputmode="numeric" required></div>
              <div class="field"><label for="k-dosya">Fotoğraf</label><input id="k-dosya" name="file" type="file" accept="image/*" required></div>
              <button class="btn btn--light" type="submit">Gönder</button>
            </form>
            <p class="small muted">Ön izleme: fotoğrafın yüklenmez.</p>
            ${m.proofs.length ? `<ul class="rows">${m.proofs.map((p) => `<li><div><h3>${esc(p.sport)}</h3><p>${p.minutes} dk, ${day(p.date)}</p></div><p>${esc(p.status)}</p></li>`).join('')}</ul>` : ''}
          </section>
          <section aria-labelledby="hediyelerim"><h2 id="hediyelerim" class="display">Hediyelerim</h2>
            ${!m.orders.length ? '<p class="muted">Henüz bir hediye seçmedin. <a class="link" href="hediyeler.html#magaza">Hediyelere git</a></p>'
              : `<ul class="rows rows--gift">${m.orders.map((o) => `<li><img src="${esc(o.image)}" alt="" width="72" height="60"><div><h3>${esc(o.name)}</h3><p>${day(o.date)}</p></div><p>${esc(o.status)}</p></li>`).join('')}</ul>`}
          </section>
          <section aria-labelledby="h-har"><h2 id="h-har" class="display">Puan hareketleri</h2>
            <ul class="rows">${m.history.slice(0, 12).map((h) => `<li><div><h3>${esc(h.label)}</h3><p>${day(h.date)}</p></div><strong>${h.points > 0 ? '+' : '−'}${num(Math.abs(h.points))}</strong></li>`).join('')}</ul>
          </section>
        </div>
      </div>`;
  };
  acc?.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-act],[data-approve]');
    if (!b) return;
    notice = '';
    try {
      if (b.dataset.approve) {
        const r = await HZA.approve(b.dataset.approve);
        notice = `${r.points} Aktif Puan eklendi.` + r.completed.map((c) => ` ${c.name} tamamlandı, ${c.bonus} ek puan eklendi.`).join('');
        drawAccount();
        ($('[data-approve]', acc) || $('#h-ant')).focus?.({ preventScroll: true });
        return;
      }
      await { demo: HZA.signInDemo, bagla: HZA.connectStrava, kes: HZA.disconnectStrava, cikis: HZA.signOut }[b.dataset.act]();
    } catch (ex) { notice = ex.message; drawAccount(); }
  });

  acc?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = e.target, d = Object.fromEntries(new FormData(f));
    try {
      if (f.matches('[data-code]')) { const r = await HZA.redeemCode(d.code); notice = `Kodun eklendi. ${r.points} Aktif Puan hesabında.`; }
      else { await HZA.sendProof(d); notice = 'Antrenmanını aldık. İnceleme bitince burada göreceksin.'; }
    } catch (ex) { notice = ex.message; }
    drawAccount();
    $('.acc-note', acc).scrollIntoView({ block: 'center' });
  });

  /* ---------- Puan topla ---------- */
  const earn = $('[data-earn]');
  if (earn) {
    const form = $('[data-code]', earn), msg = $('[data-code-msg]', earn), input = $('input', form);
    const say = (html, ok) => { msg.innerHTML = html; msg.classList.toggle('is-error', !ok); input.setAttribute('aria-invalid', String(!ok)); };
    input.value = new URLSearchParams(location.search).get('kod') || ''; // QR ile gelen kod
    if (input.value || location.hash === '#kod') addEventListener('load', () => setTimeout(() => form.scrollIntoView({ block: 'center', behavior: 'instant' }), 80));
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!HZA.member()) return say('Kodu eklemek için <a href="giris.html">hesabına gir</a>. <a href="katil.html">Kulübe katıl</a> ya da <button type="button" data-demo>örnek hesapla dene</button>', true);
      try { const r = await HZA.redeemCode(input.value); input.value = ''; say(`${r.points} puan eklendi. Bakiyen ${num(r.balance)} Aktif Puan.`, true); }
      catch (ex) { say(esc(ex.message), false); }
    });
    msg.addEventListener('click', async (e) => { if (e.target.closest('[data-demo]')) { await HZA.signInDemo(); form.requestSubmit(); } });

    const calc = $('[data-calc]', earn);
    const run = () => {
      const fit = calc.sport.value === 'Fitness', min = Number(calc.minutes.value), km = fit ? 0 : Number(calc.km.value);
      calc.km.disabled = fit;
      $('[data-min]', calc).textContent = `${min} dk`;
      $('[data-km]', calc).textContent = fit ? 'Sayılmaz' : `${km} km`;
      const p = HZA.pointsFor({ minutes: min, km });
      $('[data-total]', calc).textContent = num(p);
      $('[data-why]', calc).textContent = p ? (fit ? '10 puan antrenman' : `10 puan antrenman, ${km} puan mesafe`) : '30 dakikayı aşınca puan başlar';
    };
    calc.addEventListener('input', run);
    run();

    const inv = $('[data-invite]', earn);
    inv.addEventListener('click', async () => {
      const out = $('[data-invite-msg]', earn);
      if (!HZA.member()) { out.innerHTML = 'Davet bağlantın hesabında. <a class="link" href="giris.html">Giriş yap</a> ya da <a class="link" href="katil.html">kulübe katıl</a>.'; return; }
      const { url } = await HZA.invite();
      try { await navigator.clipboard.writeText(url); out.textContent = 'Davet bağlantın kopyalandı.'; } catch { out.textContent = url; }
    });
  }

  /* ---------- Katıl ---------- */
  const join = $('[data-join]');
  if (join) {
    if (HZA.member()) location.replace('hesabim.html');
    $('select', join).innerHTML = cityOptions();
    if (new URLSearchParams(location.search).get('davet')) $('[data-invited]').hidden = false;
    join.addEventListener('submit', async (e) => {
      e.preventDefault();
      const d = Object.fromEntries(new FormData(join));
      await HZA.signUp({ name: d.name.trim(), email: d.email, city: d.city });
      location.href = 'hesabim.html';
    });
    $('[data-demo]')?.addEventListener('click', async () => { await HZA.signInDemo(); location.href = 'hediyeler.html#magaza'; });
  }

  const signin = $('[data-signin]');
  if (signin) {
    if (HZA.member()) location.replace('hesabim.html');
    signin.addEventListener('submit', async (e) => {
      e.preventDefault();
      const d = Object.fromEntries(new FormData(signin));
      try { await HZA.signIn({ email: d.email, password: d.password }); location.href = 'hesabim.html'; }
      catch (err) { $('[data-signin-msg]').textContent = err.message; }
    });
    $('[data-demo]').addEventListener('click', async () => { await HZA.signInDemo(); location.href = 'hesabim.html'; });
  }

  const draw = () => {
    header(); drawStore(); drawFeatured(); drawChallenges(); drawAccount();
    const now = HZA.member()?.points ?? null;
    if (now !== null) roll($$('.cta-points, .acc-card__num'), shown, now);
    shown = now;
  };
  addEventListener('hza:degisti', draw);
  addEventListener('storage', draw);
  draw();
  // Ana sayfadan seçilen hediye, mağazada penceresiyle açılır.
  const wanted = new URLSearchParams(location.search).get('hediye');
  if (grid && wanted) addEventListener('load', () => setTimeout(() => { $('#magaza').scrollIntoView({ behavior: 'instant' }); openClaim(wanted, wanted); }, 80));
  // Hesap sayfası sonradan çizildiği için #hediyelerim ve #kanit bağlantılarına burada inilir.
  if (acc && /^#[\w-]+$/.test(location.hash)) addEventListener('load', () => setTimeout(() => $(location.hash)?.scrollIntoView({ behavior: 'instant' }), 60));
})();
