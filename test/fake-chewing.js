/* Made-up crunching for the tests: a quiet room, then bites that get louder. */
function fakeChewing(rate, seconds = 14, from = .02, to = .35) {
  const out = new Float32Array(rate * seconds), rnd = () => Math.random() * 2 - 1;
  for (let i = 0; i < out.length; i++) out[i] = rnd() * .0015;
  for (let t = 1; t < seconds - .8; t += .62 + rnd() * .12) {
    const g = from * (to / from) ** (t / seconds);
    for (let k = 0; k < 14; k++) {
      const s = Math.floor((t + Math.random() * .13) * rate), d = (.002 + Math.random() * .008) * rate, a = g * (.3 + Math.random() * .7);
      for (let i = 0; i < d * 5 && s + i < out.length; i++) out[s + i] += rnd() * a * Math.exp(-i / d);
    }
  }
  return out;
}
module.exports = { fakeChewing };
