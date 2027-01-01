const test = require('node:test'), assert = require('node:assert');
const { ChewDetector } = require('../public/detector.js');
const { fakeChewing } = require('./fake-chewing.js');
const { fakeIce } = require('./fake-ice.js');
const R = 48000;
function share(x, rate = R) {
  const d = new ChewDetector(rate); let hit = 0, n = 0;
  for (let i = 0; i + 1024 <= x.length; i += 1024, n++) if (d.push(x.subarray(i, i + 1024)).chewing) hit++;
  return hit / n;
}
const room = s => Float32Array.from({ length: R * s }, () => (Math.random() - .5) * .003);
const clicks = (s, gap) => { const x = room(s); for (let t = 1; t < s - .2; t += gap()) for (let i = 0; i < 2000; i++) x[Math.floor(t * R) + i] += (Math.random() - .5) * .3 * Math.exp(-i / 400); return x; };

test('hears chewing', () => assert.ok(share(fakeChewing(R)) > .5));
test('hears chewing at 44.1 kHz', () => assert.ok(share(fakeChewing(44100), 44100) > .5));
test('ignores a quiet room', () => assert.equal(share(room(15)), 0));
test('ignores a ticking clock', () => assert.equal(share(clicks(15, () => 1)), 0));
test('ignores fast tapping', () => assert.equal(share(clicks(15, () => .12 + Math.random() * .06)), 0));
test('ignores a voice', () => {
  const x = room(15);
  for (let i = R; i < x.length; i++) { const t = i / R; if (t % .7 < .3) for (let h = 1; h < 25; h++) x[i] += .03 / h * Math.sin(2 * Math.PI * 140 * h * t); }
  assert.equal(share(x), 0);
});

test('louder chewing reaches higher levels', () => {
  const { pickLevel } = require('../public/levels.js');
  const top = g => { const x = fakeChewing(R, 14, g, g), d = new ChewDetector(R); let m = 0;
    for (let i = 0; i + 1024 <= x.length; i += 1024) { const s = d.push(x.subarray(i, i + 1024)); m = Math.max(m, pickLevel(s, s.over)); } return m; };
  assert.equal(top(.018), 2); assert.equal(top(.3), 3);
});
test('a loud noise that is not chewing never passes ok', () => {
  const { pickLevel } = require('../public/levels.js');
  assert.equal(pickLevel({ chewing: false, talking: true, loud: 0 }, 50), 1);
});
test('hears ice, with several cracks and a jaw thump per bite', () => {
  for (const o of [{}, { gain: .02 }, { gain: .5 }, { bright: .12 }, { spread: [.4, .8], cracks: [4, 10] }]) assert.ok(share(fakeIce(R, o)) > .3);
});
