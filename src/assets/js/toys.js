// Devrim Daşkıran — sayfadaki oynanabilir sahneler (bağımlılık yok, canvas 2D)
// Her sahne: data-toy="ad" taşıyan bir bölüm + içindeki <canvas>. Kontroller .toy-ui içine eklenir.
// Sahneler yalnızca ekranda görünürken çalışır. "Hareketi azalt" ayarında kendiliğinden oynamaz.
(() => {
  "use strict";
  const REDUCED = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const INK = "#14181a";
  const FONT = "Archivo, system-ui, sans-serif";
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = (rate, dt) => 1 - Math.exp(-rate * dt);
  const mix = (a, b, t) => "rgb(" + a.map((v, i) => Math.round(lerp(v, b[i], clamp(t)))).join(",") + ")";
  const TAU = Math.PI * 2;

  const el = (tag, props = {}, ...kids) => {
    const n = Object.assign(document.createElement(tag), props);
    n.append(...kids);
    return n;
  };
  const button = (label, onclick) => el("button", { type: "button", className: "toy-btn", textContent: label, onclick });
  const slider = (label, min, max, value, oninput) => {
    const out = el("output");
    const input = el("input", { type: "range", min, max, step: 1, value });
    input.addEventListener("input", () => oninput(+input.value));
    const node = el("label", { className: "toy-slider" }, el("span", {}, label, " ", out), input);
    return { node, input, set: (v, text) => { if (document.activeElement !== input || !input.matches(":active")) input.value = v; out.textContent = text; } };
  };

  const line = (c, pts, w, color, cap = "round") => {
    c.beginPath();
    pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.lineWidth = w; c.strokeStyle = color; c.lineCap = cap; c.lineJoin = "round"; c.stroke();
  };
  const disc = (c, x, y, r, color) => { c.beginPath(); c.arc(x, y, Math.max(0, r), 0, TAU); c.fillStyle = color; c.fill(); };
  const box = (c, x, y, w, h, r, color) => { c.beginPath(); c.roundRect(x, y, w, h, r); c.fillStyle = color; c.fill(); };
  const label = (c, text, x, y, size, color, align = "center", weight = 700) => {
    c.font = `${weight} ${size}px ${FONT}`; c.textAlign = align; c.textBaseline = "alphabetic"; c.fillStyle = color; c.fillText(text, x, y);
  };

  // ------------------------------------------------------------------
  // Ortak çalıştırıcı
  // ------------------------------------------------------------------
  function mount(root, make) {
    const canvas = root.querySelector("canvas");
    const c = canvas.getContext("2d");
    const ptr = { x: 0, y: 0, inside: false, moved: 0, touch: false };
    const env = { root, canvas, ptr, W: 0, H: 0, ui: root.querySelector(".toy-ui"), scene: 0, say: () => {}, wake: () => {} };
    if (env.ui) {
      const live = el("p", { className: "toy-say" });
      live.setAttribute("role", "status");
      let last = "";
      env.say = (t) => { if (t !== last) live.textContent = last = t; };
      env.controls = (...nodes) => env.ui.append(el("div", { className: "toy-controls" }, ...nodes), live);
    }
    const toy = make(env);

    let raf = 0, prev = 0, visible = false, until = 0;
    const frame = (now) => {
      raf = 0;
      const dt = Math.min(0.05, (now - prev) / 1000 || 0.016);
      prev = now;
      c.clearRect(0, 0, env.W, env.H);
      toy.draw(c, env.W, env.H, dt);
      if (visible && (!REDUCED || now < until)) raf = requestAnimationFrame(frame);
    };
    const start = () => { if (!raf && visible) { prev = performance.now(); raf = requestAnimationFrame(frame); } };
    env.wake = () => { until = performance.now() + 2500; start(); };

    const resize = () => {
      const r = canvas.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const d = Math.min(2, devicePixelRatio || 1);
      env.W = r.width; env.H = r.height;
      canvas.width = Math.round(r.width * d); canvas.height = Math.round(r.height * d);
      c.setTransform(d, 0, 0, d, 0, 0);
      env.scene = parseFloat(getComputedStyle(root).getPropertyValue("--scene")) || r.height;
      if (toy.resize) toy.resize(env.W, env.H);
      env.wake();
    };
    new ResizeObserver(resize).observe(canvas);
    resize();

    const at = (e) => {
      const r = canvas.getBoundingClientRect();
      ptr.x = e.clientX - r.left; ptr.y = e.clientY - r.top;
      ptr.inside = ptr.x >= 0 && ptr.y >= 0 && ptr.x <= r.width && ptr.y <= r.height;
      ptr.moved = performance.now(); ptr.touch = e.pointerType === "touch";
    };
    root.addEventListener("pointermove", (e) => { at(e); env.wake(); });
    root.addEventListener("pointerleave", () => { ptr.inside = false; });
    root.addEventListener("click", (e) => {
      if (e.target.closest("a, button, input, label, textarea")) return;
      at(e);
      if (ptr.inside && toy.click) toy.click(ptr.x, ptr.y);
      env.wake();
    });
    // Oynandı bilgisi: ziyaretçi sahneye ilk dokunduğunda bir kez sayılır (kişisel veri yok)
    let played = false;
    const count = (e) => {
      if (played || e.target.closest("a")) return;
      played = true;
      const name = { lidar: "Açılış LiDAR", bins: "Çöp konteyneri", dog: "Robotik köpek", sera: "Akıllı sera", dert: "DERT", gunes: "Güneş paneli", damla: "Damla Damla", lumivane: "Lumivane", kaydir: "Kaç Kaydırdın" }[root.dataset.toy] || root.dataset.toy;
      window.goatcounter?.count?.({ path: "oynandi-" + root.dataset.toy, title: "Oynandı: " + name, event: true });
    };
    root.addEventListener("click", count);
    root.addEventListener("input", count);
    if (env.ui) env.ui.addEventListener("input", env.wake);
    if (env.ui) env.ui.addEventListener("click", env.wake);

    new IntersectionObserver((en) => { visible = en[en.length - 1].isIntersecting; if (visible) env.wake(); }, { rootMargin: "80px" }).observe(canvas);
    return env;
  }

  // ------------------------------------------------------------------
  // 1) LiDAR: robot gezer, lazer değdiği yeri haritaya işler, isim ortaya çıkar
  // ------------------------------------------------------------------
  function lidar(env) {
    const CELL = innerWidth < 760 ? 2 : 3;
    const map = document.createElement("canvas");
    const m = map.getContext("2d");
    const h1 = env.root.querySelector("h1");
    let gw = 0, gh = 0, solid, name, seen, img, total = 1, count = 0;
    let grow = 0, spin = 0, rays = [], born = 0, clock = 0;
    let nw = 0, nh = 0, open, field, goal = -1, plan = 0;
    const small = innerWidth < 760, NAV = small ? 7 : 10, size = small ? 0.6 : 1;
    const bot = { x: 0, y: 0, a: 0, r: 20 * size };
    const manual = () => env.ptr.inside && performance.now() - env.ptr.moved < 4000;

    const wallAt = (x, y) => {
      const i = Math.floor(x / CELL), j = Math.floor(y / CELL);
      return i < 0 || j < 0 || i >= gw || j >= gh || solid[j * gw + i];
    };
    const blocked = (x, y) => {
      for (let k = 0; k < 10; k++) if (wallAt(x + Math.cos((k / 10) * TAU) * bot.r, y + Math.sin((k / 10) * TAU) * bot.r)) return true;
      return false;
    };
    const paint = (k, r, g, b) => { const p = k * 4; img.data[p] = r; img.data[p + 1] = g; img.data[p + 2] = b; img.data[p + 3] = 255; };

    // --- Yol bulma: hedeften geriye doğru mesafe alanı (engellerin çevresinden dolaşır)
    const center = (k) => [((k % nw) + 0.5) * NAV, (Math.floor(k / nw) + 0.5) * NAV];
    const cellOf = (x, y) => clamp(Math.floor(y / NAV), 0, nh - 1) * nw + clamp(Math.floor(x / NAV), 0, nw - 1);
    const nearestOpen = (x, y) => {
      let best = -1, bd = 1e9;
      for (let k = 0; k < open.length; k++) if (open[k]) { const [a, b] = center(k), d = (a - x) ** 2 + (b - y) ** 2; if (d < bd) { bd = d; best = k; } }
      return best;
    };
    function flood(from, stop) {
      const f = new Int32Array(nw * nh).fill(-1), q = [from]; f[from] = 0;
      for (let i = 0; i < q.length; i++) {
        const k = q[i]; if (stop && stop(k)) return k;
        const x = k % nw;
        for (const n of [x > 0 ? k - 1 : -1, x < nw - 1 ? k + 1 : -1, k - nw, k + nw]) if (n >= 0 && n < f.length && open[n] && f[n] < 0) { f[n] = f[k] + 1; q.push(n); }
      }
      return stop ? -1 : f;
    }
    const setGoal = (k) => { if (k !== goal) { goal = k; field = flood(k); } };
    const unknown = (k) => { const [x, y] = center(k); return !seen[Math.floor(y / CELL) * gw + Math.floor(x / CELL)]; };
    // Keşif: haritada henüz görülmemiş en yakın yer; her yer görüldüyse rastgele gezinti
    function explore() {
      const here = nearestOpen(bot.x, bot.y);
      let k = flood(here, unknown);
      if (k < 0) { const f = flood(here), ok = [...f.keys()].filter((i) => f[i] > 12); k = ok.length ? ok[(Math.random() * ok.length) | 0] : here; }
      setGoal(k);
    }
    function next() {
      const here = open[cellOf(bot.x, bot.y)] ? cellOf(bot.x, bot.y) : nearestOpen(bot.x, bot.y);
      let k = here;
      for (let i = 0; i < 3; i++) {
        const x = k % nw; let b = k;
        for (const n of [x > 0 ? k - 1 : k, x < nw - 1 ? k + 1 : k, k - nw, k + nw]) if (field[n] >= 0 && (field[b] < 0 || field[n] < field[b])) b = n;
        k = b;
      }
      return center(k);
    }
    let start = [0, 0];

    function reset() {
      seen = new Uint8Array(gw * gh); count = 0;
      img = m.createImageData(gw, gh);
      goal = -1; born = performance.now(); [bot.x, bot.y] = start;
      if (REDUCED) for (let k = 0; k < seen.length; k++) { seen[k] = 2; paint(k, ...(name[k] ? [20, 24, 26] : [255, 255, 255])); }
    }

    function resize(W, H) {
      gw = Math.ceil(W / CELL); gh = Math.ceil(H / CELL);
      map.width = gw; map.height = gh;
      // Duvarlar: sayfadaki gerçek başlığın harfleri + bilgi kutusu
      const t = document.createElement("canvas"); t.width = gw; t.height = gh;
      const x = t.getContext("2d", { willReadFrequently: true });
      x.scale(1 / CELL, 1 / CELL);
      const o = env.canvas.getBoundingClientRect();
      const cs = getComputedStyle(h1);
      x.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
      if ("fontStretch" in x) x.fontStretch = "expanded";
      if ("letterSpacing" in x) x.letterSpacing = cs.letterSpacing;
      x.textBaseline = "alphabetic";
      const lines = [...h1.children].map((s) => {
        const r = s.getBoundingClientRect();
        const mt = x.measureText(s.textContent);
        const sx = r.width / mt.width;
        const base = r.top - o.top + (r.height + mt.fontBoundingBoxAscent - mt.fontBoundingBoxDescent) / 2;
        x.save(); x.translate(r.left - o.left, base); x.scale(sx, 1); x.fillText(s.textContent, 0, 0); x.restore();
        return { l: r.left - o.left, r: r.right - o.left, t: r.top - o.top, b: r.bottom - o.top };
      });
      const d = x.getImageData(0, 0, gw, gh).data;
      name = new Uint8Array(gw * gh); solid = new Uint8Array(gw * gh); total = 0;
      for (let k = 0; k < name.length; k++) if (d[k * 4 + 3] > 110) { name[k] = solid[k] = 1; }
      env.root.querySelectorAll("[data-wall]").forEach((n) => {
        const r = n.getBoundingClientRect();
        const i0 = Math.max(0, Math.floor((r.left - o.left) / CELL)), i1 = Math.min(gw, Math.ceil((r.right - o.left) / CELL));
        const j0 = Math.max(0, Math.floor((r.top - o.top) / CELL)), j1 = Math.min(gh, Math.ceil((r.bottom - o.top) / CELL));
        for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) solid[j * gw + i] = 1;
      });
      // Odanın dış duvarı
      for (let i = 0; i < gw; i++) solid[i] = solid[(gh - 1) * gw + i] = 1;
      for (let j = 0; j < gh; j++) solid[j * gw] = solid[j * gw + gw - 1] = 1;
      for (let k = 0; k < solid.length; k++) if (!solid[k]) total++;
      nw = Math.floor(W / NAV); nh = Math.floor(H / NAV); open = new Uint8Array(nw * nh);
      for (let k = 0; k < open.length; k++) open[k] = blocked(...center(k)) ? 0 : 1;
      start = center(nearestOpen(W * 0.36, lines[0].t * 0.5));
      reset();
      env.root.classList.add("mapped");
    }

    function scan() {
      const N = 170; rays = [];
      for (let n = 0; n < N; n++) {
        const a = spin + (n / N) * TAU, dx = Math.cos(a) * CELL * 0.8, dy = Math.sin(a) * CELL * 0.8;
        let x = bot.x, y = bot.y;
        for (let s = 0; s < 1200; s++) {
          x += dx; y += dy;
          const i = Math.floor(x / CELL), j = Math.floor(y / CELL);
          if (i < 0 || j < 0 || i >= gw || j >= gh) break;
          const k = j * gw + i;
          if (solid[k]) {
            if (!seen[k]) { seen[k] = 2; paint(k, 20, 24, 26); }
            rays.push([x, y]);
            break;
          }
          if (!seen[k]) { seen[k] = 1; count++; paint(k, 255, 255, 255); }
        }
      }
      spin += 0.019;
    }
    // Lazerin gördüğü kenardan içeri doğru harfi doldurur
    function fill() {
      const add = [];
      for (let j = 1; j < gh - 1; j++) for (let i = 1; i < gw - 1; i++) {
        const k = j * gw + i;
        if (name[k] && !seen[k] && (seen[k - 1] === 2 || seen[k + 1] === 2 || seen[k - gw] === 2 || seen[k + gw] === 2)) add.push(k);
      }
      for (const k of add) { seen[k] = 2; paint(k, 20, 24, 26); }
    }

    env.root.querySelector("[data-rescan]")?.addEventListener("click", () => { reset(); env.wake(); });
    const pct = env.root.querySelector("[data-mapped]");
    let shown = -1;

    return {
      resize,
      click() { env.ptr.moved = performance.now() + (env.ptr.touch ? 3000 : 0); },
      draw(c, W, H) {
        // Yavaş cihazda kare atlansa bile robot aynı hızda ilerler
        const now = performance.now(), real = clamp((now - clock) / 1000, 0.008, 0.3), steps = Math.ceil(real / 0.034), dt = real / steps;
        clock = now;
        if (!REDUCED) for (let q = 0; q < steps; q++) {
          plan -= dt;
          if (manual()) { if (plan < 0) { plan = 0.08; setGoal(nearestOpen(env.ptr.x, env.ptr.y)); } }
          else if (goal < 0 || field[cellOf(bot.x, bot.y)] === 0 || (plan < 0 && (plan = 0.5) && count / total < 0.97 && !unknown(goal))) explore();
          const [tx, ty] = next(), dist = Math.hypot(tx - bot.x, ty - bot.y);
          if (dist > 2) {
            const want = Math.atan2(ty - bot.y, tx - bot.x);
            bot.a += Math.atan2(Math.sin(want - bot.a), Math.cos(want - bot.a)) * ease(9, dt);
            const v = Math.min(dist * 9, (manual() ? 460 : 250) * size) * dt;
            bot.x += Math.cos(want) * v; bot.y += Math.sin(want) * v;
          }
        }
        if (!REDUCED) {
          for (let q = 0; q < Math.min(4, steps); q++) scan();
          grow += real;
          for (let q = 0; q < 8 && grow > 0.028; q++, grow -= 0.028) fill();
          // Güvence: 4 saniye sonra ismin kalan parçaları da belirir
          if (now - born > 4000) for (let q = 0; q < 60 * steps; q++) { const k = (Math.random() * name.length) | 0; if (name[k] && !seen[k]) { seen[k] = 2; paint(k, 20, 24, 26); } }
        }
        m.putImageData(img, 0, 0);
        c.imageSmoothingEnabled = false;
        c.drawImage(map, 0, 0, gw * CELL, gh * CELL);
        // lazer
        c.strokeStyle = "rgba(226,36,44,.16)"; c.lineWidth = 1; c.beginPath();
        for (let i = 0; i < rays.length; i += 3) { c.moveTo(bot.x, bot.y); c.lineTo(...rays[i]); }
        c.stroke();
        c.fillStyle = "#e2242c";
        for (const [x, y] of rays) c.fillRect(x - 1.5, y - 1.5, 3, 3);
        // robot (üstten): yeşil plaka, sarı jantlı tekerlekler, siyah LiDAR
        c.save(); c.translate(bot.x, bot.y); c.scale(size, size); c.rotate(bot.a);
        box(c, -8, -21, 17, 6, 2, "#f2c417"); box(c, -8, 15, 17, 6, 2, "#f2c417");
        c.strokeStyle = INK; c.lineWidth = 2; c.strokeRect(-8, -21, 17, 6); c.strokeRect(-8, 15, 17, 6);
        box(c, -20, -15, 40, 30, 4, "#12905a");
        disc(c, 3, 0, 10, INK); c.rotate(spin * 40 - bot.a); box(c, 0, -1.5, 8, 3, 1, "#e2242c");
        c.restore();
        const p = REDUCED ? 100 : Math.min(100, Math.round((count / total) * 104));
        if (pct && p !== shown) pct.textContent = shown = p;
      },
    };
  }

  // ------------------------------------------------------------------
  // 2) Akıllı çöp kutusu: ultrasonik ölçüm + mesh ağ
  // ------------------------------------------------------------------
  function bins(env) {
    const B = [0.18, 0.52, 0.76].map((f, i) => ({ f, shown: f, id: "TB-" + (i + 1), on: true, wave: i * 0.4 }));
    let trash = [], packets = [], tick = 0, geo;
    const colors = ["#e2242c", "#1f6fd1", "#ffffff", "#12905a"];
    const layout = (W, H) => {
      const w = Math.min(130, W * 0.25), h = Math.min(210, H * 0.44), gap = (W - w * 3) / 4, y = H - h - 26;
      return { w, h, y, bx: W / 2, by: Math.max(34, H * 0.1), x: (i) => gap + i * (w + gap) };
    };
    const drop = (i) => {
      const g = geo || layout(env.W, env.H);
      if (B[i].f >= 1) return env.say(`${B[i].id} ağzına kadar dolu, artık almıyor. Boşaltman lazım.`);
      trash.push({ i, x: g.x(i) + g.w * (0.3 + Math.random() * 0.4), y: g.by + 40, v: 0, r: Math.random() * 3, c: colors[(Math.random() * 4) | 0], s: 9 + Math.random() * 6 });
    };
    const off = button("TB-2'yi kapat", () => {
      B[1].on = !B[1].on;
      off.textContent = B[1].on ? "TB-2'yi kapat" : "TB-2'yi aç";
      env.say(B[1].on ? "TB-2 geri geldi, ağ eski yoluna döndü." : "TB-2 sustu. TB-3 mesajını artık TB-1 üzerinden yolluyor.");
    });
    env.controls(
      button("Çöp at", () => drop(B.reduce((a, b, i) => (b.f < B[a].f ? i : a), 0))),
      off,
      button("Boşalt", () => { B.forEach((b) => (b.f = 0.04)); env.say("Kutular boş."); }),
    );
    env.say("Bir kutuya tıkla ve doldur.");
    const send = () => {
      const g = geo; if (!g) return;
      const top = (i) => [g.x(i) + g.w / 2, g.y - 30], hub = [g.bx, g.by];
      const routes = [[top(0), hub], B[1].on ? [top(1), hub] : null, B[1].on ? [top(2), top(1), hub] : [top(2), top(0), hub]];
      routes.forEach((r, i) => r && packets.push({ r, t: -i * 0.25, full: B[i].f >= 0.9 }));
    };
    return {
      click(x, y) { const g = geo; for (let i = 0; i < 3; i++) if (x > g.x(i) - 16 && x < g.x(i) + g.w + 16) return drop(i); },
      draw(c, W, H, dt) {
        const g = (geo = layout(W, H));
        if ((tick += dt) > 1.6) { tick = 0; send(); }
        const top = (i) => [g.x(i) + g.w / 2, g.y - 30], hub = [g.bx, g.by];
        // ağ bağlantıları
        c.setLineDash([2, 8]);
        const L = B[1].on ? [[top(0), hub], [top(1), hub], [top(2), top(1)]] : [[top(0), hub], [top(2), top(0)]];
        L.forEach((s) => line(c, s, 3, INK));
        c.setLineDash([]);
        packets = packets.filter((p) => {
          p.t += dt * 1.4; if (p.t < 0) return true;
          const s = Math.floor(p.t); if (s >= p.r.length - 1) return false;
          const f = p.t - s, a = p.r[s], b = p.r[s + 1];
          disc(c, lerp(a[0], b[0], f), lerp(a[1], b[1], f), 7, p.full ? "#e2242c" : INK);
          return true;
        });
        box(c, g.bx - 46, g.by - 20, 92, 34, 6, INK); label(c, "Köprü", g.bx, g.by + 3, 15, "#fff");
        B.forEach((b, i) => {
          b.shown = lerp(b.shown, b.f, ease(6, dt)); b.wave = (b.wave + dt * 0.9) % 1;
          const x = g.x(i), { w, h, y } = g, full = b.f >= 0.9, iy = y + 12, ih = h - 20;
          box(c, x, y, w, h, [4, 4, 14, 14], "#fff");
          c.save(); c.beginPath(); c.roundRect(x + 7, iy, w - 14, ih, 8); c.clip();
          const lv = iy + ih * (1 - b.shown);
          c.fillStyle = full ? "#e2242c" : "#12905a"; c.fillRect(x, lv, w, ih);
          if (b.on) for (let k = 0; k < 3; k++) { // ultrasonik dalga
            const wy = iy + ((b.wave + k / 3) % 1) * (lv - iy);
            c.globalAlpha = 0.5; c.beginPath(); c.arc(x + w / 2, wy - 16, 20, 0.25 * Math.PI, 0.75 * Math.PI); c.lineWidth = 2.5; c.strokeStyle = INK; c.stroke(); c.globalAlpha = 1;
          }
          c.restore();
          label(c, "%" + Math.round(Math.min(1, b.shown) * 100), x + w / 2, y + h - 20, Math.min(28, w * 0.24), b.shown > 0.22 ? "#fff" : INK, "center", 800);
          box(c, x - 7, y - 10, w + 14, 16, 5, INK); line(c, [[x + w / 2, y - 10], [x + w / 2, y - 26]], 4, INK);
          disc(c, x + w / 2, y - 30, 7, !b.on ? "#8b7a3d" : full ? "#e2242c" : "#12905a");
          label(c, b.on ? b.id : b.id + " kapalı", x + w / 2, y + h + 18, 14, INK);
        });
        trash = trash.filter((t) => {
          t.v += 1500 * dt; t.y += t.v * dt; t.r += dt * 5;
          c.save(); c.translate(t.x, t.y); c.rotate(t.r); box(c, -t.s, -t.s * 0.8, t.s * 2, t.s * 1.6, 3, t.c); c.lineWidth = 2; c.strokeStyle = INK; c.stroke(); c.restore();
          if (t.y < g.y + g.h * (1 - B[t.i].shown)) return true;
          const b = B[t.i], was = b.f; b.f = Math.min(1, b.f + 0.13);
          if (was < 0.9 && b.f >= 0.9) env.say(`${b.id} doldu, köprüye "gelin alın" dedi.`);
          else if (b.f < 0.9) env.say(`${b.id}: yüzde ${Math.round(b.f * 100)} dolu.`);
          return false;
        });
      },
    };
  }

  // ------------------------------------------------------------------
  // 3) Robot köpek: iki eklemli bacaklar, ters kinematik
  // ------------------------------------------------------------------
  function dog(env) {
    let x = null, dir = 1, v = 0, phase = 0, pose = "yuru", poseT = 0, sit = 0, paw = 0, hop = 0, hv = 0, idleX = 0.7, idleT = 0;
    const setPose = (p, t) => { pose = p; poseT = t; };
    env.controls(
      button("Otur", () => { setPose("otur", 4); env.say("Oturdu. Servo sesi hayal et: bzzt."); }),
      button("Pati ver", () => { setPose("pati", 4); env.say("Pati: servo 1 ve 2, 45 derece."); }),
      button("Zıpla", () => { if (hop === 0) hv = 560; env.say("Gerçeği bu kadar zıplayamıyor, itiraf edeyim."); }),
    );
    env.say(matchMedia("(hover: none)").matches ? "Zemine dokun, oraya yürüsün." : "Fareni gezdir, peşinden gelsin.");
    const L1 = 62, L2 = 66;
    function leg(c, hx, hy, fx, fy, far) {
      let dx = fx - hx, dy = fy - hy, d = Math.min(Math.hypot(dx, dy), L1 + L2 - 1);
      const base = Math.atan2(dy, dx), k = Math.acos(clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1));
      const kx = hx + Math.cos(base + k) * L1, ky = hy + Math.sin(base + k) * L1;
      const ex = hx + Math.cos(base) * d, ey = hy + Math.sin(base) * d;
      const body = far ? "#cfc9c2" : "#fff";
      const seg = (w, col) => {
        c.strokeStyle = col; c.lineCap = c.lineJoin = "round";
        c.lineWidth = w + 6; c.beginPath(); c.moveTo(hx, hy); c.lineTo(kx, ky); c.stroke();
        c.lineWidth = w; c.beginPath(); c.moveTo(kx, ky); c.quadraticCurveTo((kx + ex) / 2 - 9, (ky + ey) / 2 + 4, ex, ey - 6); c.stroke();
      };
      seg(21, INK); disc(c, ex, ey - 9, 13, INK); disc(c, hx, hy, 26, INK);
      seg(14, body); disc(c, ex, ey - 9, 9, body); disc(c, hx, hy, 22, body);
      box(c, kx - 10, ky - 7, 20, 14, 3, "#2b57c9"); disc(c, kx, ky, 3.5, "#fff"); disc(c, hx, hy, 6, INK); disc(c, hx, hy, 2.5, "#fff");
    }
    return {
      click(px) { idleX = 0.5; env.ptr.moved = performance.now(); },
      draw(c, W, H, dt) {
        const S = clamp(Math.min(W / 700, env.scene / 260), 0.72, 1.7), ground = H - 40 * S;
        if (x === null) x = W * 0.75;
        if ((poseT -= dt) < 0) pose = "yuru";
        idleT += dt;
        if (idleT > 5) { idleT = 0; idleX = Math.random(); }
        const active = env.ptr.inside && performance.now() - env.ptr.moved < 3500;
        const lo = W > 860 ? W * 0.5 + 120 * S : 130 * S, hi = W - 175 * S;
        const target = clamp(active ? env.ptr.x : lerp(lo, hi, idleX), Math.min(lo, hi), hi);
        const far = target - x;
        const want = pose === "yuru" && Math.abs(far) > 26 ? clamp(far * 2, -260, 260) * S : 0;
        v = lerp(v, want, ease(5, dt)); x += v * dt;
        if (Math.abs(v) > 12) dir = lerp(dir, Math.sign(v), ease(10, dt));
        phase = (phase + (Math.abs(v) * dt) / (150 * S)) % 1;
        sit = lerp(sit, pose === "otur" ? 1 : 0, ease(6, dt)); paw = lerp(paw, pose === "pati" ? 1 : 0, ease(6, dt));
        if (hv || hop) { hop += hv * dt; hv -= 1700 * dt; if (hop <= 0) { hop = 0; hv = 0; } }
        const t = performance.now() / 1000, move = clamp(Math.abs(v) / (90 * S));

        // zemin: mezura gibi çizgiler
        c.fillStyle = INK; c.fillRect(0, ground, W, H - ground);
        for (let i = 0, gx = 0; gx < W; i++, gx += 22 * S) { c.fillStyle = "#ff7a3d"; c.fillRect(gx, ground + 7, 3, i % 5 ? 7 * S : 15 * S); }

        c.save(); c.translate(x, ground - hop * S); c.scale(S * (Math.abs(dir) < 0.15 ? 0.15 * Math.sign(dir || 1) : dir), S);
        const hR = -104 + sit * 40 + Math.sin(t * 2) * 1.5, hF = -106 - sit * 6 + Math.sin(phase * TAU * 2) * 3 * move + Math.sin(t * 2) * 1.5;
        const foot = (home, off) => {
          const p = (phase + off) % 1, st = 34 * move;
          return p < 0.55 ? [home + lerp(st, -st, p / 0.55), 0] : [home + lerp(-st, st, (p - 0.55) / 0.45), -Math.sin(((p - 0.55) / 0.45) * Math.PI) * 30 * move];
        };
        const tuck = Math.min(26, hop * 0.3);
        const F = (home, off) => { const f = foot(home, off); return [f[0], f[1] - tuck]; };
        const rx = -84, fx = 84;
        leg(c, rx + 14, hR, ...F(rx + 26 + sit * 52, 0.5), true); leg(c, fx + 8, hF, ...F(fx + 20, 0), true);
        // gövde
        c.save(); c.translate(0, (hR + hF) / 2 - 6); c.rotate(Math.atan2(hF - hR, fx - rx));
        const wires = [["#e2242c", 0], ["#1f6fd1", 10], ["#f2c417", 20], ["#12905a", 30]];
        wires.forEach(([col, o]) => { c.beginPath(); c.moveTo(-46 + o, -30); c.bezierCurveTo(-60 + o, -72 - o * 0.6, 26 + o, -74 + o * 0.4, 30 + o * 0.8, -30); c.lineWidth = 4; c.strokeStyle = col; c.stroke(); });
        box(c, -56, -40, 78, 16, 3, "#1d3f8f"); for (let i = 0; i < 8; i++) box(c, -51 + i * 9, -38, 5, 10, 1, "#f2c417");
        box(c, -96, -29, 192, 50, 12, INK); box(c, -92, -25, 184, 42, 9, "#fff");
        box(c, 34, -18, 46, 13, 6, "#f2c417"); box(c, 34, -2, 46, 13, 6, "#f2c417");
        disc(c, -76, -4, 5, Math.sin(t * 5) > 0 ? "#12905a" : "#bcd8c9"); c.save(); c.translate(-34, 4); c.scale(Math.sign(dir) || 1, 1); label(c, "DD-01", 0, 0, 17, INK, "center", 800); c.restore();
        c.restore();
        const pf = F(fx + 14, 0.5), wave = Math.sin(t * 7) * 10;
        leg(c, rx, hR, ...F(rx + 10 + sit * 52, 0), false);
        leg(c, fx, hF, lerp(pf[0], fx + 92, paw), lerp(pf[1], -108 + wave, paw), false);
        c.restore();
      },
    };
  }

  // ------------------------------------------------------------------
  // 4) Akıllı sera: sıcaklık ve nemi kendi dengeler
  // ------------------------------------------------------------------
  function sera(env) {
    let temp = 24, hum = 63, fan = false, pump = false, spin = 0, sp = 0, health = 1, drops = [], msg = "";
    const sT = slider("Sıcaklık", 5, 45, temp, (v) => (temp = v));
    const sH = slider("Nem", 10, 95, hum, (v) => (hum = v));
    env.controls(sT.node, sH.node);
    const plants = [0.16, 0.32, 0.48, 0.64, 0.8].map((x, i) => ({ x, s: [1, 0.8, 1.12, 0.9, 1.02][i] }));
    return {
      draw(c, W, H, dt) {
        temp = clamp(temp + dt * (fan ? -2.2 : 0.35), 5, 45); hum = clamp(hum + dt * (pump ? 7 : -1.1), 10, 95);
        if (temp > 28) fan = true; if (temp < 24) fan = false;
        if (hum < 50) pump = true; if (hum > 68) pump = false;
        sT.set(temp, Math.round(temp) + " °C"); sH.set(hum, "%" + Math.round(hum));
        const now = fan && pump ? "Fan ve pompa çalışıyor." : fan ? "Sıcak geldi, fan çalışıyor." : pump ? "Kurudu, pompa suluyor." : "Keyifler yerinde, her şey kapalı.";
        if (now !== msg) env.say((msg = now));
        sp = lerp(sp, fan ? 15 : 0, ease(1.6, dt)); spin += sp * dt;
        const ok = clamp(1 - Math.max(0, temp - 30) / 12 - Math.max(0, 14 - temp) / 9 - Math.max(0, 45 - hum) / 28, 0.05, 1);
        health = lerp(health, ok, ease(1.2, dt));
        const t = performance.now() / 1000;
        const w = Math.min(W - 16, 620), h = Math.min(H - 40, w * 0.86), x = (W - w) / 2, y = (H - h) / 2 + 14, soil = y + h * 0.76, wood = "#c98f4e";
        c.fillStyle = "rgba(233,245,240,.16)"; c.fillRect(x, y, w, h);
        c.fillStyle = `rgba(255,120,40,${clamp((temp - 26) / 30, 0, 0.45)})`; c.fillRect(x, y, w, h);
        // hortum
        const hy = y + 34;
        line(c, [[x + w - 26, soil], [x + w - 26, hy], [x + 40, hy]], 7, "#dfe9e4");
        if (pump) for (let i = 0; i < 2; i++) drops.push({ x: x + w * plants[(Math.random() * 5) | 0].x + (Math.random() - 0.5) * 16, y: hy + 6, v: 0 });
        drops = drops.filter((d) => { d.v += 900 * dt; d.y += d.v * dt; line(c, [[d.x, d.y], [d.x, d.y + 7]], 3, "#8fd3ff"); return d.y < soil; });
        // toprak
        c.fillStyle = mix([133, 92, 58], [66, 42, 27], (hum - 20) / 60); c.fillRect(x, soil, w, y + h - soil);
        // fideler
        plants.forEach((p, i) => {
          const px = x + w * p.x, H0 = h * 0.4 * p.s * (0.72 + 0.28 * health), droop = 1 - health, blow = Math.sin(t * (2 + sp * 0.4) + i) * (3 + sp * 0.7);
          const g = mix([186, 150, 66], [104, 190, 84], health);
          const tx = px + blow - droop * 26, ty = soil - H0;
          c.beginPath(); c.moveTo(px, soil); c.quadraticCurveTo(px, soil - H0 * 0.6, tx, ty + droop * 34); c.lineWidth = 6; c.strokeStyle = g; c.lineCap = "round"; c.stroke();
          for (let k = 0; k < 4; k++) {
            const f = 0.42 + k * 0.19, lx = lerp(px, tx, f * f), ly = lerp(soil, ty + droop * 34, f), s = k % 2 ? 1 : -1;
            c.save(); c.translate(lx, ly); c.scale(s, 1); c.rotate(-0.45 + droop * 1.5 + Math.sin(t * 2 + k) * 0.06);
            c.beginPath(); c.ellipse(20 * p.s, 0, 21 * p.s, 9 * p.s, 0, 0, TAU); c.fillStyle = g; c.fill(); c.restore();
          }
        });
        // fan
        const fx = x + 52, fy = y + h * 0.34, r = Math.min(34, w * 0.075);
        box(c, fx - r - 6, fy - r - 6, r * 2 + 12, r * 2 + 12, 6, INK); disc(c, fx, fy, r, "#37433e");
        c.save(); c.translate(fx, fy); c.rotate(spin); for (let k = 0; k < 5; k++) { c.rotate(TAU / 5); c.beginPath(); c.ellipse(r * 0.52, 0, r * 0.45, r * 0.2, 0.5, 0, TAU); c.fillStyle = "#e9f3df"; c.fill(); } c.restore(); disc(c, fx, fy, r * 0.24, INK);
        // çerçeve
        c.lineWidth = 14; c.strokeStyle = wood; c.lineJoin = "miter"; c.strokeRect(x, y, w, h);
        line(c, [[x, soil], [x + w, soil]], 5, wood, "butt");
        // gösterge
        const pw = Math.min(148, w * 0.34); box(c, x + w - pw - 46, y + 54, pw, 62, 6, INK);
        label(c, Math.round(temp) + " °C", x + w - 46 - pw + 12, y + 80, 20, temp > 28 ? "#ff9d6b" : "#fff", "left", 800); label(c, "%" + Math.round(hum) + " nem", x + w - 46 - pw + 12, y + 104, 16, hum < 50 ? "#ffd166" : "#b9d8c7", "left");
      },
    };
  }

  // ------------------------------------------------------------------
  // 5) DERT: arabaların rüzgârıyla dönen Savonius türbini
  // ------------------------------------------------------------------
  function dert(env) {
    let cars = [], w = 0, a = 0, auto = 1.2, sent = 0;
    const paints = ["#e2242c", "#f2c417", "#f4f5f2", "#4a90d9", "#ff7a3d"];
    const go = (dir, big) => {
      sent++;
      cars.push({ x: dir > 0 ? -240 : env.W + 240, dir, big, v: (big ? 430 : 560) + Math.random() * 160, c: paints[(Math.random() * paints.length) | 0] });
    };
    env.controls(button("Araba geçir", () => go(sent % 2 ? -1 : 1, false)), button("Kamyon geçir", () => go(sent % 2 ? -1 : 1, true)));
    env.say("Yola tıkla, trafiği sen yarat.");
    function car(c, k, S) {
      c.save(); c.translate(k.x, k.y); c.scale(k.dir * S, S);
      const L = k.big ? 210 : 128, h = k.big ? 78 : 26;
      const g = c.createLinearGradient(L / 2, 0, L / 2 + 230, 0); g.addColorStop(0, "rgba(255,236,170,.5)"); g.addColorStop(1, "rgba(255,236,170,0)");
      c.fillStyle = g; c.beginPath(); c.moveTo(L / 2 - 4, -22); c.lineTo(L / 2 + 230, -50); c.lineTo(L / 2 + 230, 6); c.lineTo(L / 2 - 4, -12); c.fill();
      if (k.big) { box(c, -L / 2, -h - 14, 146, h, 4, k.c); box(c, L / 2 - 58, -66, 58, 54, [6, 14, 4, 4], "#dfe3e2"); box(c, L / 2 - 30, -58, 25, 20, 3, "#20262e"); }
      else { box(c, -L / 2 + 22, -56, 72, 30, [16, 20, 0, 0], k.c); box(c, -L / 2 + 32, -50, 26, 18, 4, "#20262e"); box(c, -L / 2 + 62, -50, 24, 18, 4, "#20262e"); box(c, -L / 2, -36, L, h, 10, k.c); }
      for (const wx of [-L / 2 + 28, L / 2 - 28]) { disc(c, wx, -9, 13, "#0c0f12"); disc(c, wx, -9, 5, "#c9cfcd"); }
      box(c, L / 2 - 7, -26, 8, 8, 2, "#fff3c4"); box(c, -L / 2, -27, 5, 9, 1, "#ff3b3b");
      c.restore();
    }
    return {
      click(x) { go(x < env.W / 2 ? 1 : -1, false); },
      draw(c, W, H, dt) {
        const S = clamp(Math.min(W / 900, env.scene / 330), 0.6, 1.3), road = H - 128 * S, cx = W * (W > 860 ? 0.74 : 0.5);
        if ((auto -= dt) < 0 && !REDUCED) { go(Math.random() < 0.5 ? 1 : -1, Math.random() < 0.25); auto = 3.6 + Math.random() * 3; }
        const old = w; w = Math.max(0, w - dt * (0.25 + w * 0.2));
        cars.forEach((k) => {
          k.x += k.v * k.dir * dt; k.y = H - (k.dir > 0 ? 18 : 74) * S;
          const near = Math.exp(-(((k.x - cx) / (150 * S)) ** 2)); w = Math.min(17, w + near * dt * (k.big ? 34 : 17));
        });
        a += w * dt;
        if (old < 5 && w >= 5) env.say("Türbin hızlandı, LED'ler yanıyor."); if (old > 1 && w <= 1) env.say("Yol boşaldı, ışıklar sönüyor. Bir araba daha?");
        cars = cars.filter((k) => k.x > -300 && k.x < W + 300);
        // yol
        c.fillStyle = "#3a424c"; c.fillRect(0, road, W, H - road);
        c.fillStyle = "#59636f"; c.fillRect(0, road, W, 4);
        c.fillStyle = "#cfd4d2"; for (let x = 0; x < W; x += 90 * S) c.fillRect(x, road + 66 * S, 44 * S, 4);
        cars.filter((k) => k.dir < 0).forEach((k) => car(c, k, S * 0.92));
        // LED dizisi: hız arttıkça ortadan yanlara yanar
        const n = Math.floor(W / (46 * S)), lit = (w / 12) * (n / 2);
        for (let i = 0; i < n; i++) {
          const x = (i + 0.5) * (W / n), dd = Math.abs(x - cx) / (W / n), on = clamp(lit - dd + 0.5);
          line(c, [[x, road], [x, road - 16 * S]], 3, "#59636f");
          if (on > 0.02) { const g = c.createRadialGradient(x, road - 20 * S, 0, x, road - 20 * S, 40 * S); g.addColorStop(0, `rgba(255,214,90,${0.75 * on})`); g.addColorStop(1, "rgba(255,214,90,0)"); c.fillStyle = g; c.fillRect(x - 44 * S, road - 64 * S, 88 * S, 88 * S); }
          disc(c, x, road - 20 * S, 5 * S, on > 0.02 ? mix([89, 99, 111], [255, 226, 128], on) : "#59636f");
        }
        // Savonius rotoru (yandan): iki yarım silindir
        c.save(); c.translate(cx, road); c.scale(S, S);
        box(c, -44, -26, 88, 28, 3, "#cfd4d2"); line(c, [[0, -26], [0, -226]], 7, "#cfd4d2"); box(c, -14, -50, 28, 26, 3, "#f2c417");
        const R = 52, T = -212, B = -66, s1 = Math.cos(a), back = [[s1, "#e8fff4", "#12905a"], [-s1, "#d4f3e4", "#0c6b43"]].sort((p, q) => Math.sin(a) * (p[0] - q[0]));
        back.forEach(([s, inside, outside]) => {
          const X = s * R * 1.5, bulge = Math.sin(a) * 26 * Math.sign(s || 1);
          c.beginPath(); c.moveTo(0, T); c.lineTo(X, T); c.quadraticCurveTo(X + bulge * 0.4, (T + B) / 2, X, B); c.lineTo(0, B); c.closePath();
          c.fillStyle = Math.sin(a) * s > 0 ? outside : inside; c.fill(); c.lineWidth = 3; c.strokeStyle = "#20262e"; c.stroke();
        });
        c.beginPath(); c.ellipse(0, T, R * 1.55, 11, 0, 0, TAU); c.fillStyle = "#f4f5f2"; c.fill(); c.beginPath(); c.ellipse(0, B, R * 1.55, 11, 0, 0, TAU); c.fill();
        c.restore();
        cars.filter((k) => k.dir > 0).forEach((k) => car(c, k, S));
      },
    };
  }

  // ------------------------------------------------------------------
  // 6) Güneş paneli: imleç güneş olur, panel onu izler
  // ------------------------------------------------------------------
  function gunes(env) {
    let sx = 0.33, sy = 0.25, ang = -0.6, tm = 0.32, manualUntil = 0, manualV = 50;
    const s = slider("Güneşin yeri", 0, 100, 70, (v) => { manualV = v; manualUntil = performance.now() + 5000; });
    env.controls(s.node);
    const col = [[[255, 150, 92], [255, 190, 120]], [[125, 200, 245], [205, 234, 250]]];
    return {
      draw(c, W, H, dt) {
        const now = performance.now(), base = H - 46, wide = W > 860, S = clamp(Math.min(W / 800, env.scene / 340), 0.62, 1.35), cx = W * (wide ? 0.7 : 0.5), top = wide ? 0 : H - env.scene - 30;
        let tx, ty;
        if (now < manualUntil) { const p = manualV / 100; tx = lerp(0.04, 0.96, p); ty = 1 - Math.sin(p * Math.PI) * 0.86; }
        else if (env.ptr.inside && now - env.ptr.moved < 4000) { tx = env.ptr.x / W; ty = clamp((env.ptr.y - top - 30) / (base - top - 30), 0, 0.9); }
        else { if (!REDUCED) tm = (tm + dt * 0.05) % 1; tx = lerp(0.04, 0.96, tm); ty = 1 - Math.sin(tm * Math.PI) * 0.86; }
        sx = lerp(sx, tx, ease(7, dt)); sy = lerp(sy, ty, ease(7, dt));
        const X = sx * W, Y = lerp(top + 30, base, sy), day = clamp((0.95 - sy) * 2.2);
        const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, mix(col[0][0], col[1][0], day)); g.addColorStop(1, mix(col[0][1], col[1][1], day));
        c.fillStyle = g; c.fillRect(0, 0, W, H);
        disc(c, X, Y, 78 * S, "rgba(255,246,190,.45)"); disc(c, X, Y, 48 * S, "#ffd21f");
        // tepeler
        c.fillStyle = mix([112, 74, 66], [92, 158, 92], day); c.beginPath(); c.moveTo(0, H); c.lineTo(0, base - 30 * S);
        for (let x = 0; x <= W + 20; x += 20) c.lineTo(x, base - 14 * S - Math.sin(x / 190) * 18 * S - Math.sin(x / 71) * 5); c.lineTo(W + 20, H); c.fill();
        const py = base - 150 * S;
        // panel: motor hızı sınırlı, bu yüzden biraz geriden gelir
        const want = clamp(Math.atan2(X - cx, Math.max(12, py - Y)), -1.15, 1.15);
        const step = 0.95 * dt; ang += clamp(want - ang, -step, step);
        const sun = Math.atan2(X - cx, py - Y), eff = Math.max(0, Math.cos(sun - ang)) * clamp((py + 60 - Y) / 120);
        line(c, [[cx, base + 10], [cx, py]], 15 * S, INK, "butt"); line(c, [[cx, base + 10], [cx, py]], 9 * S, "#dfe3e2", "butt"); box(c, cx - 46 * S, base - 6 * S, 92 * S, 26 * S, 4, INK);
        c.save(); c.translate(cx, py); c.scale(S, S); c.rotate(ang);
        box(c, -128, -17, 256, 24, 4, INK); for (let i = 0; i < 8; i++) box(c, -122 + i * 31, -13, 27, 11, 1, mix([24, 52, 110], [70, 140, 235], eff));
        for (const q of [-1, 1]) disc(c, q * 137, -8, 7, q * (want - ang) > 0.05 ? "#e2242c" : "#fff");
        c.restore();
        disc(c, cx, py, 12 * S, INK); disc(c, cx, py, 5 * S, "#f2c417");
        const deg = Math.round((ang * 180) / Math.PI), pc = Math.round(eff * 100 / 10) * 10;
        s.set(now < manualUntil ? manualV : Math.round(sx * 100), "");
        env.say(Math.abs(want - ang) > 0.12 ? "Motor dönüyor, güneşi arıyor…" : pc < 25 ? "Güneş battı, panel dinleniyor." : `Kilitlendi: ${Math.abs(deg) < 4 ? "tam tepede" : Math.round(Math.abs(deg) / 5) * 5 + "° " + (deg > 0 ? "sağa" : "sola")}.`);
      },
    };
  }

  // ------------------------------------------------------------------
  // 7) Damla Damla Göl Olur: tıkla, su taşı, gölü doldur
  // ------------------------------------------------------------------
  function damla(env) {
    const GOAL = 300;
    const tools = [["Avuç", 0.025, 1], ["Bardak", 0.4, 1.7], ["Kova", 15, 3], ["Bidon", 50, 4.4]];
    let litre = 0, level = 0, clicks = 0, tool = 0, drops = [], h = [], v = [], done = false, bits = [];
    const fmt = (l) => (l < 1 ? Math.round(l * 1000) + " ml" : (l < 10 ? l.toFixed(1).replace(".", ",") : Math.round(l)) + " L");
    const pour = (x) => {
      if (done) return;
      const [, , size] = tools[tool];
      drops.push({ x: clamp(x, 20, env.W - 20), y: -30, v: 260, s: 9 * size, l: tools[tool][1] });
      if (++clicks % 4 === 0 && tool < 3) { tool++; add.textContent = tools[tool][0] + " boşalt"; }
    };
    const add = button("Avuç boşalt", () => pour(env.W * (0.25 + Math.random() * 0.6)));
    const reset = button("Gölü kurut", () => { litre = 0; clicks = 0; tool = 0; done = false; bits = []; add.textContent = "Avuç boşalt"; add.disabled = false; env.say("Yine başa döndük: elde var avuç."); });
    env.controls(add, reset);
    env.say("Herhangi bir yere tıkla. Avuçla başlıyorsun: 25 ml.");
    const N = 90;
    return {
      resize() { h = new Array(N).fill(0); v = new Array(N).fill(0); },
      click: pour,
      draw(c, W, H, dt) {
        level = lerp(level, litre ? 0.05 + 0.95 * Math.pow(Math.min(1, litre / GOAL), 0.55) : 0, ease(2.2, dt));
        const t = performance.now() / 1000, max = H * 0.93, floor = 16, y0 = H - floor - level * (max - floor);
        // çatlak göl tabanı
        c.fillStyle = "#b9874f"; c.beginPath(); c.moveTo(0, H); for (let i = 0; i <= 40; i++) c.lineTo((i / 40) * W, H - 26 - Math.sin(i * 1.7) * 6 - Math.sin(i * 0.6) * 9 - (Math.abs(i / 40 - 0.5) ** 4) * 260); c.lineTo(W, H); c.fill();
        // dalgalar (yay zinciri)
        for (let i = 0; i < N; i++) { v[i] += (-h[i] * 60 + ((h[i - 1] ?? h[i]) + (h[i + 1] ?? h[i]) - 2 * h[i]) * 420) * dt; v[i] *= 1 - 1.9 * dt; }
        for (let i = 0; i < N; i++) h[i] += v[i] * dt;
        const surf = (x) => y0 + (h[clamp(Math.round((x / W) * (N - 1)), 0, N - 1)] || 0) + Math.sin(x / 70 + t * 1.6) * 3 * clamp(level * 8);
        if (level > 0.004) {
          const wave = (off, color) => { c.beginPath(); c.moveTo(0, H); for (let i = 0; i < N; i++) { const x = (i / (N - 1)) * W; c.lineTo(x, surf(x) + off); } c.lineTo(W, H); c.fillStyle = color; c.fill(); };
          wave(0, "#d8f1ff"); wave(5, "#4fb3ea"); if (level > 0.3) wave(H * 0.2, "rgba(20,110,185,.16)"); if (level > 0.6) wave(H * 0.45, "rgba(20,110,185,.18)");
        }
        drops = drops.filter((d) => {
          d.v += 1500 * dt; d.y += d.v * dt;
          c.beginPath(); c.moveTo(d.x, d.y - d.s * 1.8); c.bezierCurveTo(d.x + d.s * 0.3, d.y - d.s * 0.8, d.x + d.s, d.y - d.s * 0.3, d.x + d.s, d.y + d.s * 0.2); c.arc(d.x, d.y + d.s * 0.2, d.s, 0, Math.PI); c.bezierCurveTo(d.x - d.s, d.y - d.s * 0.3, d.x - d.s * 0.3, d.y - d.s * 0.8, d.x, d.y - d.s * 1.8);
          c.fillStyle = "#1f8fd6"; c.fill(); disc(c, d.x - d.s * 0.35, d.y + d.s * 0.1, d.s * 0.2, "#d8f1ff");
          if (d.y < Math.min(H - 20, surf(d.x))) return true;
          litre = Math.min(GOAL, litre + d.l);
          const i = clamp(Math.round((d.x / W) * (N - 1)), 1, N - 2); v[i] += 40 + d.s * 9; v[i - 1] += 30 + d.s * 6; v[i + 1] += 30 + d.s * 6;
          for (let k = 0; k < 6 + d.s / 3; k++) bits.push({ x: d.x, y: d.y, vx: (Math.random() - 0.5) * 340, vy: -Math.random() * (180 + d.s * 9), s: 2 + Math.random() * 3 });
          if (litre >= GOAL) { done = true; add.disabled = true; env.say("Damla damla göl oldu! 300 litrelik Küçük Gölet dolu."); }
          else env.say(`Gölde ${fmt(litre)} var. Elinde: ${tools[tool][0].toLocaleLowerCase("tr")} (${fmt(tools[tool][1])}).`);
          return false;
        });
        bits = bits.filter((b) => { b.vy += 900 * dt; b.x += b.vx * dt; b.y += b.vy * dt; disc(c, b.x, b.y, b.s, "#1f8fd6"); return b.y < H; });
      },
    };
  }

  // ------------------------------------------------------------------
  // 8) Lumivane: ışık ipinin üzerinde süzülen yelken
  // ------------------------------------------------------------------
  function lumivane(env) {
    const SHIP = 3.6, CAM = 1.5, LEAN = 1.35, EVERY = 52, GAP = 6.5, FAR = 62;
    let s = 0, u = 0, aim = 0, tilt = 0, air = 0, fall = 0, score = 0, best = 0, idle = 99, flash = 0, got = new Set(), bits = [], roll = 0, sensor = -1e9;
    // İpin sağa sola kıvrımı ve yüksekliği
    const bend = (z) => Math.sin(z * 0.045) * 2.6 + Math.sin(z * 0.019 + 1) * 4.2;
    const rise = (z) => Math.sin(z * 0.03 + 2) * 0.7;
    const inGap = (z) => z > 20 && z % EVERY > EVERY - GAP;
    const gemAt = (i) => ({ z: i * 4 + 8, u: Math.sin(i * 1.13) * 0.62 });
    const hop = () => { idle = 0; if (!air && !fall) { air = 0.0001; } };
    const fly = button("İpi bırak, süzül", hop);
    const nodes = [fly];
    if (matchMedia("(hover: none)").matches && "DeviceOrientationEvent" in window) {
      const b = button("Telefonu eğerek oyna", async () => {
        try { if (DeviceOrientationEvent.requestPermission && (await DeviceOrientationEvent.requestPermission()) !== "granted") return env.say("Sensör izni verilmedi, parmağınla sürebilirsin."); } catch {}
        addEventListener("deviceorientation", (e) => { if (e.gamma == null) return; sensor = performance.now(); tilt = clamp(e.gamma / 22, -1, 1); });
        b.remove(); env.say("Telefonu sağa sola yatır.");
      });
      nodes.push(b);
    }
    env.controls(...nodes);
    env.say("Yelkeni sağa sola sür, ip kopunca tıklayıp süzül.");
    const ROCKS = Array.from({ length: 16 }, (_, i) => ({ z: i * 9, side: i % 2 ? 1 : -1, x: 7 + ((i * 7919) % 50) / 9, h: 3 + ((i * 104729) % 60) / 10, w: 1.6 + ((i * 31) % 17) / 9, d: ((i * 53) % 10) / 10 }));
    const LOOP = 16 * 9;
    return {
      click: hop,
      draw(c, W, H, dt) {
        const wide = W > 860, top = wide ? 0 : H - env.scene, SH = H - top;
        const hx = wide ? W * 0.72 : W * 0.5, hy = top + SH * (wide ? 0.4 : 0.36), F = SH * (wide ? 0.62 : 0.68);
        idle += dt;
        // --- sürüş
        const live = performance.now() - sensor < 500;
        if (live) { aim = tilt; idle = 0; }
        else if (env.ptr.inside && env.ptr.y > top && performance.now() - env.ptr.moved < 3500) { aim = clamp((env.ptr.x - hx) / (W * 0.16), -1, 1); idle = Math.min(idle, 1); }
        else { const g = gemAt(Math.ceil((s + SHIP - 7) / 4)); aim = g.u; }
        const auto = idle > 4, ground = s + SHIP;
        if (!fall) {
          s += (9 + (air ? 1.5 : 0)) * dt;
          const pu = u; u += (aim - u) * ease(5, dt); roll = lerp(roll, clamp((u - pu) / dt / 2.4, -1, 1), ease(8, dt));
          if (air) { air += dt / 0.95; if (air >= 1) air = 0; }
          if (!air && auto && inGap(ground + 1.6)) air = 0.0001;
          if (!air && inGap(ground)) { fall = 0.0001; best = Math.max(best, score); }
        } else {
          fall += dt;
          if (fall > 1.1) { s = (Math.floor(ground / EVERY) + 1) * EVERY - SHIP + 1; fall = 0; u = 0; score = 0; env.say(`İp koptu, düştün. En iyi: ${best} kıvılcım. Kopmadan hemen önce tıkla.`); }
        }
        const lift = air ? Math.sin(air * Math.PI) * 1.05 : 0;
        // --- kamera
        const cz = s, cx = bend(s + SHIP), cy = rise(s + SHIP) + CAM;
        const P = (x, y, z) => { const k = F / Math.max(0.35, z - cz); return [hx + (x - cx) * k, hy + (cy - y) * k, k]; };
        // --- gökyüzü
        let g = c.createLinearGradient(0, 0, 0, hy);
        g.addColorStop(0, "#251748"); g.addColorStop(wide ? 0.35 : Math.max(0, (top - 10) / hy), "#3d2263"); g.addColorStop(wide ? 0.78 : 0.9, "#c24d78"); g.addColorStop(1, "#ffb37a");
        c.fillStyle = g; c.fillRect(0, 0, W, hy + 1);
        const sunX = hx + clamp(-(bend(s + 30) - cx) * 9, -W * 0.12, W * 0.12), sunR = SH * 0.105;
        g = c.createRadialGradient(sunX, hy - sunR * 0.7, sunR * 0.4, sunX, hy - sunR * 0.7, sunR * 5); g.addColorStop(0, "rgba(255,226,170,.75)"); g.addColorStop(1, "rgba(255,190,120,0)");
        c.fillStyle = g; c.fillRect(0, 0, W, hy + 1); disc(c, sunX, hy - sunR * 0.7, sunR, "#fff0cf");
        g = c.createLinearGradient(0, hy, 0, H); g.addColorStop(0, "#f79a78"); g.addColorStop(0.16, "#b04f7c"); g.addColorStop(0.6, "#4a2569"); g.addColorStop(1, "#251748");
        c.fillStyle = g; c.fillRect(0, hy, W, H - hy);
        // --- taş adalar (uzaktan yakına)
        const rocks = ROCKS.map((r) => ({ ...r, zz: r.z + Math.ceil((s + 1.5 - r.z) / LOOP) * LOOP })).sort((a, b) => b.zz - a.zz);
        for (const r of rocks) {
          const d = r.zz - cz; if (d > FAR * 1.5) continue;
          const x = bend(r.zz) + r.side * r.x, t = clamp(d / 60), y = rise(r.zz);
          const pt = (a, b) => P(x + a * r.w, y + b * r.h, r.zz);
          const poly = (pts, col) => { c.beginPath(); pts.forEach((q, i) => { const [X, Y] = pt(...q); i ? c.lineTo(X, Y) : c.moveTo(X, Y); }); c.fillStyle = col; c.fill(); };
          c.globalAlpha = clamp(d / 5) * clamp((FAR * 1.5 - d) / 15);
          poly([[-0.9, 0.55], [-0.35, 1 + r.d * 0.2], [0.5, 0.92], [0.95, 0.35], [0.5, -0.5], [0, -1], [-0.6, -0.45]], mix([74, 38, 96], [214, 110, 124], t));
          poly([[0.1, 0.96], [0.5, 0.92], [0.95, 0.35], [0.5, -0.5], [0, -1], [0.22, 0.1]], mix([48, 25, 74], [180, 84, 116], t));
          c.globalAlpha = 1;
        }
        // --- ışık ipi
        const STEP = 1, z0 = Math.ceil((s + 0.8) / STEP) * STEP;
        for (let z = z0 + FAR; z >= z0; z -= STEP) {
          const a = Math.max(s + 0.7, z - STEP); if (inGap(z) || inGap(a)) continue;
          const A = P(bend(a), rise(a), a), B = P(bend(z), rise(z), z), fog = clamp((z - s) / FAR);
          const quad = (l, r, col) => { c.beginPath(); c.moveTo(A[0] + l * A[2], A[1]); c.lineTo(A[0] + r * A[2], A[1]); c.lineTo(B[0] + r * B[2], B[1]); c.lineTo(B[0] + l * B[2], B[1]); c.fillStyle = col; c.fill(); };
          const lit = z < ground ? 1 : 0;
          quad(-LEAN, LEAN, mix(lit ? [34, 150, 158] : Math.floor(z / 2) % 2 ? [17, 92, 112] : [20, 103, 121], [236, 132, 120], fog * fog));
          quad(-LEAN, -LEAN + 0.07, mix([140, 244, 255], [255, 214, 170], fog)); quad(LEAN - 0.07, LEAN, mix([140, 244, 255], [255, 214, 170], fog));
        }
        // --- kıvılcımlar
        for (let i = Math.floor((s + FAR * 0.7) / 4); i >= Math.max(0, Math.floor((s - 6) / 4)); i--) {
          const q = gemAt(i), d = q.z - s; if (got.has(i) || d < 1 || inGap(q.z)) continue;
          const [X, Y, k] = P(bend(q.z) + q.u * LEAN, rise(q.z) + 0.34, q.z), r = k * 0.15;
          c.beginPath(); c.moveTo(X, Y - r * 1.5); c.lineTo(X + r, Y); c.lineTo(X, Y + r * 1.5); c.lineTo(X - r, Y); c.fillStyle = "#ffe3a3"; c.fill();
          if (!fall && Math.abs(q.z - ground) < 0.45 && Math.abs(q.u - u) < 0.3 && lift < 0.7) {
            got.add(i); score++; flash = 1;
            for (let n = 0; n < 8; n++) bits.push({ x: X, y: Y, vx: (Math.random() - 0.5) * 260, vy: -Math.random() * 220, l: 1 });
            if (!auto) env.say(`${score} kıvılcım topladın.`);
          }
        }
        if (got.size > 60) got = new Set([...got].slice(-20));
        // --- yelken
        const drop = fall ? fall * fall * 7 : 0;
        const [X, Y, k] = P(bend(ground) + u * LEAN * 0.8, rise(ground) + 0.3 + lift - drop, ground);
        if (!fall && !inGap(ground)) { const q = P(bend(ground) + u * LEAN * 0.8, rise(ground), ground); c.beginPath(); c.ellipse(q[0], q[1], k * 0.5, k * 0.09, 0, 0, TAU); c.fillStyle = "rgba(8,20,50,.35)"; c.fill(); }
        c.save(); c.translate(X, Y); c.rotate(roll * 0.5 + fall * 2.4);
        g = c.createRadialGradient(0, 0, 0, 0, 0, k * (0.5 + flash * 0.25)); g.addColorStop(0, "rgba(180,250,255,.7)"); g.addColorStop(1, "rgba(120,240,255,0)"); disc(c, 0, 0, k * (0.5 + flash * 0.25), g);
        const wing = 0.82 + (air ? 0.16 : 0);
        c.beginPath(); c.moveTo(0, -k * 0.13); c.lineTo(k * wing, k * 0.07); c.lineTo(k * 0.16, k * 0.09); c.lineTo(0, k * 0.15); c.lineTo(-k * 0.16, k * 0.09); c.lineTo(-k * wing, k * 0.07); c.closePath(); c.fillStyle = "#f4fbff"; c.fill();
        c.beginPath(); c.moveTo(0, -k * 0.13); c.lineTo(k * wing, k * 0.07); c.lineTo(k * 0.1, k * 0.04); c.closePath(); c.fillStyle = "#9fe6f5"; c.fill();
        c.beginPath(); c.arc(0, 0, k * 0.2, 0, TAU); c.lineWidth = Math.max(1.5, k * 0.035); c.strokeStyle = "#ffc46b"; c.stroke(); disc(c, 0, 0, k * 0.07, "#fff6dc");
        c.restore();
        flash = Math.max(0, flash - dt * 3);
        bits = bits.filter((b) => { b.vy += 520 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.l -= dt * 1.7; c.globalAlpha = Math.max(0, b.l); disc(c, b.x, b.y, 2.6, "#ffe3a3"); c.globalAlpha = 1; return b.l > 0; });
        // Yazının arkası okunur kalsın
        if (wide) { g = c.createLinearGradient(0, 0, W * 0.6, 0); g.addColorStop(0, "rgba(37,23,72,.96)"); g.addColorStop(0.62, "rgba(37,23,72,.8)"); g.addColorStop(1, "rgba(37,23,72,0)"); c.fillStyle = g; c.fillRect(0, 0, W * 0.6, H); }
      },
    };
  }

  // ------------------------------------------------------------------
  // 9) Kaç Kaydırdın?: ziyaretçi sayfayı kaydırdıkça Kazım kuyusunu kazar
  // ------------------------------------------------------------------
  function kaydir(env) {
    const GOAL = 30, M = 0.137, DARK = "#35221b"; // uygulamadaki gibi: bir kaydırma ≈ 13,7 cm
    const TALK = { 5: "Toprak yumuşak ama dikkat.", 10: "Kendi kuyunu kazıyorsun!", 20: "Hani bu son videoydu?", 25: "Annen arıyor!" };
    const COLORS = ["#e8436b", "#ffa53c", "#9a7bea", "#ffcf3f", "#ff7f86"];
    let n = 0, shown = -1, depth = 0, dig = 0, last = 0, talk = "", talkT = 0, bits = [], tulips = [0, 1, 2], grow = 1;
    const add = (by = 1) => {
      n += by; dig = 1;
      if (n === GOAL) { talk = "Yeter artık!"; talkT = 1e9; } else if (n < GOAL && TALK[n]) { talk = TALK[n]; talkT = 4; }
    };
    // Sayaç yalnızca bu sayfada, tarayıcının içinde tutulur
    addEventListener("scroll", () => { const t = performance.now(); if (t - last > 220) add(); last = t; }, { passive: true });
    const stop = button("Tamam, bırakıyorum", () => {
      const ok = n < GOAL;
      if (ok && n) { tulips.push(tulips.length % 5); if (tulips.length > 7) tulips.shift(); grow = 0; }
      talk = ok ? "Aferin, bir lale açtı!" : "Bugün lale yok, yarın yine dene."; talkT = 4;
      n = 0; shown = 0;
      env.say(ok ? "Hedefi aşmadan bıraktın, bahçede bir lale açtı." : "Kazım yüzeye çıktı. Hedef aşıldığı için bugün lale yok.");
    });
    env.controls(button("Bir video daha", () => add()), stop);

    const ell = (c, x, y, a, b, fill, w = 5) => { c.beginPath(); c.ellipse(x, y, a, b, 0, 0, TAU); c.fillStyle = fill; c.fill(); if (w) { c.lineWidth = w; c.strokeStyle = DARK; c.stroke(); } };
    const tulip = (c, x, y, s, col) => {
      c.save(); c.translate(x, y); c.scale(s, s);
      line(c, [[0, 0], [0, -22]], 7, DARK); line(c, [[0, -6], [8, -15]], 7, DARK); line(c, [[0, 0], [0, -22]], 3, "#4c9a3a"); line(c, [[0, -6], [8, -15]], 3, "#4c9a3a");
      c.beginPath(); c.moveTo(-11, -43); c.lineTo(-5, -37); c.lineTo(0, -46); c.lineTo(5, -37); c.lineTo(11, -43); c.quadraticCurveTo(15, -20, 0, -20); c.quadraticCurveTo(-15, -20, -11, -43); c.closePath();
      c.fillStyle = col; c.fill(); c.lineWidth = 3.5; c.lineJoin = "round"; c.strokeStyle = DARK; c.stroke(); c.restore();
    };
    const mole = (c, x, y, s, mad, swing, look) => {
      c.save(); c.translate(x, y); c.scale(s, s); c.lineJoin = "round";
      const claws = (d) => { for (const k of [-10, 0, 10]) { c.beginPath(); c.moveTo(d * 62, -50 + k - 5); c.lineTo(d * 80, -50 + k * 1.3); c.lineTo(d * 62, -50 + k + 5); c.fillStyle = DARK; c.fill(); } };
      claws(-1); ell(c, -56, -50, 15, 17, "#ffb0a8");
      ell(c, -24, -4, 23, 9, "#ffb0a8"); ell(c, 24, -4, 23, 9, "#ffb0a8");
      c.beginPath(); c.moveTo(-46, -50); c.bezierCurveTo(-48, -140, 48, -140, 46, -50); c.bezierCurveTo(46, 6, -46, 6, -46, -50); c.fillStyle = "#6f5b80"; c.fill(); c.lineWidth = 6; c.strokeStyle = DARK; c.stroke();
      ell(c, 0, -30, 27, 20, "#c9b3cc", 0); ell(c, 0, -62, 33, 19, "#f3d5cb", 0);
      for (const d of [-1, 1]) { ell(c, d * 20, -84, 17, 17, "#fff"); disc(c, d * 20 + (mad ? 0 : look[0] * 5), -84 + (mad ? 0 : look[1] * 5), 6.5, DARK); }
      if (mad) { line(c, [[-36, -101], [-8, -92]], 7, DARK); line(c, [[36, -101], [8, -92]], 7, DARK); }
      ell(c, 0, -72, 13, 9.5, "#ff7f86");
      c.beginPath(); if (mad) c.arc(0, -42, 13, Math.PI * 1.15, Math.PI * 1.85); else c.arc(0, -61, 14, Math.PI * 0.15, Math.PI * 0.85); c.lineWidth = 4; c.lineCap = "round"; c.stroke();
      if (!mad) { c.fillStyle = "#fff"; c.lineWidth = 3; for (const d of [-7, 0]) { c.beginPath(); c.rect(d, -49, 7, 8); c.fill(); c.stroke(); } }
      c.beginPath(); c.arc(0, -101, 41, Math.PI, 0); c.closePath(); c.fillStyle = "#ffcf3f"; c.fill(); c.lineWidth = 6; c.stroke();
      box(c, -54, -109, 108, 14, 7, "#ffcf3f"); c.stroke(); disc(c, 0, -122, 20, "rgba(255,246,200,.45)"); ell(c, 0, -122, 11, 11, "#fffbd8");
      // sağ el: kürek ya da megafon
      c.save(); c.translate(56, -50);
      if (mad) { c.rotate(-0.25); c.beginPath(); c.moveTo(-6, -9); c.lineTo(34, -30); c.lineTo(34, 26); c.lineTo(-6, 7); c.closePath(); c.fillStyle = "#ff5a45"; c.fill(); c.lineWidth = 5; c.stroke(); ell(c, 35, -2, 8, 29, "#fff8e6"); }
      else { c.rotate(0.25 + swing); line(c, [[0, -38], [0, 34]], 11, DARK); line(c, [[0, -38], [0, 34]], 5, "#b8732f"); line(c, [[-11, -40], [11, -40]], 9, DARK); c.beginPath(); c.moveTo(-13, 30); c.lineTo(13, 30); c.lineTo(12, 48); c.quadraticCurveTo(0, 64, -12, 48); c.closePath(); c.fillStyle = "#cdd6df"; c.fill(); c.lineWidth = 5; c.stroke(); }
      c.restore(); ell(c, 56, -50, 15, 17, "#ffb0a8");
      c.restore();
    };
    const ROCK = Array.from({ length: 34 }, (_, i) => [((i * 37) % 97) / 97, ((i * 61) % 89) / 89, 5 + ((i * 13) % 9)]);
    return {
      click: () => add(),
      draw(c, W, H, dt) {
        const t = performance.now() / 1000, s = clamp(H / 640, 0.62, 1), top = 172 * s, over = n >= GOAL;
        depth = lerp(depth, Math.min(n, GOAL + 4), ease(3.5, dt)); dig = Math.max(0, dig - dt * 1.6); talkT -= dt; grow = Math.min(1, grow + dt * 1.4);
        if (n !== shown) { shown = n; env.say(!n ? `Kaydır ya da sahneye tıkla. Hedef ${GOAL}.` : over ? `${n} kaydırma. Hedef ${GOAL} idi, bırakma zamanı!` : `${n} kez kaydırdın, Kazım ${(n * M).toFixed(1).replace(".", ",")} m derinde. Hedefe ${GOAL - n} kaldı.`); }
        // --- gökyüzü
        for (const [x, y, k] of [[0.14, 46, 1], [0.8, 30, 0.8]]) { const X = ((x + t * 0.006) % 1.2 - 0.1) * W; c.fillStyle = "rgba(255,255,255,.5)"; c.beginPath(); c.roundRect(X - 42 * k * s, y * s, 84 * k * s, 24 * k * s, 12 * k * s); c.arc(X, y * s + 4, 22 * k * s, 0, TAU); c.fill(); }
        // --- toprak dilimi
        const B = H - 4, h = B - top, L = [[0, "#c07d43"], [0.4, "#97a1ac"], [0.68, "#7a62c6"], [0.9, "#f0522e"]];
        const goalY = top + h * 0.72, floor = top + 24 * s + (goalY - top - 24 * s) * Math.min(1.12, depth / GOAL);
        c.save(); c.beginPath(); c.roundRect(2, top, W - 4, h, [0, 0, 34, 34]); c.clip();
        L.forEach(([a, col], i) => { const y = top + a * h; c.beginPath(); c.moveTo(0, H); for (let x = 0; x <= W + 20; x += 20) c.lineTo(x, y + (i ? Math.sin(x / 46 + i * 2) * 5 : 0)); c.lineTo(W, H); c.fillStyle = col; c.fill(); });
        for (const [x, y, r] of ROCK) {
          const X = x * W, Y = top + 34 * s + y * (h - 44 * s), f = (Y - top) / h;
          if (f < 0.37) { c.beginPath(); c.ellipse(X, Y, r * 1.5, r * 0.55, 0, 0, TAU); c.fillStyle = "#a0642f"; c.fill(); }
          else if (f > 0.44 && f < 0.64) box(c, X, Y, r * 5, 9, 4.5, "#7f8994");
          else if (f > 0.72 && f < 0.86) { c.beginPath(); c.moveTo(X, Y - r * 1.5); c.lineTo(X + r, Y); c.lineTo(X, Y + r * 1.5); c.lineTo(X - r, Y); c.fillStyle = r % 2 ? "#ff9dce" : "#84e3e6"; c.fill(); }
          else if (f > 0.93) disc(c, X, Y + Math.sin(t * 2 + X) * 3, r * 0.7, "#ffb02e");
        }
        // --- kuyu
        const cx = W * 0.56, w = 176 * s;
        c.beginPath(); c.roundRect(cx - w / 2, top - 40, w, floor - top + 52, 30 * s); c.fillStyle = "#4a2d20"; c.fill();
        line(c, [[cx + w * 0.34, top], [cx + w * 0.34, floor - 8]], 4, "#6b4632"); line(c, [[cx + w * 0.44, top], [cx + w * 0.44, floor - 8]], 4, "#6b4632");
        for (let y = top + 14; y < floor - 10; y += 20 * s) line(c, [[cx + w * 0.34, y], [cx + w * 0.44, y]], 4, "#6b4632");
        c.restore();
        // --- çim
        for (const [a, b] of [[2, cx - w / 2], [cx + w / 2, W - 2]]) { c.beginPath(); c.moveTo(a, top - 10 * s); c.lineTo(b, top - 10 * s); c.lineTo(b, top + 14 * s); const k = Math.max(1, Math.round((b - a) / 26)); for (let i = k; i >= 0; i--) c.lineTo(a + ((b - a) * i) / k, top + (i % 2 ? 24 : 12) * s); c.fillStyle = "#6fc04b"; c.fill(); }
        tulips.forEach((col, i) => tulip(c, 26 * s + i * ((cx - w / 2 - 44 * s) / 6), top - 8 * s, (i === tulips.length - 1 ? 0.2 + 0.8 * grow : 1) * 1.05 * s, COLORS[col]));
        // --- hedef çizgisi
        c.setLineDash([12, 9]); line(c, [[10, goalY], [cx - w / 2 - 6, goalY]], 4, "#fff8e6", "butt"); line(c, [[cx + w / 2 + 6, goalY], [W - 10, goalY]], 4, "#fff8e6", "butt"); c.setLineDash([]);
        const tag = `hedef ${GOAL}`; box(c, 14, goalY - 15 * s, 92 * s, 30 * s, 15 * s, "#fff8e6"); label(c, tag, 14 + 46 * s, goalY + 5 * s, 15 * s, DARK);
        // --- sıçrayan toprak
        if (dig > 0.6 && !REDUCED) for (let i = 0; i < 2; i++) bits.push({ x: cx + (20 + Math.random() * 40) * s, y: floor, vx: (Math.random() - 0.35) * 180, vy: -120 - Math.random() * 190, r: 2 + Math.random() * 4 });
        bits = bits.filter((b) => { b.vy += 760 * dt; b.x = clamp(b.x + b.vx * dt, cx - w / 2 + 6, cx + w / 2 - 6); b.y += b.vy * dt; disc(c, b.x, b.y, b.r, "#c07d43"); return b.y < floor + 4; });
        // --- Kazım
        const mx = cx - 6 * s, lk = env.ptr.inside ? [clamp((env.ptr.x - mx) / 160, -1, 1), clamp((env.ptr.y - floor + 80) / 160, -1, 1)] : [Math.sin(t * 0.7) * 0.6, 0.2];
        mole(c, mx + (over ? Math.sin(t * 34) * 1.6 : 0), floor + 2 - Math.abs(Math.sin(dig * 9)) * 7 * s, s * 0.94, over, Math.sin(dig * 14) * 0.5 * dig, lk);
        // --- konuşma balonu
        if (talkT > 0 && talk) {
          const fs = (over ? 24 : 18) * s; c.font = `800 ${fs}px ${FONT}`;
          const words = talk.split(" "), rows = [""]; const maxW = Math.max(90, cx - w / 2 - 50 * s);
          for (const q of words) { const r = rows[rows.length - 1]; if (r && c.measureText(r + " " + q).width > maxW) rows.push(q); else rows[rows.length - 1] = r ? r + " " + q : q; }
          const bw = Math.max(...rows.map((r) => c.measureText(r).width)) + 30 * s, bh = rows.length * fs * 1.25 + 20 * s, bx = cx - w / 2 - bw - 12 * s, by = Math.max(top + 30 * s, floor - 128 * s);
          c.beginPath(); c.moveTo(bx + bw - 4, by + bh * 0.35); c.lineTo(cx - w / 2 + 14 * s, by + bh * 0.5); c.lineTo(bx + bw - 4, by + bh * 0.7); c.fillStyle = "#fff8e6"; c.fill();
          box(c, bx, by, bw, bh, 16 * s, "#fff8e6"); rows.forEach((r, i) => label(c, r, bx + 15 * s, by + 10 * s + fs * (i * 1.25 + 0.98), fs, over ? "#c8321a" : DARK, "left", 800));
        }
        // --- derinlik
        if (n) label(c, `${(n * M).toFixed(1).replace(".", ",")} m`, W - 16, Math.min(floor, H - 24), 22 * s, "#fff8e6", "right", 800);
      },
    };
  }

  const TOYS = { lidar, bins, dog, sera, dert, gunes, damla, lumivane, kaydir };
  const init = () => document.querySelectorAll("[data-toy]").forEach((root) => { if (TOYS[root.dataset.toy]) mount(root, TOYS[root.dataset.toy]); });
  // Harflerin doğru yere düşmesi için önce yazı tipinin yüklenmesini bekle
  Promise.race([document.fonts.load('800 80px "Archivo"', "Dğş").then(() => document.fonts.ready), new Promise((r) => setTimeout(r, 2500))]).then(init, init);
})();
