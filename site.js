// Before/after pictures: a short run of frames drawn on a canvas over the still image.
(() => {
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const ease = t => t < .5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2;

  class Scene {
    constructor(el) {
      this.el = el; this.name = el.dataset.scene; this.n = +el.dataset.n;
      this.img = el.querySelector("img"); this.cv = el.querySelector("canvas"); this.cx = this.cv.getContext("2d");
      this.range = el.querySelector("input"); this.t = 1; this.touched = false;
      if (this.range) {
        this.range.addEventListener("input", () => { this.touched = true; cancelAnimationFrame(this.raf); this.paint(this.range.value / 100); this.load().then(() => this.draw(this.range.value / 100), () => {}); });
        el.querySelectorAll("[data-to]").forEach(b => b.addEventListener("click", () => { this.touched = true; this.load().then(() => this.play(+b.dataset.to), () => {}); }));
      }
    }
    load() {
      return this.ready ||= Promise.all(Array.from({ length: this.n }, (_, i) => new Promise((ok, no) => {
        const im = new Image(); im.onload = () => ok(im); im.onerror = no;
        im.src = i === this.n - 1 ? `img/${this.name}-s.webp` : `img/${this.name}/${String(i).padStart(2, "0")}.webp`;
      }))).then(f => { this.f = f; this.cv.width = f[0].naturalWidth; this.cv.height = f[0].naturalHeight; }).catch(err => { this.ready = null; throw err; });
    }
    paint(t) {
      if (this.range) { this.range.value = t * 100; this.range.style.setProperty("--v", t * 100 + "%"); }
      this.el.classList.toggle("early", t < .8);
    }
    draw(t) {
      this.t = t; this.paint(t);
      if (!this.f) return;
      this.el.classList.toggle("live", t < 1);
      if (t >= 1) return;
      const x = t * (this.n - 1), i = Math.floor(x), k = x - i, c = this.cx, w = this.cv.width, h = this.cv.height;
      c.globalCompositeOperation = "copy"; c.globalAlpha = 1 - k; c.drawImage(this.f[i], 0, 0, w, h);
      if (k > 0) { c.globalCompositeOperation = "lighter"; c.globalAlpha = k; c.drawImage(this.f[i + 1], 0, 0, w, h); }
    }
    play(to) {
      cancelAnimationFrame(this.raf);
      const from = this.t, d = 1700 * Math.abs(to - from), t0 = performance.now();
      if (calm || !d) return this.draw(to);
      const step = now => { const u = Math.min(1, (now - t0) / d); this.draw(from + (to - from) * ease(u)); if (u < 1) this.raf = requestAnimationFrame(step); };
      this.raf = requestAnimationFrame(step);
    }
  }

  const map = new Map([...document.querySelectorAll(".scene")].map(el => [el, new Scene(el)]));
  if (calm || navigator.connection?.saveData || !("IntersectionObserver" in window)) return;
  // Fetch the frames early, then run once when the picture is properly in view.
  const near = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    near.unobserve(e.target);
    const s = map.get(e.target);
    s.load().then(() => {
      const r = e.target.getBoundingClientRect(), seen = r.top < innerHeight * .75 && r.bottom > 0;
      if (s.touched || (seen && performance.now() > 1500)) return;   // already being looked at: leave the finished picture
      s.draw(0); view.observe(e.target);
    }).catch(() => {});
  }), { rootMargin: "900px 0px" });
  const view = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { view.unobserve(e.target); const s = map.get(e.target); if (!s.touched) s.play(1); }
  }), { threshold: .45 });
  map.forEach((_, el) => near.observe(el));
})();
