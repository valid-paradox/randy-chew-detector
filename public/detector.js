/* Chew detector. Feed it mono audio blocks of 1024 samples.
   A chew is a run of unpitched cracks or smacks lasting up to a second. Cracks close
   together count as one chew, since one bite of ice can crack several times. Chewing is
   three or more chews at jaw speed (0.35 to 1.7 s apart), not perfectly even (a clock is). */
class ChewDetector {
  constructor(rate, burstDb = 7) {
    this.rate = rate; this.burstDb = burstDb; this.t = 0;
    this.n = 0; this.hi = null; this.lo = null;      // noise floors, dB
    this.x1 = this.x2 = this.y1 = this.y2 = 0;
    const w = 2 * Math.PI * 1000 / rate, a = Math.sin(w) / 1.414, c = Math.cos(w), d = 1 + a; // high-pass 1 kHz
    this.c = [(1 + c) / 2 / d, -(1 + c) / d, (1 + c) / 2 / d, -2 * c / d, (1 - a) / d];
    this.dec = Math.max(1, Math.round(rate / 8000)); this.low = [];
    this.burst = null; this.chews = []; this.voicedAt = -9; this.voiced = []; this.run = 0;
  }
  push(x) {
    const [b0, b1, b2, a1, a2] = this.c, N = x.length, dt = N / this.rate;
    this.t += dt; this.n++;
    let e = 0;
    for (let i = 0; i < N; i++) {
      const y = b0 * x[i] + b1 * this.x1 + b2 * this.x2 - a1 * this.y1 - a2 * this.y2;
      this.x2 = this.x1; this.x1 = x[i]; this.y2 = this.y1; this.y1 = y; e += y * y;
    }
    const block = [];
    for (let i = 0; i + this.dec <= N; i += this.dec) {
      let s = 0; for (let j = 0; j < this.dec; j++) s += x[i + j];
      block.push(s / this.dec);
    }
    let le = 0; for (const v of block) le += v * v;
    this.low = this.low.concat(block).slice(-2 * block.length);
    const db = v => Math.max(-90, 10 * Math.log10(v + 1e-12));
    const hi = db(e / N), lo = db(le / block.length);
    if (this.n < 12) { // settle on the room first
      this.hi = this.hi === null ? hi : Math.max(hi, this.hi * .7 + hi * .3);
      this.lo = this.lo === null ? lo : Math.max(lo, this.lo * .7 + lo * .3);
      return this.state(0, false);
    }
    const long = this.burst && this.t - this.burst.start > 1;
    const track = (f, v, up) => v < f ? f + .1 * (v - f) : f + Math.min(up * dt, .1 * (v - f));
    this.hi = track(this.hi, hi, long ? 6 : .5); this.lo = track(this.lo, lo, .8);
    const over = hi - this.hi;

    // pitch means a voice: ignore bursts around it
    const voiced = lo - this.lo > 8 && this.pitch() > .6;
    this.voiced.push(voiced); if (this.voiced.length > 70) this.voiced.shift();
    this.run = voiced ? this.run + 1 : 0;
    if (this.run > 4) { this.voicedAt = this.t; while (this.chews.length && this.t - this.chews.at(-1).end < .25) this.chews.pop(); }

    if (this.burst) {
      const b = this.burst;
      if (over > b.peak) b.peak = over;
      if (over > Math.max(this.burstDb * .6, b.peak - 14)) b.last = this.t;
      else if (this.t - b.last > .1) {
        if (b.start - this.voicedAt > .3) this.add(b);
        this.burst = null;
      }
    } else if (over > this.burstDb) this.burst = { start: this.t, last: this.t, peak: over };
    while (this.chews.length && this.t - this.chews[0].t > 7) this.chews.shift();
    return this.state(over, voiced);
  }
  add(b) {
    const c = this.chews.at(-1);
    if (c && b.start - c.end < .22) { c.end = b.last; c.peak = Math.max(c.peak, b.peak); }
    else this.chews.push({ t: b.start, end: b.last, peak: b.peak });
  }
  // How strongly the sound repeats at a voice's pitch. The repeat must be a real peak after
  // a dip, and lows are turned down first: otherwise the thump of a jaw passes for a voice.
  pitch() {
    const s = this.low.map((v, i, a) => i ? v - a[i - 1] : 0), r = this.rate / this.dec, lo = Math.floor(r / 400), hi = Math.ceil(r / 80), M = s.length - hi;
    if (M < 50) return 0;
    let best = 0, dip = 1, e0 = 0; for (let i = 0; i < M; i++) e0 += s[i] * s[i];
    for (let l = lo; l <= hi; l++) {
      let c = 0, e1 = 0; for (let i = 0; i < M; i++) { c += s[i] * s[i + l]; e1 += s[i + l] * s[i + l]; }
      const v = c / Math.sqrt(e0 * e1 + 1e-20);
      if (v < dip) dip = v; else if (v - dip > .4) best = Math.max(best, v);
    }
    return best;
  }
  state(over, voiced) {
    const c = this.chews.filter(k => k.end - k.t < 1), gaps = []; for (let i = 1; i < c.length; i++) gaps.push(c[i].t - c[i - 1].t);
    const mid = a => [...a].sort((p, q) => p - q)[a.length >> 1];
    const talking = this.voiced.filter(Boolean).length > 10;
    let chewing = false, loud = 0, rate = 0;
    if (gaps.length >= 2 && this.t - c.at(-1).end < 2) {
      const m = mid(gaps), mean = gaps.reduce((a, b) => a + b) / gaps.length;
      const cv = Math.sqrt(gaps.reduce((a, b) => a + (b - mean) ** 2, 0) / gaps.length) / mean;
      // clicks and ticks are over in an instant; chews are not
      const full = mid(c.map(k => k.end - k.t)) >= .04;
      chewing = full && m > .35 && m < 1.7 && cv > .035 && cv < .8;
      loud = mid(c.slice(-4).map(k => k.peak)); rate = 60 / m;
    }
    return { t: this.t, over: Math.max(0, over), chewing, loud: chewing ? loud : 0, rate, chews: c, talking };
  }
}

if (typeof module !== 'undefined') module.exports = { ChewDetector };
