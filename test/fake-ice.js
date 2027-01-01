/* Made-up ice chewing: each bite is a messy run of cracks with a low jaw thump, unevenly timed. */
function fakeIce(rate, { gain = .1, seconds = 16, room = .0015, cracks = [2, 6], spread = [.15, .6], gap = [.5, 1.15], thump = 1, bright = .6 } = {}) {
  const out = new Float32Array(rate * seconds), rnd = () => Math.random() * 2 - 1, r = ([a, b]) => a + Math.random() * (b - a);
  for (let i = 0; i < out.length; i++) out[i] = rnd() * room;
  for (let t = 1; t < seconds - 1.2; t += r(gap)) {
    const g = gain * 10 ** (r([-7, 3]) / 20), len = r(spread), s0 = Math.floor(t * rate), f = r([50, 140]);
    for (let i = 0; i < .12 * rate; i++) out[s0 + i] += thump * g * .8 * Math.sin(2 * Math.PI * f * i / rate) * Math.exp(-i / (.04 * rate));
    for (let k = 0, n = Math.round(r(cracks)); k < n; k++) {
      const s = s0 + Math.floor(Math.random() * len * rate), a = g * r([.3, 1]), d = r([.004, .03]) * rate, ring = r([700, 4000]); let lp = 0;
      for (let i = 0; i < d * 5 && s + i < out.length; i++) { lp += bright * (rnd() - lp); out[s + i] += a * Math.exp(-i / d) * (lp + .4 * Math.sin(2 * Math.PI * ring * i / rate)); }
    }
  }
  return out;
}
module.exports = { fakeIce };
