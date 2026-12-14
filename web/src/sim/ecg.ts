/**
 * A synthetic lead-II-like ECG, built from the same events that drive the
 * mechanics — so the strip always tells the truth about the simulated rhythm.
 * It is a schematic, not a body-surface model: waves are Gaussian bumps whose
 * timing and width come from the rhythm engine and conduction patterns.
 *
 *  P    from each atrial event (inverted when retrograde); absent in AF, which
 *       shows fibrillatory waves instead; flutter shows a sawtooth
 *  QRS  width from the beat's activation spread; wide beats get a broad,
 *       notched complex; paced beats a pacing spike
 *  T    timed by the QT (Bazett), discordant after wide beats
 */
import type { AtrialEvent, RhythmParams, VentricularEvent } from "./rhythm";

const g = (t: number, centre: number, width: number) => Math.exp(-(((t - centre) / width) ** 2));

export function ecgValue(t: number, atrial: readonly AtrialEvent[], ventricular: readonly VentricularEvent[], r: RhythmParams): number {
  let y = 0;
  const organisedAtria = r.ventricular !== "vf";

  if (r.atrial === "af" && r.ventricular !== "svt" && r.ventricular !== "junctional") {
    y += 0.045 * Math.sin(2 * Math.PI * 6.3 * t) + 0.03 * Math.sin(2 * Math.PI * 7.9 * t + 1.3) + 0.02 * Math.sin(2 * Math.PI * 4.7 * t + 0.4);
  } else if (r.atrial === "flutter") {
    const phase = (t * r.flutterRate) / 60;
    y += -0.18 * (phase - Math.floor(phase) - 0.5); // negative sawtooth "F" waves
  } else if (organisedAtria) {
    for (const a of atrial) {
      if (a.t < t - 0.3 || a.t > t + 0.1) continue;
      y += (a.kind === "retrograde" ? -0.12 : 0.15) * g(t, a.t + 0.045, 0.022);
    }
  }

  if (r.ventricular === "vf") {
    return y + 0.38 * Math.sin(2 * Math.PI * 4.6 * t + 1.5 * Math.sin(2 * Math.PI * 0.6 * t)) * (0.6 + 0.4 * Math.sin(2 * Math.PI * 0.35 * t));
  }

  for (const v of ventricular) {
    const dt = t - v.t;
    if (dt < -0.05 || dt > 0.8) continue;
    const q = Math.max(0.06, v.pattern.qrs);
    const wide = q >= 0.12 || v.kind === "pvc" || v.kind === "vt";
    if (v.pattern.paced) y += 1.4 * g(t, v.t, 0.0015);
    // Low voltage (fluid or infiltrate between heart and electrodes) and alternans (a swinging heart).
    const k = r.qrsVoltage * (1 + r.qrsAlternans * (v.n % 2 === 0 ? 1 : -1));
    if (!wide) {
      y += k * (-0.1 * g(t, v.t + 0.12 * q, 0.07 * q) + 1.0 * g(t, v.t + 0.42 * q, 0.13 * q) - 0.25 * g(t, v.t + 0.75 * q, 0.09 * q));
    } else {
      // Broad, notched complex with a slurred upstroke.
      y += k * (0.75 * g(t, v.t + 0.33 * q, 0.16 * q) + 0.85 * g(t, v.t + 0.66 * q, 0.15 * q));
    }
    const qt = r.qtc * Math.sqrt(Math.max(0.3, v.rr));
    y += (wide ? -0.32 : 0.28) * g(t, v.t + 0.78 * qt, 0.055 + 0.1 * (qt - 0.35));
  }
  return y;
}
