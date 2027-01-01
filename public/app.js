const $ = id => document.getElementById(id);
const NOTE = $('note').textContent;
let run = null, shown = null;

/* ---- pictures: a GIF per level, or the drawn mouth until there is one ---- */
const W = [74, 82, 92, 92, 82, 74];
const row = y => { let x = 400 - (W.reduce((a, b) => a + b) + 20) / 2; return W.map(w => { const r = `<rect x="${x}" y="${y}" width="${w}" height="120" rx="18"/>`; x += w + 4; return r; }).join(''); };
$('upper').innerHTML = row(20); $('lower').innerHTML = row(0);
function drawMouth(h) {
  $('clip').setAttribute('d', `M110 180Q400 130 690 180Q400 ${200 + 2 * h} 110 180Z`);
  $('lips').setAttribute('d', `M40 178C150 120 260 40 340 46Q375 50 400 72Q425 50 460 46C540 40 650 120 760 178C640 ${240 + h * 1.25} 520 ${262 + h * 1.25} 400 ${262 + h * 1.25}S160 ${240 + h * 1.25} 40 178Z`);
  $('shine').setAttribute('d', `M300 ${232 + h * 1.12}Q400 ${244 + h * 1.12} 500 ${232 + h * 1.12}`);
  $('lower').setAttribute('transform', `translate(0 ${150 + h * .78})`);
  $('tongue').setAttribute('cy', 215 + h * .95);
}
for (const l of LEVELS) { // load up front so levels switch instantly
  l.img = new Image();
  l.img.onload = () => { l.ready = true; if (shown === LEVELS.indexOf(l)) { shown = null; show(LEVELS.indexOf(l)); } };
  l.img.src = l.gif;
}
function show(n) { // n: 0 to 3, or 'off'
  if (n === shown) return; shown = n;
  const l = LEVELS[n];
  document.body.dataset.level = n;
  $('status').textContent = l ? l.name : 'Detector off';
  $('gif').hidden = !l?.ready; $('mouth').toggleAttribute('hidden', !!l?.ready);
  if (l?.ready) $('gif').src = l.gif; else drawMouth(l ? l.mouth : 4);
}

/* ---- listening ---- */
function onBlock(x) {
  if (!run) return;
  const s = run.det.push(x), now = performance.now();
  run.recent = Math.max(s.over, run.recent - .4);
  const n = pickLevel(s, run.recent);
  // go up at once, come down only after the quieter level has lasted
  if (n >= run.level) { run.level = n; run.since = now; }
  else if (now - run.since > 2500) { run.level = n; run.since = now; }
  show(run.level);
}
async function on() {
  $('power').disabled = true; $('note').textContent = NOTE;
  const ctx = new (window.AudioContext || window.webkitAudioContext)(); let stream;
  try {
    await ctx.resume();
    // Noise suppression would remove chewing, so ask for the raw microphone.
    stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
    await ctx.audioWorklet.addModule('worklet.js');
    const node = new AudioWorkletNode(ctx, 'blocks', { channelCount: 1, channelCountMode: 'explicit' });
    node.port.onmessage = e => onBlock(e.data);
    ctx.createMediaStreamSource(stream).connect(node).connect(ctx.destination);
    run = { ctx, stream, det: new ChewDetector(ctx.sampleRate), recent: 0, level: 0, since: 0 };
    stream.getAudioTracks()[0].onended = () => { if (run?.ctx === ctx) off('The microphone was disconnected. Reconnect it and turn the detector on again.'); };
    $('power').setAttribute('aria-checked', 'true'); $('label').textContent = 'Detector on';
    show(0); keepAwake();
  } catch (e) {
    stream?.getTracks().forEach(t => t.stop()); ctx.close(); run = null;
    $('note').textContent = e.name === 'NotAllowedError' ? 'Microphone access is blocked. Allow it for this site in your browser settings, then try again.'
      : e.name === 'NotFoundError' ? 'No microphone was found. Connect one, then try again.'
      : 'The microphone could not be opened. Close other apps that use it, or try another browser.';
  }
  $('power').disabled = false;
}
function off(note = NOTE) {
  run.stream.getTracks().forEach(t => t.stop()); run.ctx.close(); run.lock?.release(); run = null;
  $('power').setAttribute('aria-checked', 'false'); $('label').textContent = 'Turn detector on'; $('note').textContent = note;
  show('off');
}
async function keepAwake() { const r = run; try { const l = await navigator.wakeLock.request('screen'); if (run === r) r.lock = l; else l.release(); } catch {} }
document.addEventListener('visibilitychange', () => { if (!document.hidden && run) { run.ctx.resume(); keepAwake(); } });
$('power').onclick = () => run ? off() : on();
if (!navigator.mediaDevices?.getUserMedia) { $('power').disabled = true; $('note').textContent = 'This browser can’t use the microphone here. It needs a current browser and an https address.'; }
show('off');
