// Filter two noise bands at different rates to evoke an incoming swell and foam.
export function connectSound(button: HTMLButtonElement) {
  if (!window.AudioContext) {
    button.hidden = true;
    return;
  }
  let ctx: AudioContext | undefined, output: GainNode;
  let running = false,
    timer = 0;
  function setup() {
    const audio = new AudioContext();
    output = audio.createGain();
    output.gain.value = 0;
    output.connect(audio.destination);
    const buffer = audio.createBuffer(2, 4 * audio.sampleRate, audio.sampleRate);
    for (let c = 0; c < 2; c++) {
      const data = buffer.getChannelData(c);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    for (const [cutoff, depth, speed, volume] of [
      [480, 260, 0.11, 0.21],
      [1900, 1060, 0.087, 0.045],
    ]) {
      const source = audio.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      const filter = audio.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = cutoff;
      const lfo = audio.createOscillator();
      lfo.frequency.value = speed;
      const modulation = audio.createGain();
      modulation.gain.value = depth;
      lfo.connect(modulation).connect(filter.frequency);
      const gain = audio.createGain();
      gain.gain.value = volume;
      source.connect(filter).connect(gain).connect(output);
      lfo.start();
      source.start(0, cutoff / 1000);
    }
    return audio;
  }
  async function sync() {
    if (!ctx) return;
    clearTimeout(timer);
    if (running && !document.hidden) {
      await ctx.resume();
      if (running && !document.hidden) output.gain.setTargetAtTime(0.86, ctx.currentTime, 0.45);
    } else {
      output.gain.setTargetAtTime(0, ctx.currentTime, 0.08);
      timer = window.setTimeout(() => ctx?.suspend(), 500);
    }
  }
  button.onclick = async () => {
    try {
      ctx ??= setup();
      running = !running;
      await sync();
      button.setAttribute('aria-pressed', String(running));
      document.getElementById('sound-state')!.textContent = document.documentElement.lang === 'en' ? (running ? 'On' : 'Off') : (running ? '开' : '关');
    } catch {
      button.hidden = true;
    }
  };
  document.addEventListener('visibilitychange', sync);
}
