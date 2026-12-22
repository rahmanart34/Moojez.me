// moojez.me — Cloudflare Pages worker (advanced mode) + D1
// Bindings: DB (D1 database). Secret: ADMIN_CODE (كود صفحة الإدارة، لا ينحط في المستودع)
const J = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
let ready = null;

function init(env) {
  if (!ready) ready = env.DB.batch([
    env.DB.prepare("CREATE TABLE IF NOT EXISTS players (id INTEGER PRIMARY KEY AUTOINCREMENT, token TEXT NOT NULL UNIQUE, name TEXT NOT NULL, phone TEXT NOT NULL UNIQUE, coins INTEGER NOT NULL DEFAULT 0, created INTEGER NOT NULL, updated INTEGER NOT NULL)"),
    env.DB.prepare("CREATE INDEX IF NOT EXISTS players_coins ON players (coins DESC, updated ASC)"),
    env.DB.prepare("CREATE TABLE IF NOT EXISTS ev (day TEXT NOT NULL, k TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (day, k))"),
    env.DB.prepare("CREATE TABLE IF NOT EXISTS vis (day TEXT NOT NULL, v TEXT NOT NULL, PRIMARY KEY (day, v))"),
    env.DB.prepare("CREATE TABLE IF NOT EXISTS ses (id TEXT PRIMARY KEY, v TEXT NOT NULL, day TEXT NOT NULL, start INTEGER NOT NULL, last INTEGER NOT NULL, secs INTEGER NOT NULL DEFAULT 0)"),
    env.DB.prepare("CREATE INDEX IF NOT EXISTS ses_day ON ses (day)"),
    env.DB.prepare("CREATE INDEX IF NOT EXISTS ses_v ON ses (v)"),
  ]).then(() => env.DB.prepare("ALTER TABLE players ADD COLUMN hidden INTEGER NOT NULL DEFAULT 0").run().catch(() => null)).catch((e) => { ready = null; throw e; });
  return ready;
}

const clip = (v, n) => String(v == null ? "" : v).slice(0, n);
function cleanName(v) {
  const n = clip(v, 60).replace(/[\u0000-\u001f<>]/g, "").replace(/\s+/g, " ").trim();
  return n.length >= 2 && n.length <= 20 ? n : null;
}
function cleanPhone(v) {
  let d = clip(v, 30).replace(/[٠-٩]/g, (c) => "٠١٢٣٤٥٦٧٨٩".indexOf(c)).replace(/\D/g, "");
  if (/^9665\d{8}$/.test(d)) d = "0" + d.slice(3);
  if (/^5\d{8}$/.test(d)) d = "0" + d;
  return /^05\d{8}$/.test(d) ? d : null;
}
// يوم الرياض (UTC+3) عشان العدّ اليومي يطابق يوم الطالب
const day = (t = Date.now(), back = 0) => new Date(t + 3 * 36e5 - back * 864e5).toISOString().slice(0, 10);
const EVK = /^[a-z]{2,6}(:[\w\u0600-\u06ff .\-]{1,40})?$/;
function same(a, b) { a = String(a); b = String(b); let d = a.length ^ b.length; for (let i = 0; i < Math.max(a.length, b.length); i++) d |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0); return d === 0; }
const byToken = (env, t) => env.DB.prepare("SELECT * FROM players WHERE token=?").bind(clip(t, 40)).first();

