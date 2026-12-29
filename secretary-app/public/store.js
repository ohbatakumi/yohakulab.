// Data layer: Supabase sign-in and one table (yl_desk_items) that only its owner can read.
window.yl = (() => {
  const $ = i => document.getElementById(i), T = "yl_desk_items", KEY = "yl-publishable-key";
  let sb, rows = new Map(), subs = [], cb, user = null, loading = null;
  const mem = { get: () => { try { return localStorage.getItem(KEY) || "" } catch { return "" } }, set: v => { try { localStorage.setItem(KEY, v) } catch {} } };
  const say = m => { $("l-msg").textContent = m };
  const must = r => { if (r.error) throw r.error; return r.data };
  const snap = c => ({ docs: [...rows.values()].filter(r => r.c === c).map(r => ({ id: r.id, data: () => r.data })) });
  const tell = c => subs.forEach(s => (!c || s.c === c) && s.f(snap(s.c)));
  async function load() {
    if (loading) return loading;
    return loading = (async () => {
      const next = new Map();
      for (let i = 0; ; i += 1000) {
        const d = must(await sb.from(T).select("c,id,data").order("c").order("id").range(i, i + 999));
        d.forEach(r => next.set(r.c + "/" + r.id, r));
        if (d.length < 1000) break;
      }
      rows = next; tell();
    })().finally(() => { loading = null });
  }
  const db = {
    collection: c => ({ onSnapshot(f) { subs.push({ c, f }); f(snap(c)) } }),
    doc: path => {
      const i = path.indexOf("/"), c = path.slice(0, i), id = path.slice(i + 1);
      const put = data => { rows.set(path, { c, id, data }); tell(c) };
      return {
        async set(data) { must(await sb.from(T).upsert({ owner: user.id, c, id, data, updated_at: new Date().toISOString() })); put(data) },
        async update(patch) { const d = must(await sb.rpc("yl_desk_merge", { p_c: c, p_id: id, p_patch: patch })); if (!d) throw new Error("missing"); put(d) },
        async delete() { must(await sb.from(T).delete().match({ c, id })); rows.delete(path); tell(c) }
      };
    }
  };
  async function enter(u) {
    if (user && u && user.id === u.id) return;
    if (user && !u) return location.reload(); // drops everything on screen
    user = u; subs = []; rows = new Map();
    if (!u) { cb(null); return }
    try { await load(); cb(db); say("") }
    catch (e) { user = null; say("ログインはできましたが、データを読めませんでした。Supabaseの設定文が実行済みか確かめてください。") }
  }
  function connect(key) {
    sb = supabase.createClient(YL_CONFIG.url, key, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false } });
    sb.auth.onAuthStateChange((e, s) => { if (e === "SIGNED_OUT") setTimeout(() => enter(null)); else if (s) setTimeout(() => enter(s.user)) });
  }
  const pull = () => { if (user && document.visibilityState === "visible" && !document.querySelector("dialog[open]")) load().catch(() => {}) };
  document.addEventListener("visibilitychange", pull); setInterval(pull, 60000);
  return {
    out: () => sb?.auth.signOut({ scope: "local" }),
    start(f) {
      cb = f;
      const k = YL_CONFIG.key || mem.get();
      if (k) connect(k); else $("l-keyw").hidden = false;
      $("lf").onsubmit = async e => {
        e.preventDefault(); const b = $("l-go"); if (b.disabled) return;
        if (!sb) {
          const v = $("l-key").value.trim();
          if (!/^(sb_publishable_|eyJ)/.test(v)) return say("公開キーを入れてください。sb_secret_ から始まるキーは使いません。");
          connect(v);
        }
        b.disabled = true; say("確かめています。");
        const typed = $("l-key").value.trim();
        const { error } = await sb.auth.signInWithPassword({ email: $("l-mail").value.trim(), password: $("l-pass").value });
        b.disabled = false; $("l-pass").value = "";
        if (error) {
          say(error.code === "invalid_credentials" ? "メールかパスワードが違います。" : /api key/i.test(error.message) ? "公開キーが違うようです。" : "つながりませんでした。通信を確かめて、もう一度お試しください。");
          if (!YL_CONFIG.key && !mem.get()) sb = null;
        } else if (typed) mem.set(typed);
      };
      if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(() => {});
    }
  };
})();
