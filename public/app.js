const $ = id => document.getElementById(id);
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
let saved = {}; try { saved = JSON.parse(localStorage.chew || '{}'); } catch {}
for (const id of ['limit', 'sense', 'alert']) if (saved[id]) $(id).value = saved[id];
let log = saved.log || [], run = null, open = 24, target = 24, bars = [], lastUi = 0;

const save = () => { try { localStorage.chew = JSON.stringify({ limit: $('limit').value, sense: $('sense').value, alert: $('alert').value, log }); } catch {} };
const say = (title, detail) => { if ($('status').textContent !== title) $('status').textContent = title; if ($('detail').textContent !== detail) $('detail').textContent = detail; };

/* ---- mouth ---- */
const W = [74, 82, 92, 92, 82, 74];
const row = y => { let x = 400 - (W.reduce((a, b) => a + b) + 20) / 2; return W.map(w => { const r = `<rect x="${x}" y="${y}" width="${w}" height="120" rx="18"/>`; x += w + 4; return r; }).join(''); };
$('upper').innerHTML = row(20); $('lower').innerHTML = row(0);
function drawMouth(h) {
  const inner = `M110 180Q400 ${130} 690 180Q400 ${200 + 2 * h} 110 180Z`;
  $('clip').setAttribute('d', inner);
  $('lips').setAttribute('d', `M40 178C150 120 260 40 340 46Q375 50 400 72Q425 50 460 46C540 40 650 120 760 178C640 ${240 + h * 1.25} 520 ${262 + h * 1.25} 400 ${262 + h * 1.25}S160 ${240 + h * 1.25} 40 178Z`);
  $('shine').setAttribute('d', `M300 ${232 + h * 1.12}Q400 ${244 + h * 1.12} 500 ${232 + h * 1.12}`);
  $('lower').setAttribute('transform', `translate(0 ${150 + h * .78})`);
  $('tongue').setAttribute('cy', 215 + h * .95);
}

/* ---- loudness strip ---- */
function drawStrip() {
  const c = $('strip'), r = devicePixelRatio || 1, w = c.clientWidth, h = c.clientHeight;
  if (c.width !== Math.round(w * r)) { c.width = w * r; c.height = h * r; }
  const g = c.getContext('2d'), ink = getComputedStyle(document.body).color, y = v => h - 8 - Math.min(v, 50) / 50 * (h - 16);
  g.setTransform(r, 0, 0, r, 0, 0); g.clearRect(0, 0, w, h);
  const n = 280, bw = w / n, lim = +$('limit').value;
  g.fillStyle = ink;
  bars.slice(-n).forEach((v, i, a) => { g.globalAlpha = v > lim ? 1 : .4; g.fillRect(w - (a.length - i) * bw, y(v), Math.max(1, bw - .6), h - 8 - y(v)); });
  g.globalAlpha = 1; g.fillRect(0, y(lim), w, 2);
  g.font = '600 14px Figtree, system-ui, sans-serif'; g.fillText('Your limit', 12, y(lim) > 30 ? y(lim) - 7 : y(lim) + 18);
}
function frame() {
  open += (target - open) * (still ? 1 : .35); drawMouth(open); drawStrip();
  if (run) requestAnimationFrame(frame);
}

/* ---- alerts ---- */
function alertNow() {
  const kind = $('alert').value, ctx = run.ctx;
  navigator.vibrate?.(200);
  if (kind === 'none') return;
  run.deaf = performance.now() + 2200; // don't listen to our own alert
  if (kind === 'voice' && window.speechSynthesis) return speechSynthesis.speak(new SpeechSynthesisUtterance('Mouth closed, please'));
  [660, 880].forEach((f, i) => {
    const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + i * .22;
    o.frequency.value = f; g.gain.setValueAtTime(.25, t); g.gain.exponentialRampToValueAtTime(.001, t + .6);
    o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + .6);
  });
}

