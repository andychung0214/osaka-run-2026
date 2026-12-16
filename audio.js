import { spans } from "./crossings";
export function ambience(button) {
  let context,
    master,
    wind,
    crowd,
    river,
    noise,
    enabled = false,
    next = 0,
    active = false;
  function source(filter, hz, loop, out) {
    const node = context.createBufferSource(),
      eq = context.createBiquadFilter(),
      gain = context.createGain();
    node.buffer = noise;
    node.loop = loop;
    eq.type = filter;
    eq.frequency.value = hz;
    gain.gain.value = 0;
    node.connect(eq).connect(gain).connect(out);
    node.start();
    return { node, gain: gain.gain };
  }
  function init() {
    context = new AudioContext();
    master = context.createGain();
    master.gain.value = 0.58;
    master.connect(context.destination);
    noise = context.createBuffer(1, context.sampleRate * 4, context.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    wind = source("lowpass", 350, true, master).gain;
    crowd = source("bandpass", 780, true, master).gain;
    river = source("highpass", 2200, true, master).gain;
  }
  let latest = [false, 0, 0, 0];
  function update(playing, m, weather, speed) {
    latest = [playing, m, weather, speed];
    if (!context) return;
    const running = playing && enabled && !document.hidden;
    if (active !== running) {
      active = running;
      if (active) {
        context.resume();
        next = 0;
      } else context.suspend();
    }
    if (!active) return;
    const now = context.currentTime;
    if (now < next) return;
    const bridge = spans.some(([a, b]) => a <= m && m <= b);
    wind.setTargetAtTime(weather === 1 ? 0.19 : 0.1, now, 0.2);
    crowd.setTargetAtTime(
      bridge ? 0.012 : 0.042 + 0.02 * Math.sin(m * 0.033),
      now,
      0.2,
    );
    river.setTargetAtTime(bridge ? 0.023 : 0, now, 0.18);
    const hit = source("lowpass", bridge ? 350 : 210, false, master);
    hit.gain.setValueAtTime(0.002, now);
    hit.gain.linearRampToValueAtTime(0.85, now + 0.009);
    hit.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    hit.node.stop(now + 0.15);
    const scuff = source("bandpass", 1640, false, master);
    scuff.gain.setTargetAtTime(0.09, now, 0.008);
    scuff.gain.setTargetAtTime(0, now + 0.025, 0.027);
    scuff.node.stop(now + 0.16);
    next = now + 1 / Math.min(3.25, 2.05 + speed * 0.33);
  }
  button.onclick = () => {
    if (!context) init();
    enabled = !enabled;
    button.textContent = enabled ? "音效開" : "音效關";
    button.setAttribute("aria-pressed", String(enabled));
    if (!latest[0]) context.suspend();
    update(...latest);
  };
  return update;
}
