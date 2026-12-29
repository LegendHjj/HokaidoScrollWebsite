// A quiet wind bed and slowly beating fifths. No audio context or network
// request is needed until the visitor explicitly turns the sound on.
function winterAir(context) {
  const master = context.createGain();
  master.gain.value = 0;
  master.connect(context.destination);

  const noise = context.createBuffer(1, context.sampleRate * 6, context.sampleRate);
  const samples = noise.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  const wind = context.createBufferSource();
  wind.buffer = noise;
  wind.loop = true;
  const filter = context.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 480;
  wind.connect(filter).connect(master);
  wind.start();

  function modulate(param, frequency, amount) {
    const wave = context.createOscillator();
    const depth = context.createGain();
    wave.frequency.value = frequency;
    depth.gain.value = amount;
    wave.connect(depth).connect(param);
    wave.start();
  }

  modulate(filter.frequency, .067, 190);
  [146.83, 220, 293.96, 440.14].forEach((frequency, i) => {
    const tone = context.createOscillator();
    const volume = context.createGain();
    tone.frequency.value = frequency;
    volume.gain.value = .047 / (i + 1);
    modulate(volume.gain, .045 + i * .033, volume.gain.value * .9);
    tone.connect(volume).connect(master);
    tone.start();
  });
  return master.gain;
}

export function setupSound() {
  const button = document.querySelector('#sound');
  const label = document.querySelector('#sound-state');
  if (!window.AudioContext) {
    button.hidden = true;
    return;
  }

  let context, volume, timer;
  let enabled = false;
  const sync = () => {
    if (!context) return;
    clearTimeout(timer);
    const audible = enabled && !document.hidden;
    if (audible) context.resume();
    volume.setTargetAtTime(audible ? .38 : 0, context.currentTime, audible ? .65 : .075);
    if (!audible) timer = setTimeout(() => context.suspend(), 500);
  };

  button.addEventListener('click', () => {
    context ??= new AudioContext();
    volume ??= winterAir(context);
    enabled = !enabled;
    button.setAttribute('aria-pressed', String(enabled));
    label.textContent = enabled ? 'on' : 'off';
    sync();
  });
  document.addEventListener('visibilitychange', sync);
}