/* ---- listening ---- */
function onBlock(x) {
  if (!run) return;
  const now = performance.now();
  if (now < run.deaf) { run.wasDeaf = true; return; }
  const d = run.det;
  if (run.wasDeaf) { run.wasDeaf = false; d.chews = []; d.burst = null; }
  d.burstDb = +$('sense').value;
  const s = d.push(x), lim = +$('limit').value, over = s.chewing && s.loud > lim;
  bars.push(s.over); if (bars.length > 300) bars.shift();
  target = 24 + Math.min(s.over, 45) * 2.1;
  if (over) {
    if (!run.caught) {
      run.caught = { at: Date.now(), loud: s.loud };
      if (!run.demo) { log.unshift(run.caught); log = log.slice(0, 100); }
    }
    run.caught.loud = Math.max(run.caught.loud, s.loud); run.lastOver = now;
    if (now - run.alerted > 15000) { run.alerted = now; alertNow(); }
    if (!run.demo) { save(); drawLog(); }
  } else if (run.caught && now - run.lastOver > 6000) run.caught = null;

  const hot = over || !!run.caught && now - run.lastOver < 2500;
  document.body.classList.toggle('hot', hot);
  if (now - lastUi < 200 && !hot) return; lastUi = now;
  const who = run.demo ? 'Demo: made-up crunching. ' : '';
  if (hot) say('Too loud!', `${who}That chewing is over your limit.`);
  else if (d.n < 12) say('Listening to the room…', 'Keep quiet for a second so it can learn the background noise.');
  else if (s.chewing) say('Someone is chewing', `${who}It’s under your limit, so no alert.`);
  else if (s.talking) say('Just talking', `${who}Voices are ignored.`);
  else say('No chewing', `${who}Listening. Keep this screen open.`);
  $('loud').textContent = s.chewing ? `${Math.round(s.loud)} dB` : '–';
  $('rate').textContent = s.chewing ? Math.round(s.rate) : '–';
}

async function begin(demo) {
  stop(); $('start').disabled = $('demo').disabled = true;
  const ctx = new (window.AudioContext || window.webkitAudioContext)(); let stream;
  try {
    await ctx.resume();
    // Noise suppression would remove chewing, so ask for the raw microphone.
    if (!demo) stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
    await ctx.audioWorklet.addModule('worklet.js');
    const node = new AudioWorkletNode(ctx, 'blocks', { channelCount: 1, channelCountMode: 'explicit' });
    node.port.onmessage = e => onBlock(e.data); node.connect(ctx.destination);
    run = { ctx, stream, demo, det: new ChewDetector(ctx.sampleRate), deaf: 0, alerted: -1e9, lastOver: 0 };
    if (demo) {
      const data = fakeChewing(ctx.sampleRate), b = ctx.createBuffer(1, data.length, ctx.sampleRate); b.copyToChannel(data, 0);
      const src = ctx.createBufferSource(); src.buffer = b; src.connect(node); src.connect(ctx.destination);
      src.onended = () => run?.ctx === ctx && stop('That was the demo', 'Press Start to listen to the real table.'); src.start();
    } else {
      ctx.createMediaStreamSource(stream).connect(node);
      stream.getAudioTracks()[0].onended = () => run?.ctx === ctx && stop('Microphone disconnected', 'Reconnect it, then press Start.');
      lockScreen();
    }
    bars = []; $('start').textContent = 'Stop'; frame();
  } catch (e) {
    stream?.getTracks().forEach(t => t.stop()); ctx.close(); run = null;
    say('Can’t hear anything', e.name === 'NotAllowedError' ? 'Microphone access is blocked. Allow it for this site in your browser settings, then press Start.'
      : e.name === 'NotFoundError' ? 'No microphone was found. Connect one, then press Start.'
      : 'The microphone could not be opened. Close other apps that use it, or try another browser.');
  }
  $('start').disabled = $('demo').disabled = false;
}
function stop(title = 'Stopped', detail = 'The microphone is off. Press Start to listen again.') {
  if (!run) return;
  run.stream?.getTracks().forEach(t => t.stop()); run.ctx.close(); run.lock?.release(); run = null; target = open = 24;
  document.body.classList.remove('hot'); $('start').textContent = 'Start listening'; $('loud').textContent = $('rate').textContent = '–';
  say(title, detail); drawMouth(24); drawStrip();
}
async function lockScreen() { const r = run; try { const l = await navigator.wakeLock.request('screen'); if (run === r) r.lock = l; else l.release(); } catch {} }
document.addEventListener('visibilitychange', () => { if (!document.hidden && run && !run.demo) { run.ctx.resume(); lockScreen(); } });

/* ---- page ---- */
function drawLog() {
  $('count').textContent = log.length; $('empty').hidden = log.length > 0; $('clear').hidden = !log.length;
  $('log').replaceChildren(...log.map(e => {
    const li = document.createElement('li'), a = document.createElement('span'), b = document.createElement('strong');
    a.textContent = new Date(e.at).toLocaleString([], { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
    b.textContent = `${Math.round(e.loud)} dB over the room`; li.append(a, b); return li;
  }));
}
const showLimit = () => { $('limitOut').textContent = `${$('limit').value} dB`; drawStrip(); };
$('start').onclick = () => run ? stop() : begin(false);
$('demo').onclick = () => begin(true);
$('clear').onclick = () => { log = []; save(); drawLog(); };
$('limit').oninput = () => { showLimit(); save(); };
$('sense').onchange = $('alert').onchange = save;
addEventListener('resize', drawStrip);
if (!navigator.mediaDevices?.getUserMedia) { $('start').disabled = true; say('No microphone here', 'This browser can’t use the microphone on this page. It needs a current browser and an https address.'); }
drawMouth(24); drawLog(); showLimit();
