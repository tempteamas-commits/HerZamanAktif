/* HerZamanAktif — yönetim (yonetim.html).
   Menü, üyenin rollerine göre çizilir; asıl yetki denetimini backend yapar, 403 ayrıca karşılanır.
   Fotoğraf onayı dışında puan elle verilmez; manuel puan ekleme/çıkarma, sipariş iptali ya da stok yönetimi bilerek yoktur. */
(() => {
  const root = document.querySelector('[data-admin]');
  if (!root) return;
  const { HZA, HZAUI: U } = window;
  const L = HZA.labels;
  const $ = (s, r = root) => r.querySelector(s);
  const $$ = (s, r = root) => [...r.querySelectorAll(s)];
  const esc = U.esc;

  // Sekme -> gereken rol. SUPER_ADMIN backend'de her yere erişir; burada da öyle gösterilir.
  const TABS = [
    ['genel', 'Genel bakış', 'ANALYST'],
    ['kullanicilar', 'Kullanıcılar', 'USER_MANAGER'],
    ['fotograflar', 'Fotoğraflar', 'USER_MANAGER'],
    ['urunler', 'Ürünler', 'PRODUCT_MANAGER'],
    ['siparisler', 'Siparişler', 'ORDER_MANAGER'],
    ['yetkiler', 'Yetkiler', 'SUPER_ADMIN'],
    ['kuyruklar', 'Kuyruklar', 'ANALYST'],
  ];
  let roles = [];
  const can = (r) => roles.includes('SUPER_ADMIN') || roles.includes(r);
  const view = $('[data-admin-view]');

  const deny = (e) => (e?.status === 403 ? `<div class="msg msg--error" role="alert"><p>Bu alanı görüntüleme yetkin bulunmuyor.</p></div>` : U.errorBox(e, true));
  const table = (head, rows, empty) => (rows.length
    ? `<div class="atable" role="region" aria-label="${esc(head.label)}" tabindex="0"><table><thead><tr>${head.cols.map((c) => `<th scope="col">${c}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div>`
    : `<p class="muted">${empty}</p>`);
  // Mobilde tablo hücreleri kart olur; data-l etiketleri hücre başlığı olarak görünür.
  const td = (label, html) => `<td data-l="${esc(label)}">${html}</td>`;

  /* ---------- Genel bakış ---------- */
  const genel = async () => {
    const a = await HZA.admin.analytics();
    const tile = (k, v, go) => go ? `<div class="stat stat--go"><dt>${k}</dt><dd>${v}</dd><button class="link stat__go" type="button" data-tab="${go}">Siparişlere git</button></div>` : `<div class="stat"><dt>${k}</dt><dd>${v}</dd></div>`;
    const acts = (a.activities || []).slice().sort((x, y) => y._count - x._count);
    const top = Math.max(1, ...acts.map((r) => r._count));
    return `<h2 class="display">Genel bakış</h2>
      <dl class="stats">
        ${tile('Toplam üye', U.num(a.members))}
        ${tile('Aktif kullanıcı (son 30 gün)', U.num(a.activeUsers))}
        ${tile('Kazanılan puan', U.num(a.pointsEarned))}
        ${tile('Harcanan puan', U.num(a.pointsSpent))}
        ${tile('Bekleyen sipariş', U.num(a.pendingOrders), a.pendingOrders > 0 && can('ORDER_MANAGER') ? 'siparisler' : '')}
        ${tile('Tamamlanan sipariş', U.num(a.completedOrders))}
      </dl>
      <h3 class="h3">Spor dalına göre aktivite</h3>
      ${acts.length ? `<ul class="hbars" aria-label="Spor dalına göre aktivite">${acts.map((r) => `<li><span>${esc(U.sport(r.sport))}</span><i style="--w:${Math.round((r._count / top) * 100)}%"></i><strong>${U.num(r._count)}</strong></li>`).join('')}</ul>` : '<p class="muted">Henüz aktivite yok.</p>'}`;
  };

  /* ---------- Kullanıcılar ---------- */
  let userDetail = null;
  const kullanicilar = async () => {
    if (userDetail) {
      const u = await HZA.admin.user(userDetail);
      return `<button class="link" type="button" data-back>← Kullanıcı listesi</button>
        <h2 class="display">${esc(u.firstName)} ${esc(u.lastName)}</h2>
        <dl class="kv kv--dark">
          <div><dt>E-posta</dt><dd>${esc(u.email)}</dd></div><div><dt>Telefon</dt><dd>${esc(u.phone)}</dd></div>
          <div><dt>Şehir</dt><dd>${esc(u.city)}</dd></div><div><dt>Sporlar</dt><dd>${(u.sports || []).map((s) => esc(U.sport(s))).join(', ')}</dd></div>
          <div><dt>Doğum tarihi</dt><dd>${U.day(u.birthDate)}</dd></div><div><dt>Üyelik</dt><dd>${u.onboardingCompletedAt ? `Tamamlandı · ${U.date(u.onboardingCompletedAt)}` : 'Strava bağlantısı bekliyor'}</dd></div>
          <div><dt>Bakiye</dt><dd><strong class="${u.balance < 0 ? 'is-negative' : ''}">${U.num(u.balance)}</strong></dd></div>
        </dl>
        <form class="inline-form" data-status="${esc(u.id)}"><label for="u-durum">Hesap durumu</label>
          <select id="u-durum" name="status">${Object.entries(L.userStatus).map(([k, v]) => `<option value="${k}"${k === u.status ? ' selected' : ''}>${v}</option>`).join('')}</select>
          <button class="btn btn--sm btn--light" type="submit">Durumu kaydet</button></form>
        <p class="small muted">Puan bakiyesi elle değiştirilemez; yalnızca aktivite ve sipariş hareketleriyle oluşur.</p>
        <h3 class="h3">Aktiviteler</h3>
        ${table({ label: 'Aktiviteler', cols: ['Spor', 'Gün', 'Süre', 'Durum'] }, u.activities.map((a) => `<tr>${td('Spor', esc(U.sport(a.sport)))}${td('Gün', a.activityDay ? U.day(a.activityDay) : 'Ayrıntı saklanmıyor')}${td('Süre', a.movingTimeSeconds != null ? U.duration(a.movingTimeSeconds) : '—')}${td('Durum', U.badge(U.ACT_TONE[a.status], L.activity[a.status]))}</tr>`), 'Aktivite yok.')}
        <h3 class="h3">Puan geçmişi</h3>
        ${table({ label: 'Puan geçmişi', cols: ['Hareket', 'Tarih', 'Puan'] }, u.ledger.map((h) => `<tr>${td('Hareket', esc(L.ledger[h.type]))}${td('Tarih', U.dateTime(h.createdAt))}${td('Puan', U.signed(h.amount))}</tr>`), 'Puan hareketi yok.')}
        <h3 class="h3">Siparişler</h3>
        ${table({ label: 'Siparişler', cols: ['No', 'Hediye', 'Tarih', 'Durum'] }, u.orders.map((o) => `<tr>${td('No', U.shortId(o.id))}${td('Hediye', esc(o.reward?.name))}${td('Tarih', U.date(o.createdAt))}${td('Durum', U.badge(U.ORD_TONE[o.status], L.order[o.status]))}</tr>`), 'Sipariş yok.')}`;
    }
    const users = await HZA.admin.users();
    return `<h2 class="display">Kullanıcılar</h2><p class="small muted">Son 200 üye.</p>
      ${table({ label: 'Kullanıcılar', cols: ['Ad soyad', 'E-posta', 'Telefon', 'Şehir', 'Sporlar', 'Durum', 'Aktivite', 'Sipariş', ''] }, users.map((u) => `<tr>
        ${td('Ad soyad', `${esc(u.firstName)} ${esc(u.lastName)}`)}${td('E-posta', esc(u.email))}${td('Telefon', esc(u.phone))}${td('Şehir', esc(u.city))}
        ${td('Sporlar', (u.sports || []).map((s) => esc(U.sport(s))).join(', '))}${td('Durum', esc(L.userStatus[u.status]))}${td('Aktivite', U.num(u._count?.activities))}${td('Sipariş', U.num(u._count?.orders))}
        ${td('', `<button class="btn btn--sm btn--ghost" type="button" data-user="${esc(u.id)}">Ayrıntı</button>`)}</tr>`), 'Henüz üye yok.')}`;
  };

  /* ---------- Ürünler ---------- */
  let editing = null;
  const rewardForm = (r = {}) => `<form class="panel panel-form" data-reward="${esc(r.id || 'new')}" novalidate>
      <h3 class="h3 field--wide">${r.id ? 'Ürünü düzenle' : 'Yeni ürün'}</h3>
      <div class="field field--wide"><label for="r-ad">Ad</label><input id="r-ad" name="name" required value="${esc(r.name)}"></div>
      <div class="field field--wide"><label for="r-acik">Açıklama</label><textarea id="r-acik" name="description" rows="3" required>${esc(r.description)}</textarea></div>
      <div class="field"><label for="r-spor">Spor kategorisi</label><select id="r-spor" name="sport" required>${Object.entries(L.sport).map(([k, v]) => `<option value="${k}"${k === r.sport ? ' selected' : ''}>${v}</option>`).join('')}</select></div>
      <div class="field"><label for="r-puan">Puan bedeli</label><input id="r-puan" name="pointsCost" type="number" min="1" step="1" inputmode="numeric" required value="${esc(r.pointsCost)}"></div>
      <div class="field field--wide"><label for="r-beden">Bedenler <span class="opt">(isteğe bağlı)</span></label><input id="r-beden" name="sizes" autocomplete="off" placeholder="S, M, L, XL" value="${esc((r.sizes || []).join(', '))}" aria-describedby="r-beden-not"><p class="small" id="r-beden-not">Virgülle ayır. Boş bırakırsan siparişte beden sorulmaz.</p></div>
      ${r.id ? `<div class="field"><label for="r-durum">Durum</label><select id="r-durum" name="status">${['ACTIVE', 'INACTIVE'].map((k) => `<option value="${k}"${k === r.status ? ' selected' : ''}>${L.rewardStatus[k]}</option>`).join('')}</select></div>` : ''}
      <div class="field--wide" data-err></div>
      <div class="actions field--wide"><button class="btn btn--dark" type="submit">${r.id ? 'Kaydet' : 'Ürünü oluştur'}</button><button class="btn btn--line-dark" type="button" data-cancel-edit>Vazgeç</button></div>
    </form>
    ${r.id ? `<div class="panel upload" data-upload="${esc(r.id)}">
      <h3 class="h3">Görsel</h3>
      <div class="upload__pic">${r.imageUrl ? `<img src="${esc(r.imageUrl)}" alt="${esc(r.name)} görseli">` : '<span class="ph" aria-hidden="true"></span>'}</div>
      <label class="btn btn--sm btn--line-dark upload__pick">Görsel seç<input type="file" accept="image/jpeg,image/png,image/webp" data-file class="sr-only"></label>
      <p class="small">JPEG, PNG ya da WebP · en fazla 5 MB</p>
      <progress max="1" value="0" hidden aria-label="Yükleme ilerlemesi"></progress>
      <p class="small" role="status" data-up-msg></p>
      ${r.imageUrl ? '<button class="btn btn--sm btn--line-dark" type="button" data-img-del>Görseli kaldır</button>' : ''}
    </div>` : ''}`;
  const urunler = async () => {
    const list = await HZA.admin.rewards();
    const current = editing && editing !== 'new' ? list.find((r) => r.id === editing) : null;
    return `<div class="admin__bar"><h2 class="display">Ürünler</h2>${editing ? '' : '<button class="btn btn--primary" type="button" data-edit="new">Yeni ürün</button>'}</div>
      ${editing ? rewardForm(current || {}) : ''}
      ${table({ label: 'Ürünler', cols: ['', 'Ad', 'Spor', 'Puan', 'Durum', ''] }, list.map((r) => `<tr>
        ${td('', `<span class="thumb">${U.rewardPic(r, 64, 54)}</span>`)}${td('Ad', esc(r.name))}${td('Spor', esc(U.sport(r.sport)))}${td('Puan', U.num(r.pointsCost))}${td('Durum', r.status ? U.badge({ ACTIVE: 'ok', INACTIVE: 'muted', REMOVED: 'bad' }[r.status] || 'muted', L.rewardStatus[r.status] || r.status) : '—')}
        ${td('', r.status === 'REMOVED' ? '' : `<div class="actions"><button class="btn btn--sm btn--ghost" type="button" data-edit="${esc(r.id)}">Düzenle</button><button class="btn btn--sm btn--ghost" type="button" data-remove="${esc(r.id)}">Yayından kaldır</button></div>`)}</tr>`), 'Henüz ürün yok.')}`;
  };

  /* ---------- Siparişler ---------- */
  // Yalnız ileri geçişler sunulur; iptal/iade bu ekranda yoktur. Geçişin geçerliliğini backend denetler.
  const NEXT = { RECEIVED: 'PREPARING', PREPARING: 'SHIPPED', SHIPPED: 'DELIVERED' };
  let shipping = null;
  const siparisler = async () => {
    const list = await HZA.admin.orders();
    return `<h2 class="display">Siparişler</h2><p class="small muted">Son 200 sipariş.</p>
      ${table({ label: 'Siparişler', cols: ['No', 'Üye', 'Hediye', 'Puan', 'Tarih', 'Teslimat', 'Durum', ''] }, list.map((o) => {
        const s = o.shippingAddress || {}, nx = NEXT[o.status];
        return `<tr>${td('No', U.shortId(o.id))}${td('Üye', `${esc(o.user?.firstName)} ${esc(o.user?.lastName)}<br><span class="small muted">${esc(o.user?.email)}</span>`)}${td('Hediye', `${esc(o.reward?.name)}${o.size ? `<br><strong class="small">Beden ${esc(o.size)}</strong>` : ''}`)}${td('Puan', U.num(o.pointsSpent))}${td('Tarih', U.date(o.createdAt))}
          ${td('Teslimat', `${[s.recipientName, s.phone].filter(Boolean).map(esc).join(' · ')}<br><span class="small muted">${[s.line1, [s.district, s.city].filter(Boolean).join('/'), s.postalCode].filter(Boolean).map(esc).join(', ')}</span>${o.trackingNumber ? `<br><span class="small">${esc(o.cargoCompany)} · ${esc(o.trackingNumber)}</span>` : ''}`)}
          ${td('Durum', U.badge(U.ORD_TONE[o.status], L.order[o.status]))}
          ${td('', !nx ? '' : shipping === o.id ? `<form class="ship" data-ship="${esc(o.id)}" novalidate><div class="field"><label for="k-${esc(o.id)}">Kargo firması</label><input id="k-${esc(o.id)}" name="cargoCompany" required></div><div class="field"><label for="t-${esc(o.id)}">Takip numarası</label><input id="t-${esc(o.id)}" name="trackingNumber" required></div><div class="actions"><button class="btn btn--sm btn--light" type="submit">Kargoya ver</button><button class="btn btn--sm btn--ghost" type="button" data-ship-cancel>Vazgeç</button></div></form>`
            : `<button class="btn btn--sm btn--ghost" type="button" data-advance="${esc(o.id)}" data-to="${nx}">${nx === 'SHIPPED' ? 'Kargoya ver…' : `${L.order[nx]} yap`}</button>`)}</tr>`;
      }), 'Henüz sipariş yok.')}`;
  };

  /* ---------- Yetkiler ---------- */
  let roleUser = null;
  const yetkiler = async () => {
    const users = await HZA.admin.users();
    const u = users.find((x) => x.id === roleUser);
    return `<h2 class="display">Yetkiler</h2>
      <form class="inline-form" data-role-pick><label for="y-uye">Üye</label><select id="y-uye" name="user"><option value="">Üye seç</option>${users.map((x) => `<option value="${esc(x.id)}"${x.id === roleUser ? ' selected' : ''}>${esc(x.firstName)} ${esc(x.lastName)} · ${esc(x.email)}</option>`).join('')}</select></form>
      ${u ? `<form class="panel panel-form" data-roles="${esc(u.id)}"><fieldset class="field checks field--wide"><legend>${esc(u.firstName)} ${esc(u.lastName)} için roller</legend>
        ${Object.entries(L.role).map(([k, v]) => `<label><input type="checkbox" name="roles" value="${k}"${u.adminRoles?.includes(k) ? ' checked' : ''}><span>${v}</span></label>`).join('')}</fieldset>
        <div class="field--wide" data-err></div><button class="btn btn--dark" type="submit">Rolleri kaydet…</button></form>` : ''}
      <h3 class="h3">Yetkili üyeler</h3>
      ${table({ label: 'Yetkili üyeler', cols: ['Üye', 'Roller'] }, users.filter((x) => x.adminRoles?.length).map((x) => `<tr>${td('Üye', `${esc(x.firstName)} ${esc(x.lastName)}<br><span class="small muted">${esc(x.email)}</span>`)}${td('Roller', x.adminRoles.map((r) => esc(L.role[r])).join(', '))}</tr>`), 'Yetkili üye yok.')}`;
  };

  /* ---------- Kuyruklar ---------- */
  let failedOf = null;
  const kuyruklar = async () => {
    const qs = await HZA.admin.queues();
    let failed = '';
    if (failedOf && can('SUPER_ADMIN')) {
      const jobs = await HZA.admin.failedJobs(failedOf);
      failed = `<h3 class="h3">${esc(L.queue[failedOf] || failedOf)}: başarısız işler</h3>
        ${table({ label: 'Başarısız işler', cols: ['İş', 'Deneme', 'Hata', 'Zaman', ''] }, jobs.map((j) => `<tr>${td('İş', esc(j.id))}${td('Deneme', U.num(j.attemptsMade))}${td('Hata', `<span class="small">${esc(j.failedReason || '')}</span>`)}${td('Zaman', U.dateTime(j.failedAt || j.createdAt))}${td('', `<button class="btn btn--sm btn--light" type="button" data-retry-job="${esc(j.id)}">Yeniden dene</button>`)}</tr>`), 'Başarısız iş yok.')}`;
    }
    return `<h2 class="display">Kuyruklar</h2>
      ${table({ label: 'Kuyruklar', cols: ['Kuyruk', 'Bekleyen', 'Çalışan', 'Geciken', 'Başarısız', 'Tamamlanan', ''] }, qs.map((q) => `<tr>${td('Kuyruk', esc(L.queue[q.name] || q.name))}${td('Bekleyen', U.num(q.counts.waiting))}${td('Çalışan', U.num(q.counts.active))}${td('Geciken', U.num(q.counts.delayed))}${td('Başarısız', q.counts.failed ? `<strong>${U.num(q.counts.failed)}</strong>` : '0')}${td('Tamamlanan', U.num(q.counts.completed))}
        ${td('', q.counts.failed && can('SUPER_ADMIN') ? `<button class="btn btn--sm btn--ghost" type="button" data-failed="${esc(q.name)}">Başarısızları gör</button>` : '')}</tr>`), 'Kuyruk bilgisi yok.')}
      ${failed}`;
  };

  /* ---------- Fotoğraf onayı: Strava'ya kaydedilemeyen aktiviteler ---------- */
  const fotograflar = async () => {
    const list = await HZA.admin.photos();
    return `<h2 class="display">Fotoğraf onayı</h2>
      <p class="muted">Süre ve tarih görünmeli, aktivite 30 dakikayı aşmalı. Onaylanan fotoğraf üyeye 1 puan ekler.</p>
      ${list.length ? `<ul class="foto-o">${list.map((f) => `<li>${f.image || f.imageUrl ? `<img src="${esc(f.image || f.imageUrl)}" alt="${esc(U.sport(f.sport))} aktivitesinin fotoğrafı">` : ''}
        <div><h3>${esc(f.user?.firstName || '')} ${esc(f.user?.lastName || '')}</h3><p>${esc(U.sport(f.sport))} · ${esc(U.day(f.day))} · ${U.num(f.minutes)} dk</p>
        <div class="actions"><button class="btn btn--sm btn--light" type="button" data-foto="${esc(f.id)}" data-karar="APPROVED">Onayla</button><button class="btn btn--sm btn--ghost" type="button" data-foto="${esc(f.id)}" data-karar="REJECTED">Reddet</button></div></div></li>`).join('')}</ul>` : '<p class="muted">Onay bekleyen fotoğraf yok.</p>'}`;
  };

  const RENDER = { fotograflar, genel, kullanicilar, urunler, siparisler, yetkiler, kuyruklar };
  let tab = null;
  const show = async (focus) => {
    $$('[data-tab]').forEach((b) => { const on = b.dataset.tab === tab; b.setAttribute('aria-current', String(on)); if (on) b.parentElement.scrollLeft = b.offsetLeft - 24; }); // telefonda seçili sekme görünür kalır
    view.innerHTML = U.loading();
    try { view.innerHTML = await RENDER[tab](); } catch (e) { if (e.status === 401) return start(); view.innerHTML = deny(e); }
    if (focus) view.querySelector('h2')?.setAttribute('tabindex', '-1'), view.querySelector('h2')?.focus();
  };

  const start = async () => {
    if (!HZA.me.signedIn()) { root.innerHTML = `<h1 class="display display--1">Yönetim</h1><p class="lead">Bu alan için giriş yapmalısın.</p><a class="btn btn--primary" href="${U.loginHref('yonetim.html')}">Giriş yap</a>`; return; }
    let p;
    try { p = await HZA.me.profile(); } catch (e) { view.innerHTML = U.errorBox(e, true); return; }
    roles = p?.adminRoles || [];
    const tabs = TABS.filter(([, , r]) => can(r));
    if (!tabs.length) { root.innerHTML = '<h1 class="display display--1">Yönetim</h1><div class="msg msg--error" role="alert"><p>Bu alanı görüntüleme yetkin bulunmuyor.</p></div><a class="btn btn--ghost" href="hesabim.html">Hesabıma dön</a>'; return; }
    $('[data-admin-who]').textContent = `${p.firstName} ${p.lastName} · ${roles.map((r) => L.role[r]).join(', ')}`;
    $('[data-admin-tabs]').innerHTML = tabs.map(([k, l]) => `<button class="tab" type="button" data-tab="${k}">${l}</button>`).join('');
    const wanted = location.hash.slice(1);
    tab = tabs.some(([k]) => k === wanted) ? wanted : tabs[0][0];
    show();
  };

  root.addEventListener('click', async (e) => {
    const t = e.target.closest('button');
    if (!t) return;
    const run = (fn, ok) => U.busy(t, async () => { try { await fn(); if (ok) U.live(ok); await show(); } catch (err) { U.live(err.message, 'error'); if (err.status === 401) start(); } });
    if (t.dataset.tab) { tab = t.dataset.tab; history.replaceState(null, '', `#${tab}`); userDetail = editing = shipping = failedOf = null; return show(true); }
    if (t.matches('[data-retry]')) return show();
    if (t.dataset.foto) return run(() => HZA.admin.reviewPhoto(t.dataset.foto, t.dataset.karar), t.dataset.karar === 'APPROVED' ? 'Fotoğraf onaylandı, 1 puan eklendi.' : 'Fotoğraf reddedildi.');
    if (t.dataset.user) { userDetail = t.dataset.user; return show(true); }
    if (t.matches('[data-back]')) { userDetail = null; return show(true); }
    if (t.dataset.edit) { editing = t.dataset.edit; await show(); return $('[data-reward] input')?.focus(); }
    if (t.matches('[data-cancel-edit]')) { editing = null; return show(); }
    if (t.dataset.remove) {
      if (!await U.confirmBox({ title: 'Ürün yayından kaldırılsın mı?', ok: 'Yayından kaldır', body: '<p>Ürün mağazada görünmez ve sipariş verilemez. Kayıt silinmez, geçmiş siparişler etkilenmez.</p>' })) return;
      return run(() => HZA.admin.removeReward(t.dataset.remove), 'Ürün yayından kaldırıldı.');
    }
    if (t.matches('[data-img-del]')) {
      if (!await U.confirmBox({ title: 'Görsel kaldırılsın mı?', ok: 'Görseli kaldır', body: '<p>Ürün, görsel eklenene kadar yer tutucu görselle görünür.</p>' })) return;
      return run(() => HZA.admin.deleteImage(t.closest('[data-upload]').dataset.upload), 'Görsel kaldırıldı.');
    }
    if (t.dataset.advance) {
      if (t.dataset.to === 'SHIPPED') { shipping = t.dataset.advance; await show(); return $('[data-ship] input')?.focus(); }
      if (!await U.confirmBox({ title: 'Sipariş durumu değişsin mi?', ok: `${L.order[t.dataset.to]} yap`, body: `<p>Sipariş <strong>${U.shortId(t.dataset.advance)}</strong> “${esc(L.order[t.dataset.to])}” durumuna geçecek. Bu adım geri alınamaz.</p>` })) return;
      return run(() => HZA.admin.updateOrder(t.dataset.advance, { status: t.dataset.to }), 'Sipariş güncellendi.');
    }
    if (t.matches('[data-ship-cancel]')) { shipping = null; return show(); }
    if (t.dataset.failed) { failedOf = t.dataset.failed; return show(); }
    if (t.dataset.retryJob) {
      if (!await U.confirmBox({ title: 'İş yeniden denensin mi?', ok: 'Yeniden dene', body: `<p>${esc(L.queue[failedOf] || failedOf)} kuyruğundaki <strong>${esc(t.dataset.retryJob)}</strong> işi yeniden çalıştırılacak.</p>` })) return;
      return run(() => HZA.admin.retryJob(failedOf, t.dataset.retryJob), 'İş yeniden kuyruğa alındı.');
    }
  });

  root.addEventListener('change', async (e) => {
    if (e.target.closest('[data-role-pick]')) { roleUser = e.target.value || null; return show(); }
    if (e.target.matches('[data-file]')) {
      const file = e.target.files[0], box = e.target.closest('[data-upload]'), msg = $('[data-up-msg]', box), bar = $('progress', box);
      if (!file) return;
      // Kolaylık için ön kontrol; asıl doğrulama backend'de.
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) { msg.textContent = 'Görsel JPEG, PNG ya da WebP olmalı.'; return; }
      if (file.size > 5 * 1024 * 1024) { msg.textContent = 'Görsel 5 MB’ı aşmamalı.'; return; }
      const pic = $('.upload__pic', box), url = URL.createObjectURL(file);
      pic.innerHTML = `<img src="${url}" alt="Seçilen görselin önizlemesi">`;
      bar.hidden = false; bar.value = 0; msg.textContent = 'Yükleniyor…'; e.target.disabled = true;
      try { await HZA.admin.uploadImage(box.dataset.upload, file, (p) => { bar.value = p; }); U.live('Görsel yüklendi.'); await show(); }
      catch (err) { msg.textContent = err.message; bar.hidden = true; e.target.disabled = false; }
      finally { URL.revokeObjectURL(url); }
    }
  });

  root.addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = e.target, err = $('[data-err]', f);
    const fail = (ex) => { if (err) err.innerHTML = U.errorBox(ex); else U.live(ex.message, 'error'); };
    await U.busy(e.submitter, async () => {
      try {
        if (f.matches('[data-status]')) {
          const status = f.elements.status.value;
          if (!await U.confirmBox({ title: 'Hesap durumu değişsin mi?', ok: 'Kaydet', body: `<p>Hesap “${esc(L.userStatus[status])}” durumuna geçecek.${status !== 'ACTIVE' ? ' Üye giriş yapamaz ve oturumları kullanılamaz.' : ''}</p>` })) return;
          await HZA.admin.setUserStatus(f.dataset.status, status); U.live('Hesap durumu güncellendi.'); return show();
        }
        if (f.matches('[data-reward]')) {
          const req = [...f.querySelectorAll('[required]')].filter((el) => !String(el.value).trim());
          f.querySelectorAll('[aria-invalid]').forEach((el) => el.removeAttribute('aria-invalid'));
          if (req.length) { req.forEach((el) => el.setAttribute('aria-invalid', 'true')); req[0].focus(); err.innerHTML = U.errorBox({ message: 'Lütfen işaretli alanları doldur.' }); return; }
          const d = { name: f.elements.name.value.trim(), description: f.elements.description.value.trim(), sport: f.elements.sport.value, pointsCost: Number(f.elements.pointsCost.value) };
          const id = f.dataset.reward, bedenler = [...new Set(f.elements.sizes.value.split(',').map((x) => x.trim()).filter(Boolean))];
          // Alan backend'e yeni ekleniyor: yalnızca doluysa ya da değiştiyse gönderilir.
          if (bedenler.length || f.elements.sizes.defaultValue) d.sizes = bedenler;
          if (id === 'new') { const r = await HZA.admin.createReward(d); editing = r.id; U.live('Ürün oluşturuldu. Görsel ekleyebilirsin.'); }
          else { await HZA.admin.updateReward(id, { ...d, status: f.elements.status.value }); editing = null; U.live('Ürün kaydedildi.'); }
          return show();
        }
        if (f.matches('[data-ship]')) {
          const cargoCompany = f.elements.cargoCompany.value.trim(), trackingNumber = f.elements.trackingNumber.value.trim();
          if (!cargoCompany || !trackingNumber) { U.live('Kargo firması ve takip numarası gerekli.', 'error'); (cargoCompany ? f.elements.trackingNumber : f.elements.cargoCompany).focus(); return; }
          await HZA.admin.updateOrder(f.dataset.ship, { status: 'SHIPPED', cargoCompany, trackingNumber }); shipping = null; U.live('Sipariş kargoya verildi.'); return show();
        }
        if (f.matches('[data-roles]')) {
          const picked = new FormData(f).getAll('roles'), u = (await HZA.admin.users()).find((x) => x.id === f.dataset.roles);
          const ok = await U.confirmBox({ title: 'Roller değişsin mi?', ok: 'Rolleri kaydet', body: `<p><strong>${esc(u?.firstName)} ${esc(u?.lastName)}</strong> (${esc(u?.email)})</p><p>Yeni roller: ${picked.length ? picked.map((r) => esc(L.role[r])).join(', ') : '<strong>Yönetim yetkisi yok</strong>'}</p>` });
          if (!ok) return;
          await HZA.admin.setRoles(f.dataset.roles, picked); U.live('Roller güncellendi.'); return show();
        }
      } catch (ex) { fail(ex); if (ex.status === 401) start(); }
    });
  });

  addEventListener('hza:oturum', start);
  start();
})();
