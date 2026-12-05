(() => {
  const params = new URLSearchParams(location.search);
  const clamp = (x) => Math.min(1, Math.max(0, x));
  const lerp = (a, b, p) => a + (b - a) * p;
  const ease = {
    linear: (x) => x,
    out: (x) => 1 - Math.pow(1 - x, 3),
    inOut: (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2),
    back: (x) => 1 + 2.2 * Math.pow(x - 1, 3) + 1.2 * Math.pow(x - 1, 2),
  };
  const MOTION = {
    ease: { fn: ease.out, fps: 0 },
    glide: { fn: ease.inOut, fps: 0 },
    cut: { fn: (x) => 1 - Math.pow(1 - x, 6), fps: 0 },
    spring: { fn: ease.back, fps: 0 },
    twos: { fn: ease.out, fps: 12 },
  };
  let motion = MOTION.ease;
  const W = 1440, H = 900;
  let stage = null;

  function fit() {
    if (!stage) return;
    const k = Math.min(innerWidth / W, innerHeight / H);
    stage.style.transform = `translate(-50%, -50%) scale(${k})`;
  }

  function opacityOf(el) {
    let o = 1;
    for (let n = el; n && n !== document.documentElement; n = n.parentElement) {
      const s = getComputedStyle(n);
      if (s.display === "none" || s.visibility === "hidden") return 0;
      o *= Number(s.opacity);
    }
    return o;
  }

  const Scene = {
    clamp, lerp, ease,
    seg(t, a, b, fn = motion.fn) {
      return fn(clamp((t - a) / (b - a)));
    },
    between(t, a, b, fade = 0.4) {
      return Math.min(Scene.seg(t, a, a + fade), 1 - Scene.seg(t, b - fade, b, ease.linear));
    },
    show(el, p, { y = 24, x = 0, scale = 1 } = {}) {
      el.style.opacity = String(p);
      el.style.transform = `translate(${(1 - p) * x}px, ${(1 - p) * y}px) scale(${lerp(scale, 1, p)})`;
    },
    type(el, text, p) {
      el.dataset.read = text;
      el.textContent = text.slice(0, Math.round(text.length * clamp(p)));
    },
    draw(path, p) {
      path.setAttribute("pathLength", "1");
      path.style.strokeDasharray = "1";
      path.style.strokeDashoffset = String(1 - clamp(p));
    },
    count(el, from, to, p, format = (v) => Math.round(v).toLocaleString("en-US")) {
      el.textContent = format(lerp(from, to, clamp(p)));
    },
    define(spec) {
      stage = document.querySelector(".stage");
      const $ = (sel) => stage.querySelector(sel);
      const $$ = (sel) => [...stage.querySelectorAll(sel)];
      window.DUR = spec.duration;
      window.POSTER = spec.poster ?? spec.duration * 0.8;
      motion = MOTION[getComputedStyle(document.documentElement).getPropertyValue("--motion").trim()] ?? MOTION.ease;
      const held = (t) => (motion.fps ? Math.floor(t * motion.fps + 1e-6) / motion.fps : t);
      window.render = (t) => spec.render(held(Math.min(Math.max(t, 0), spec.duration)), $, $$);
      window.TEXTS = (t) => {
        window.render(t);
        const frame = stage.getBoundingClientRect();
        return $$("[data-read]").map((el, i) => [el, i]).filter(([el]) => opacityOf(el) >= 0.9).map(([el, i]) => {
          const r = el.getBoundingClientRect();
          return { id: el.id || `text-${i}`, text: (el.dataset.read || el.textContent).trim(), x0: r.left - frame.left, y0: r.top - frame.top, x1: r.right - frame.left, y1: r.bottom - frame.top };
        });
      };
      document.documentElement.dataset.theme = params.get("theme") || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
      fit();
      addEventListener("resize", fit);
      document.fonts.ready.then(() => {
        const fixed = params.get("t");
        const still = fixed !== null || matchMedia("(prefers-reduced-motion: reduce)").matches;
        window.render(fixed === null || fixed === "poster" ? window.POSTER : Number(fixed));
        window.READY = true;
        document.documentElement.dataset.ready = "1";
        if (still) return;
        const hold = spec.hold ?? 1.6;
        const lead = params.has("embed") ? 1.2 : 0;
        let start = null;
        const tick = (now) => {
          if (start === null) start = now;
          const at = ((now - start) / 1000) % (lead + spec.duration + hold);
          window.render(at < lead ? window.POSTER : Math.min(at - lead, spec.duration));
          requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      });
    },
  };
  window.Scene = Scene;
})();