async function api(request, env, url) {
  if (!env.DB) return J({ error: "no_db" }, 500);
  await init(env);
  const p = url.pathname, m = request.method;

  if (p === "/api/ping") return J({ ok: true });

  if (p === "/api/board" && m === "GET") {
    const top = await env.DB.prepare("SELECT name, coins, token FROM players WHERE hidden = 0 ORDER BY coins DESC, updated ASC LIMIT 50").all();
    const tok = clip(url.searchParams.get("token"), 40);
    const rows = top.results.map((r, i) => ({ rank: i + 1, name: r.name, coins: r.coins, me: !!tok && r.token === tok }));
    if (tok && !rows.some((r) => r.me)) {
      const me = await byToken(env, tok);
      if (me) {
        const ahead = await env.DB.prepare("SELECT COUNT(*) AS n FROM players WHERE hidden = 0 AND (coins > ? OR (coins = ? AND updated < ?))").bind(me.coins, me.coins, me.updated).first();
        rows.push({ rank: ahead.n + 1, name: me.name, coins: me.coins, me: true });
      }
    }
    return J({ ok: true, rows });
  }

  if (p === "/api/admin" && m === "GET") {
    const code = request.headers.get("x-admin-code") || "";
    if (!env.ADMIN_CODE) return J({ error: "no_admin" }, 503);
    if (!same(code, env.ADMIN_CODE)) { await new Promise((r) => setTimeout(r, 800)); return J({ error: "denied" }, 403); }
    const all = await env.DB.prepare("SELECT id, name, phone, coins, created, updated, hidden FROM players ORDER BY coins DESC, updated ASC").all();
    return J({ ok: true, players: all.results });
  }

  // لوحة الإحصاءات: نفس كود الإدارة
  if (p === "/api/stats" && m === "GET") {
    const code = request.headers.get("x-admin-code") || "";
    if (!env.ADMIN_CODE) return J({ error: "no_admin" }, 503);
    if (!same(code, env.ADMIN_CODE)) { await new Promise((r) => setTimeout(r, 800)); return J({ error: "denied" }, 403); }
    const from = day(Date.now(), 29);
    const [vd, ed, tot, all] = await env.DB.batch([
      env.DB.prepare("SELECT day, COUNT(*) AS n FROM vis WHERE day >= ? GROUP BY day").bind(from),
      env.DB.prepare("SELECT day, k, n FROM ev WHERE day >= ?").bind(from),
      env.DB.prepare("SELECT COUNT(DISTINCT v) AS n FROM vis WHERE day >= ?").bind(from),
      env.DB.prepare("SELECT COUNT(DISTINCT v) AS n FROM vis"),
    ]);
    const u7 = await env.DB.prepare("SELECT COUNT(DISTINCT v) AS n FROM vis WHERE day >= ?").bind(day(Date.now(), 6)).first();
    // مدة الجلسات وتكرار الدخول (الجلسة اللي أقل من 3 ثواني ما تنحسب)
    const [sa, sd, sb, rv, rb, dv] = await env.DB.batch([
      env.DB.prepare("SELECT COUNT(*) AS n, AVG(secs) AS avg, SUM(secs) AS tot FROM ses WHERE day >= ? AND secs >= 3").bind(from),
      env.DB.prepare("SELECT day, COUNT(*) AS n, AVG(secs) AS avg FROM ses WHERE day >= ? AND secs >= 3 GROUP BY day").bind(from),
      env.DB.prepare("SELECT CASE WHEN secs < 30 THEN 0 WHEN secs < 120 THEN 1 WHEN secs < 300 THEN 2 WHEN secs < 900 THEN 3 ELSE 4 END AS b, COUNT(*) AS n FROM ses WHERE day >= ? AND secs >= 3 GROUP BY b").bind(from),
      env.DB.prepare("SELECT COUNT(*) AS people, SUM(CASE WHEN c >= 2 THEN 1 ELSE 0 END) AS back, AVG(c) AS avg FROM (SELECT v, COUNT(*) AS c FROM ses WHERE secs >= 3 GROUP BY v)"),
      env.DB.prepare("SELECT CASE WHEN c = 1 THEN 0 WHEN c = 2 THEN 1 WHEN c <= 5 THEN 2 ELSE 3 END AS b, COUNT(*) AS n FROM (SELECT v, COUNT(*) AS c FROM ses WHERE secs >= 3 GROUP BY v) GROUP BY b"),
      env.DB.prepare("SELECT CASE WHEN c = 1 THEN 0 WHEN c = 2 THEN 1 WHEN c <= 5 THEN 2 ELSE 3 END AS b, COUNT(*) AS n FROM (SELECT v, COUNT(*) AS c FROM vis GROUP BY v) GROUP BY b"),
    ]);
    const s0 = sa.results[0] || {}, r0 = rv.results[0] || {};
    const since = await env.DB.prepare("SELECT MIN(day) AS d FROM ses").first();
    return J({ ok: true, today: day(), visitors: vd.results, events: ed.results, uniq30: tot.results[0].n, uniq7: u7.n, uniqAll: all.results[0].n,
      ses: { n: s0.n || 0, avg: Math.round(s0.avg || 0), tot: s0.tot || 0, days: sd.results, buckets: sb.results, people: r0.people || 0, back: r0.back || 0, perPerson: Number((r0.avg || 0).toFixed(2)), visits: rb.results, dayVisits: dv.results, since: since && since.d } });
  }

  if (m !== "POST") return J({ error: "not_found" }, 404);
  if (!(request.headers.get("content-type") || "").includes("application/json")) return J({ error: "bad_type" }, 415);
  let b; try { b = await request.json(); } catch { return J({ error: "bad_json" }, 400); }
  if (!b || typeof b !== "object") return J({ error: "bad_json" }, 400);

  // الإدارة: إخفاء لاعب من لوحة الترتيب أو إظهاره (حسابه ونقاطه تبقى)
  if (p === "/api/admin/hide") {
    const code = request.headers.get("x-admin-code") || "";
    if (!env.ADMIN_CODE) return J({ error: "no_admin" }, 503);
    if (!same(code, env.ADMIN_CODE)) { await new Promise((r) => setTimeout(r, 800)); return J({ error: "denied" }, 403); }
    const id = Math.floor(Number(b.id));
    if (!(id > 0)) return J({ error: "bad" }, 400);
    await env.DB.prepare("UPDATE players SET hidden = ? WHERE id = ?").bind(b.hidden ? 1 : 0, id).run();
    return J({ ok: true, id, hidden: b.hidden ? 1 : 0 });
  }

  // عدّاد مجهول: ما نحفظ أي بيانات شخصية، بس رقم عشوائي للجهاز وأسماء الأحداث
  if (p === "/api/ev") {
    const v = clip(b.v, 40);
    if (!/^[a-z0-9-]{8,40}$/.test(v)) return J({ error: "bad" }, 400);
    const ks = (Array.isArray(b.e) ? b.e : []).slice(0, 40).map((k) => clip(k, 48)).filter((k) => EVK.test(k));
    const d = day(), cnt = {};
    ks.forEach((k) => (cnt[k] = Math.min(60, (cnt[k] || 0) + 1)));
    const st = [env.DB.prepare("INSERT OR IGNORE INTO vis (day, v) VALUES (?, ?)").bind(d, v)];
    const s = clip(b.s, 40), t = Math.floor(Number(b.t));
    if (/^[a-z0-9-]{8,40}$/.test(s) && t >= 0) {
      const now = Date.now(), secs = Math.min(4 * 3600, t);
      st.push(env.DB.prepare("INSERT INTO ses (id, v, day, start, last, secs) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT (id) DO UPDATE SET last = excluded.last, secs = MAX(ses.secs, excluded.secs) WHERE ses.v = excluded.v").bind(s, v, d, now, now, secs));
    }
    for (const [k, n] of Object.entries(cnt)) st.push(env.DB.prepare("INSERT INTO ev (day, k, n) VALUES (?, ?, ?) ON CONFLICT (day, k) DO UPDATE SET n = n + excluded.n").bind(d, k, n));
    await env.DB.batch(st);
    return J({ ok: true });
  }

  if (p === "/api/register") {
    const name = cleanName(b.name), phone = cleanPhone(b.phone);
    if (!name) return J({ error: "BAD_NAME" }, 400);
    if (!phone) return J({ error: "BAD_PHONE" }, 400);
    const old = await env.DB.prepare("SELECT * FROM players WHERE phone=?").bind(phone).first();
    if (old) {
      // نفس الرقم ونفس الاسم = نفس الطالب رجع من جهاز ثاني
      if (old.name.toLowerCase() === name.toLowerCase()) return J({ ok: true, back: true, token: old.token, name: old.name, coins: old.coins });
      return J({ error: "PHONE_TAKEN" }, 409);
    }
    // كوينز جمعها الطالب قبل ما يسجّل (التسجيل اختياري)، بحد أعلى 500
    const start = Math.min(500, Math.max(0, Math.floor(Number(b.coins) || 0)));
    const token = crypto.randomUUID(), t = Date.now();
    await env.DB.prepare("INSERT INTO players (token, name, phone, coins, created, updated) VALUES (?,?,?,?,?,?)").bind(token, name, phone, start, t, t).run();
    return J({ ok: true, token, name, coins: start });
  }

  if (p === "/api/coins") {
    const me = await byToken(env, b.token);
    if (!me) return J({ error: "NO_PLAYER" }, 404);
    const want = Math.max(0, Math.floor(Number(b.coins) || 0)), now = Date.now();
    // ما تنقص أبداً، والزيادة لها حد حسب الوقت (15 كل 3 ثواني) عشان يصعب الغش
    const max = me.coins + 15 * (1 + Math.floor((now - me.updated) / 3000));
    const coins = Math.max(me.coins, Math.min(want, max));
    if (coins !== me.coins) await env.DB.prepare("UPDATE players SET coins=?, updated=? WHERE id=?").bind(coins, now, me.id).run();
    return J({ ok: true, coins });
  }

  if (p === "/api/rename") {
    const name = cleanName(b.name);
    if (!name) return J({ error: "BAD_NAME" }, 400);
    const me = await byToken(env, b.token);
    if (!me) return J({ error: "NO_PLAYER" }, 404);
    await env.DB.prepare("UPDATE players SET name=? WHERE id=?").bind(name, me.id).run();
    return J({ ok: true, name });
  }
  return J({ error: "not_found" }, 404);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname.startsWith("/api/")) {
      try { return await api(request, env, url); } catch (e) { return J({ error: "server" }, 500); }
    }
    return env.ASSETS.fetch(request);
  },
};
