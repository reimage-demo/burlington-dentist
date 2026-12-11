// Only microphone input is read. The output stays silent.
class VoiceCapture extends AudioWorkletProcessor {
  constructor() {
    super();
    this.samples = new Float32Array(2048);
    this.used = 0;
    this.running = true;
    this.port.onmessage = () => {
      this.running = false;
      if (this.used) this.port.postMessage(this.samples.slice(0, this.used));
      this.port.postMessage("end");
    };
  }
  process(inputs) {
    if (!this.running) return false;
    const mono = inputs[0][0];
    if (mono) for (const sample of mono) {
      this.samples[this.used++] = sample;
      if (this.used === this.samples.length) {
        this.port.postMessage(this.samples);
        this.used = 0;
      }
    }
    return true;
  }
}
registerProcessor("story-voice-capture", VoiceCapture);
