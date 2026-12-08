/** Oleaje, un acorde de fondo y campanas, sintetizados en el navegador (sin archivos de audio). */
import type { AmbientSound } from '../../application/sound';

const NOTES = [523.25, 587.33, 659.25, 783.99, 880];

export class WebAudioAmbient implements AmbientSound {
  private context?: AudioContext;
  private master?: GainNode;
  private on = false;

  isOn = () => this.on;

  async toggle(): Promise<boolean> {
    if (!this.context) this.build();
    const context = this.context!;
    this.on = !this.on;
    if (this.on) await context.resume();
    this.master!.gain.setTargetAtTime(this.on ? 0.5 : 0, context.currentTime, 0.4);
    return this.on;
  }

  chime(step: number): void {
    if (!this.on || !this.context) return;
    const now = this.context.currentTime;
    const oscillator = this.context.createOscillator();
    const gain = this.context.createGain();
    oscillator.frequency.value = NOTES[Math.abs(step) % NOTES.length]!;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.18, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.6);
    oscillator.connect(gain).connect(this.master!);
    oscillator.start(now);
    oscillator.stop(now + 1.7);
  }

  private build(): void {
    const context = new AudioContext();
    const master = context.createGain();
    master.gain.value = 0;
    master.connect(context.destination);

    // Oleaje: ruido filtrado cuyo volumen sube y baja lentamente.
    const buffer = context.createBuffer(1, context.sampleRate * 4, context.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < data.length; i++) {
      last = (last + (Math.random() * 2 - 1) * 0.02) / 1.02;
      data[i] = last * 3;
    }
    const sea = context.createBufferSource();
    sea.buffer = buffer;
    sea.loop = true;
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 520;
    const swell = context.createGain();
    swell.gain.value = 0.45;
    const rhythm = context.createOscillator();
    rhythm.frequency.value = 0.12;
    const depth = context.createGain();
    depth.gain.value = 0.25;
    rhythm.connect(depth).connect(swell.gain);
    sea.connect(filter).connect(swell).connect(master);
    sea.start();
    rhythm.start();

    for (const frequency of [65.4, 98, 130.8]) {
      const voice = context.createOscillator();
      voice.frequency.value = frequency;
      const volume = context.createGain();
      volume.gain.value = 0.035;
      voice.connect(volume).connect(master);
      voice.start();
    }

    this.context = context;
    this.master = master;
  }
}
