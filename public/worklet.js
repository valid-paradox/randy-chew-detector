// Collects mic audio into 1024-sample blocks for the detector.
registerProcessor('blocks', class extends AudioWorkletProcessor {
  constructor() { super(); this.buf = new Float32Array(1024); this.i = 0; }
  process([input]) {
    const x = input[0];
    if (x) for (const v of x) {
      this.buf[this.i++] = v;
      if (this.i === 1024) { this.port.postMessage(this.buf.slice()); this.i = 0; }
    }
    return true;
  }
});
