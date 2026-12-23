/* HerZamanAktif — örnek hesap (yalnızca yerel inceleme).
   Giriş sayfasındaki "Yönetici olarak gir" düğmesi bu dosyayla çalışır. Site localhost dışında açılırsa
   dosya hiçbir şey yapmaz: düğme çizilmez, oturum açılmaz. Gerçek sunucuya istek gitmez, gerçek yetki vermez.
   Kayıtlar uydurmadır ve yalnızca bu tarayıcıda durur (localStorage: hza-ornek-3). Hediye puanları örnektir. */
(() => {
  if (!window.HZA || !['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)) return;
  const KEY = 'hza-ornek-3', JETON = 'ornek-hesap', GUN = 864e5;
  const once = (g) => new Date(Date.now() - g * GUN).toISOString();
  const kopya = (x) => JSON.parse(JSON.stringify(x ?? null));
  const kimlik = (o) => o + Math.random().toString(16).slice(2, 10);
  Object.assign(HZA.labels.ledger, { ORNEK_YUKLEME: 'Örnek puan yüklemesi' });

  const kur = () => {
    const BEDEN = { corap: ['34–38', '38–42', '42–46'], tisort: ['XS', 'S', 'M', 'L', 'XL', 'XXL'], kask: ['S', 'M', 'L'], 'kosu-ayakkabisi': ['37', '38', '39', '40', '41', '42', '43', '44', '45'] };
    const hediye = [['corap', 'Nike Running Lightweight Çorap', 'RUNNING', 8, 'Bir çift ince koşu çorabı.'], ['suluk', 'Nike Hyperfuel Suluk', 'CYCLING', 12, 'Sıkılabilen, sızdırmaz kapaklı suluk.'],
      ['tisort', 'Under Armour Tech 2.0 Tişört', 'FITNESS', 20, 'Hafif, çabuk kuruyan antrenman tişörtü.'], ['spor-cantasi', 'adidas Tiro League Spor Çantası', 'FITNESS', 45, 'Orta boy, terli eşyalar için ayrı bölmeli çanta.'],
      ['kask', 'Van Rysel RoadR 500 Kask', 'CYCLING', 60, 'Havalandırmalı yol bisikleti kaskı.'], ['padel-raketi', 'adidas Drive 3.2 Padel Raketi', 'PADEL', 90, 'Padele yeni başlayanlara uygun raket.'],
      ['kosu-ayakkabisi', 'Nike Pegasus 41 Koşu Ayakkabısı', 'RUNNING', 160, 'Her gün koşmaya uygun yol ayakkabısı.'], ['saat', 'Garmin Forerunner 70 Saat', 'RUNNING', 240, 'Koşu için GPS’li akıllı saat.'],
    ].map(([id, name, sport, pointsCost, description]) => ({ id, name, sport, pointsCost, description, sizes: BEDEN[id] || [], status: 'ACTIVE', imageUrl: `assets/img/hediye/${id}.webp` }));
    const adres = { id: 'adres1', title: 'Ev', recipientName: 'Yönetici Hesabı', phone: '05000000000', city: 'İzmir', district: 'Karşıyaka', line1: 'Örnek Sokak', postalCode: '' };
    // 20 puanlık aktivite, 20 puanlık iki sipariş: yüklenen 500 puan bakiyede kalır.
    const dal = ['RUNNING', 'FITNESS', 'CYCLING', 'RUNNING', 'PADEL'];
    const aktivite = Array.from({ length: 20 }, (_, k) => ({ id: `a${k}`, sport: dal[k % 5], status: 'ACTIVATED', startedAt: once(1.4 + k * 1.3), activityDay: once(1.4 + k * 1.3).slice(0, 10), movingTimeSeconds: 1980 + ((k * 7) % 9) * 300 }));
    const bekleyen = { id: 'a-yeni', sport: 'RUNNING', status: 'PENDING', startedAt: once(0.2), activityDay: once(0.2).slice(0, 10), movingTimeSeconds: 2520 };
    const kisa = { id: 'a-kisa', sport: 'CYCLING', status: 'INELIGIBLE', startedAt: once(0.9), activityDay: once(0.9).slice(0, 10), movingTimeSeconds: 1140, ineligibilityReason: 'MOVING_TIME_NOT_OVER_1800' };
    const siparis = (id, r, status, g, ek) => ({ id, rewardId: r.id, reward: r, status, createdAt: once(g), updatedAt: once(Math.max(0.5, g - 2)), pointsSpent: r.pointsCost, shippingAddress: adres, cargoCompany: 'Örnek Kargo', trackingNumber: ek, cancelledAt: null });
    const orders = [siparis('5e2a91c4', hediye[1], 'SHIPPED', 3, 'ORNEK-0002'), siparis('b07d33f8', hediye[0], 'DELIVERED', 16, 'ORNEK-0001')]; orders[1].size = '38–42';
    return {
      t: Date.now(), hediye, adresler: [adres], aktivite: [bekleyen, kisa, ...aktivite], orders,
      hak: [{ id: 'hak1', token: 'ornek-baglanti', expiresAt: new Date(Date.now() + 6 * GUN).toISOString(), activity: bekleyen }],
      defter: [{ id: 'd0', type: 'ORNEK_YUKLEME', amount: 500, createdAt: once(30) }, ...aktivite.map((a) => ({ id: `d-${a.id}`, type: 'ACTIVITY_EARN', amount: 1, createdAt: a.startedAt })),
        ...orders.map((o) => ({ id: `d-${o.id}`, type: 'ORDER_SPEND', amount: -o.pointsSpent, createdAt: o.createdAt }))],
      profil: { id: 'yonetici', firstName: 'Yönetici', lastName: 'Hesabı', email: 'yonetici@ornek.test', phone: '05000000000', city: 'İzmir', birthDate: '1990-01-01', sports: ['RUNNING', 'CYCLING'], status: 'ACTIVE',
        adminRoles: ['SUPER_ADMIN'], onboardingCompletedAt: once(30), sportConnection: { provider: 'STRAVA', connectedAt: once(30), disconnectedAt: null } },
    };
  };
  // Yeni üye: hesap boş başlar, Strava adımı bekler.
  const yeniUye = (p) => ({ ...kur(), yeni: true, adresler: [], aktivite: [], orders: [], hak: [], defter: [],
    profil: { id: 'yeni-uye', status: 'ACTIVE', ...p, adminRoles: [], onboardingCompletedAt: null, sportConnection: null } });
  /* Strava dışındaki puan yolları. Eski kayıtlarda bu alanlar olmayabilir; ilk kullanımda eklenir. */
  const KODLAR = { 'HZA-ETKINLIK': 2, 'HZA-KULUP': 2 };
  const bugun = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Istanbul' }).format(new Date());
  const ek = (s) => { s.foto ||= []; s.kod ||= []; s.davet ||= { code: 'HZAORNEK', points: 5, joined: s.yeni ? 0 : 1, earned: 0 }; return s; };
  const gunlukSayi = (s, gun) => s.aktivite.filter((a) => a.activityDay === gun && ['PENDING', 'ACTIVATED'].includes(a.status)).length;
  const seri = (s) => ({ id: 'fitness-180', title: '180 dakika fitness', sport: 'FITNESS', points: 5, unit: 'dk', target: 180, endsAt: new Date(s.t + 7 * GUN).toISOString(), completedAt: s.seriBitti || null,
    progress: Math.min(180, Math.floor(s.aktivite.filter((a) => a.sport === 'FITNESS' && a.status === 'ACTIVATED' && new Date(a.startedAt) > s.t - 14 * GUN).reduce((n, a) => n + a.movingTimeSeconds, 0) / 60)) });
  const seriBak = (s) => { if (!s.seriBitti && seri(s).progress >= 180) { s.seriBitti = new Date().toISOString(); s.defter.push({ id: kimlik('d'), type: 'CHALLENGE_BONUS', amount: 5, createdAt: s.seriBitti }); } };
  const puanAl = (s, h) => {
    s.hak = s.hak.filter((x) => x !== h); s.aktivite.find((a) => a.id === h.activity.id).status = 'ACTIVATED';
    s.defter.push({ id: kimlik('d'), type: 'ACTIVITY_EARN', amount: 1, createdAt: new Date().toISOString() }); seriBak(s);
  };
  // Strava'dan yeni bir aktivite gelmiş gibi: üye "Puanımı al" adımını istediği kadar deneyebilir.
  const aktiviteGelsin = () => {
    const s = ek(oku()), gun = bugun(), dolu = gunlukSayi(s, gun) >= 2, dal = ['RUNNING', 'CYCLING', 'PADEL', 'FITNESS'][s.aktivite.length % 4];
    const a = { id: kimlik('a'), sport: dal, status: dolu ? 'INELIGIBLE' : 'PENDING', startedAt: new Date(Date.now() - 45 * 6e4).toISOString(), activityDay: gun, movingTimeSeconds: 2460, ...(dolu ? { ineligibilityReason: 'DAILY_LIMIT' } : {}) };
    s.aktivite.unshift(a); if (!dolu) s.hak.push({ id: kimlik('hak'), token: kimlik('ornek-'), expiresAt: new Date(Date.now() + 7 * GUN).toISOString(), activity: a }); yaz(s);
  };
  let bellek = null;
  const oku = () => { try { bellek = JSON.parse(localStorage.getItem(KEY)) || bellek; } catch { /* bellekten sürer */ } return (bellek ||= kur()); };
  const yaz = (s) => { bellek = s; try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* bellekte kalır */ } };

  const oturum = () => { try { return JSON.parse(localStorage.getItem('hza-oturum'))?.refreshToken === JETON; } catch { return false; } };
  const hata = (status, detail = '') => { throw new HZA.HzaError({ status, detail }); };

  const cevap = async (yol, { method = 'GET', body } = {}) => {
    await new Promise((ok) => setTimeout(ok, 120));
    const s = ek(oku()), simdi = new Date().toISOString(), p = yol.split('/').filter(Boolean).map(decodeURIComponent), ucu = `${method} ${yol}`;
    const bakiye = () => s.defter.reduce((n, d) => n + d.amount, 0);
    const bul = (dizi, id, ad) => dizi.find((x) => x.id === id) || hata(404, `${ad} not found`);
    const don = (x) => { yaz(s); return kopya(x); };
    const uye = () => ({ ...s.profil, balance: bakiye(), activities: s.aktivite, ledger: s.defter, orders: s.orders, _count: { activities: s.aktivite.length, orders: s.orders.length } });

    switch (ucu) {
      case 'POST /auth/logout': return null;
      case 'POST /auth/email/verify': if (body.code !== KOD) hata(400, 'Email code is invalid or expired'); return { identityTicket: BILET + body.email, identity: { email: body.email } };
      case 'POST /auth/login':
        if (!s.yeni || BILET + s.profil.email !== body.identityTicket) hata(404, 'Account not registered');
        return { accessToken: JETON, refreshToken: JETON, user: kopya(s.profil) };
      case 'POST /auth/register': {
        const { provider, identityTicket, ...bilgi } = body, y = yeniUye({ ...bilgi, email: identityTicket.slice(BILET.length) });
        yaz(y); return { accessToken: JETON, refreshToken: JETON, user: kopya(y.profil) };
      }
      case 'GET /auth/providers': return { google: { enabled: false, clientId: '' }, apple: { enabled: false } };
      case 'GET /strava/status': return { configured: true, liveVerified: false };
      case 'GET /strava/connect': s.profil.sportConnection = { provider: 'STRAVA', connectedAt: simdi, disconnectedAt: null }; s.profil.onboardingCompletedAt ||= simdi; return don({ url: 'hesabim.html?strava=bagli' });
      case 'DELETE /strava/connection': s.profil.sportConnection.disconnectedAt = simdi; return don();
      case 'GET /me/profile': return don(s.profil);
      case 'PATCH /me/profile': Object.assign(s.profil, body); return don(s.profil);
      case 'GET /me/points/balance': return { _sum: { amount: bakiye() } };
      case 'GET /me/dashboard': return don({ balance: bakiye(), pendingActivations: s.hak, activities: s.aktivite, pointHistory: s.defter, orders: s.orders });
      case 'POST /me/points/activate': {
        const h = s.hak.find((x) => x.token === body?.token) || hata(400, 'Activation already used');
        puanAl(s, h); return don({ ok: true });
      }
      case 'GET /me/earn': return don({ photo: { points: 1, items: s.foto.map(({ image, ...f }) => f) }, code: { perDay: 2 }, invite: s.davet, challenges: [seri(s)] });
      case 'POST /me/codes': {
        const kod = String(body.code || '').trim().toLocaleUpperCase('en-US').replace(/[İI]/g, 'I').replace('Ü', 'U'), puan = KODLAR[kod] || hata(404, 'Points code not found');
        if (s.kod.some((k) => k.kod === kod)) hata(409, 'Points code already used');
        if (s.kod.filter((k) => k.gun === bugun()).length >= 2) hata(409, 'Daily code limit reached');
        s.kod.push({ kod, gun: bugun() }); s.defter.push({ id: kimlik('d'), type: 'CODE_EARN', amount: puan, createdAt: simdi }); return don({ points: puan });
      }
      case 'POST /me/photos': {
        if (!(Number(body.minutes) > 30)) hata(400, 'Photo activity too short');
        if (body.day > bugun() || new Date(body.day) < Date.now() - 8 * GUN) hata(400, 'Photo activity too old');
        if (s.foto.some((f) => f.day === body.day && f.sport === body.sport && f.status !== 'REJECTED')) hata(409, 'Photo already sent');
        const f = { id: kimlik('f'), sport: body.sport, day: body.day, minutes: Number(body.minutes), image: body.image, status: 'REVIEW', createdAt: simdi }; s.foto.unshift(f); return don({ id: f.id, status: f.status });
      }
      case 'POST /me/invite': return null;
      case 'GET /admin/photos': return don(s.foto.filter((f) => f.status === 'REVIEW').map((f) => ({ ...f, user: { firstName: s.profil.firstName, lastName: s.profil.lastName } })));
      case 'GET /me/addresses': return don(s.adresler);
      case 'POST /me/addresses': { const a = { id: kimlik('adres'), ...body }; s.adresler.push(a); return don(a); }
      case 'GET /rewards': return don(s.hediye.filter((r) => r.status === 'ACTIVE'));
      case 'GET /me/orders': return don(s.orders);
      case 'POST /me/orders': {
        const r = bul(s.hediye, body.rewardId, 'Reward'), a = bul(s.adresler, body.addressId, 'Address');
        if (bakiye() < r.pointsCost) hata(409, 'Insufficient points');
        if (r.sizes?.length && !body.size) hata(400, 'Size required');
        if (body.size && !r.sizes?.includes(body.size)) hata(409, 'Size not available');
        const o = { size: body.size || null, id: kimlik(''), rewardId: r.id, reward: r, status: 'RECEIVED', createdAt: simdi, updatedAt: simdi, pointsSpent: r.pointsCost, shippingAddress: a, cargoCompany: null, trackingNumber: null, cancelledAt: null };
        s.orders.unshift(o); s.defter.push({ id: kimlik('d'), type: 'ORDER_SPEND', amount: -r.pointsCost, createdAt: simdi }); return don(o);
      }
      case 'GET /admin/analytics': {
        const say = {}; s.aktivite.forEach((a) => { say[a.sport] = (say[a.sport] || 0) + 1; });
        const top = (f) => s.defter.filter(f).reduce((n, d) => n + Math.abs(d.amount), 0), acik = s.orders.filter((o) => ['RECEIVED', 'PREPARING', 'SHIPPED'].includes(o.status)).length;
        return { members: 1, activeUsers: 1, pointsEarned: top((d) => d.type === 'ACTIVITY_EARN'), pointsSpent: top((d) => d.type === 'ORDER_SPEND') - top((d) => d.type === 'ORDER_REFUND'), pendingOrders: acik, completedOrders: s.orders.filter((o) => o.status === 'DELIVERED').length, activities: Object.entries(say).map(([sport, _count]) => ({ sport, _count })) };
      }
      case 'GET /admin/users': return don([uye()]);
      case 'GET /admin/rewards': return don(s.hediye);
      case 'POST /admin/rewards': { const r = { id: kimlik('h'), status: 'ACTIVE', imageUrl: null, ...body, sport: body.sport || null }; s.hediye.push(r); return don(r); }
      case 'GET /admin/orders': return don(s.orders.map((o) => ({ ...o, user: s.profil })));
      case 'GET /admin/queues': return [{ name: 'email', counts: { waiting: 0, active: 0, delayed: 0, failed: 0, completed: s.aktivite.length } }];
    }
    const [a, b, id, is] = p;
    if (a === 'rewards') return don(bul(s.hediye, b, 'Reward'));
    if (a === 'me' && b === 'points' && p[4] === 'activate') { puanAl(s, s.hak.find((x) => x.id === p[3]) || hata(409, 'Activation already used')); return don({ ok: true }); }
    if (a === 'admin' && b === 'photos') {
      const f = bul(s.foto, id, 'Photo'); f.status = body.status; delete f.image;
      if (f.status === 'APPROVED') {
        if (gunlukSayi(s, f.day) >= 2) hata(409, 'Daily activity limit reached');
        s.aktivite.unshift({ id: kimlik('a'), sport: f.sport, status: 'ACTIVATED', startedAt: `${f.day}T09:00:00.000Z`, activityDay: f.day, movingTimeSeconds: f.minutes * 60 });
        s.defter.push({ id: kimlik('d'), type: 'PHOTO_EARN', amount: 1, createdAt: simdi }); seriBak(s);
      }
      return don({ id: f.id, status: f.status });
    }
    if (a === 'me' && b === 'addresses') {
      const x = bul(s.adresler, id, 'Address');
      if (method === 'PATCH') return don(Object.assign(x, body));
      if (s.orders.some((o) => o.shippingAddress.id === id)) hata(409, 'Address used by an order');
      s.adresler = s.adresler.filter((y) => y !== x); return don();
    }
    if (a === 'me' && b === 'orders') {
      const o = bul(s.orders, id, 'Order');
      if (is !== 'cancel') return don(o);
      if (!['RECEIVED', 'PREPARING'].includes(o.status)) hata(409, 'Shipped orders cannot be cancelled');
      Object.assign(o, { status: 'CANCELLED', cancelledAt: simdi, updatedAt: simdi });
      s.defter.push({ id: kimlik('d'), type: 'ORDER_REFUND', amount: o.pointsSpent, createdAt: simdi }); return don(o);
    }
    if (a === 'admin' && b === 'orders') {
      const o = bul(s.orders, id, 'Order'), sira = HZA.ORDER_FLOW;
      if (sira.indexOf(body.status) !== sira.indexOf(o.status) + 1) hata(409, 'Order cannot move from this state');
      return don(Object.assign(o, body, { updatedAt: simdi }));
    }
    if (a === 'admin' && b === 'rewards') {
      const r = bul(s.hediye, id, 'Reward');
      if (is === 'image') r.imageUrl = null; else if (method === 'DELETE') r.status = 'REMOVED'; else Object.assign(r, body, { sport: body.sport || null });
      return don(r);
    }
    if (a === 'admin' && b === 'users') {
      if (is === 'status') hata(400, 'Not available in the sample account');
      if (is === 'admin-roles' && !body.roles.includes('SUPER_ADMIN')) hata(409, 'Cannot remove the last Super Admin');
      if (is === 'admin-roles') s.profil.adminRoles = body.roles;
      return don(uye());
    }
    return hata(404);
  };

  const gir = () => {
    if (oku().yeni) yaz(kur());
    try { localStorage.setItem('hza-oturum', JSON.stringify({ accessToken: JETON, refreshToken: JETON, exp: Date.now() + 365 * GUN })); } catch { return false; }
    return true;
  };
  const sifirla = () => { const s = oku(); yaz(s.yeni ? yeniUye(s.profil) : kur()); };

  /* Sunucu yokken e-posta ile üyelik de denenebilsin: e-posta gönderilmez, kod ekranda yazar. */
  const KOD = '123456', BILET = 'ornek:';
  let deneme = false;
  const epostaBaslat = () => { deneme = true; return { deneme: KOD }; };
  // Hangi istekler örnek hesaba gider: örnek oturum açıksa hepsi; değilse yalnızca denemenin kendi adımları.
  const karsila = (yol, body) => oturum() || (deneme && yol === '/auth/email/verify') || String(body?.identityTicket || '').startsWith(BILET);
  window.HZA_ORNEK = { acik: oturum, gir, sifirla, cevap, karsila, epostaBaslat };

  /* Örnek hesap açıkken köşede küçük bir şerit: hangi verinin göründüğü hep belli olsun. */
  const serit = () => {
    document.querySelector('.ornek-serit')?.remove();
    if (!oturum()) return;
    const el = document.createElement('div'), s = oku(), hak = s.hak[0], yonetir = s.profil.adminRoles.length, foto = (s.foto || []).some((f) => f.status === 'REVIEW');
    el.className = 'ornek-serit'; el.setAttribute('role', 'region'); el.setAttribute('aria-label', 'Örnek hesap');
    el.innerHTML = `<span>Örnek hesap</span>${hak ? `<a href="aktiflestir.html#token=${hak.token}">E-posta</a>` : ''}${yonetir ? `<a href="yonetim.html#${foto ? 'fotograflar' : 'siparisler'}">${foto ? 'Fotoğraf onayı' : 'Yönetim'}</a>` : ''}${s.profil.onboardingCompletedAt ? '<button type="button" data-gelsin>Aktivite ekle</button>' : ''}<button type="button" data-basa>Başa al</button>`;
    el.querySelector('[data-gelsin]')?.addEventListener('click', () => { aktiviteGelsin(); location.reload(); });
    el.querySelector('[data-basa]').addEventListener('click', () => { sifirla(); location.reload(); });
    document.body.append(el);
  };
  addEventListener('hza:oturum', serit); addEventListener('hza:degisti', serit); serit();
})();
