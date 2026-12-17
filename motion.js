import run from "./run13.json";
import wave from "./wave13.json";
// World-space bone endpoints baked at 60/30 Hz, including the loop blend.
function motion(clip) {
  const { names, samples } = clip,
    offset = new Map(names.map((name, i) => [name, i * 3]));
  return (phase) => {
    const p = ((((phase / (2 * Math.PI)) % 1) + 1) % 1) * samples.length;
    const i = Math.floor(p),
      f = p - i,
      a = samples[i],
      b = samples[(i + 1) % samples.length];
    return (name) => {
      const start = offset.get(name);
      return [0, 1, 2].map(
        (k) => (a[start + k] * (1 - f) + b[start + k] * f) / 10000,
      );
    };
  };
}
export const runningPose = motion(run),
  wavingPose = motion(wave);
