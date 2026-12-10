// Resample AudioWorklet input from hardware sampleRate to 16 kHz mono 16-bit PCM frames (128 ms = 2048 samples).
const TARGET_RATE = 16000;
const FRAME_SAMPLES = 2048;

class LivePcm extends AudioWorkletProcessor {
  constructor() {
    super();
    this.frame = new Int16Array(FRAME_SAMPLES);
    this.offset = 0;
    this.sumSq = 0;
    this.ratio = sampleRate / TARGET_RATE;
    this.srcPos = 0;
    this.prevSample = 0;
  }

  process(inputs) {
    const samples = inputs[0]?.[0];
    if (!samples || samples.length === 0) return true;

    const len = samples.length;
    while (this.srcPos < len) {
      const idx = Math.floor(this.srcPos);
      const frac = this.srcPos - idx;
      const s0 = idx === 0 ? (this.srcPos < 0 ? this.prevSample : samples[0]) : samples[idx];
      const s1 = idx + 1 < len ? samples[idx + 1] : samples[len - 1];
      const interpolated = idx < 0
        ? this.prevSample + (samples[0] - this.prevSample) * (this.srcPos + 1)
        : s0 + (s1 - s0) * frac;

      const clamped = Math.max(-1, Math.min(1, interpolated));
      this.sumSq += clamped * clamped;
      this.frame[this.offset++] = Math.round(clamped * 32767);

      if (this.offset === FRAME_SAMPLES) {
        const rms = Math.sqrt(this.sumSq / FRAME_SAMPLES);
        this.port.postMessage({ pcm: this.frame.buffer, rms }, [this.frame.buffer]);
        this.frame = new Int16Array(FRAME_SAMPLES);
        this.offset = 0;
        this.sumSq = 0;
      }

      this.srcPos += this.ratio;
    }

    this.prevSample = samples[len - 1];
    this.srcPos -= len;
    return true;
  }
}

registerProcessor("live-pcm", LivePcm);
