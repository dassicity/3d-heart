/**
 * The Explain-mode highlight, drawn on top of any colour mode.
 *
 * Every heart material gets the same small shader addition. Each fragment
 * carries a level: 2 = the condition's site (pulses), 1 = a part it affects
 * (steady), 0 = anything else. While a condition is explained, level-0
 * surfaces fade toward the background ("dim the rest"), and highlighted ones
 * keep their colour and gain a dark rim, the site's rim and tone pulsing.
 * Faded surfaces are also stippled open (screen-door transparency: an even
 * scatter of fragments is dropped), so a highlighted valve, septum or node
 * inside the heart shows through the walls in front of it, without the
 * depth-sorting artefacts of true transparency. The
 * level is per vertex on meshes that can light up in pieces (ventricle
 * segments, part of the aorta) and per material otherwise (a leaflet set,
 * the pericardium).
 *
 * Nothing here changes a colour mode's colours: the encoding stays readable
 * underneath, so the highlight works in side, pressure, activation, wall
 * motion and oxygen colours alike, and through cut planes.
 */
import * as THREE from "three";

/** Shared by every patched material. */
export const HIGHLIGHT_UNIFORMS = {
  /** 1 while a condition is being explained. */
  uHlActive: { value: 0 },
  /** How far unhighlighted surfaces fade toward the background (0–1). */
  uHlDim: { value: 0.72 },
  /** Share of a faded surface's fragments dropped, so what is inside shows through (0–1). */
  uHlSeeThrough: { value: 0.6 },
  /** 0–1, the site's pulse. */
  uHlPulse: { value: 0 },
  uHlRim: { value: new THREE.Color("#0b1026") },
  uHlBackground: { value: new THREE.Color("#fcfcfe") },
};

export interface HighlightHandle {
  /** The level of a whole-material part (ignored where levels are per vertex). */
  level: { value: number };
}

const PER_VERTEX = "HL_PER_VERTEX";

/**
 * Add the highlight to a material. With `perVertex`, the geometry must carry
 * a float attribute `highlight` (see `highlightAttribute`).
 */
export function patchHighlight(material: THREE.Material, perVertex: boolean): HighlightHandle {
  const level = { value: 0 };
  material.defines = { ...(material.defines ?? {}), ...(perVertex ? { [PER_VERTEX]: "" } : {}) };
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, HIGHLIGHT_UNIFORMS, { uHlLevel: level });
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        `#include <common>
#ifdef ${PER_VERTEX}
attribute float highlight;
varying float vHighlight;
#endif`,
      )
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
#ifdef ${PER_VERTEX}
vHighlight = highlight;
#endif`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
uniform float uHlActive;
uniform float uHlDim;
uniform float uHlSeeThrough;
uniform float uHlPulse;
uniform float uHlLevel;
uniform vec3 uHlRim;
uniform vec3 uHlBackground;
#ifdef ${PER_VERTEX}
varying float vHighlight;
#endif
// Interleaved gradient noise: an even, grid-free threshold for the stipple, 0–1.
float hlNoise(vec2 p) { return fract(52.9829189 * fract(dot(floor(p), vec2(0.06711056, 0.00583715)))); }`,
      )
      .replace(
        "#include <dithering_fragment>",
        `#include <dithering_fragment>
if (uHlActive > 0.5) {
#ifdef ${PER_VERTEX}
  float hl = vHighlight;
#else
  float hl = uHlLevel;
#endif
  float lit = smoothstep(0.2, 0.8, hl);
  float site = smoothstep(1.2, 1.8, hl);
  // Stipple faded surfaces open so highlighted parts behind them show through.
  if (hlNoise(gl_FragCoord.xy) < uHlSeeThrough * (1.0 - lit)) discard;
  // Fade what is not highlighted toward the background.
  gl_FragColor.rgb = mix(mix(gl_FragColor.rgb, uHlBackground, uHlDim), gl_FragColor.rgb, lit);
  // A dark rim where the surface turns away from the eye; the site's rim and tone pulse.
  float facing = abs(dot(normalize(normal), normalize(vViewPosition)));
  float rim = pow(1.0 - facing, 2.2);
  float strength = lit * mix(0.55, 0.55 + 0.45 * uHlPulse, site);
  gl_FragColor.rgb = mix(gl_FragColor.rgb, uHlRim, clamp(rim * strength * 1.4, 0.0, 0.8));
  gl_FragColor.rgb = mix(gl_FragColor.rgb, gl_FragColor.rgb * 0.78, site * uHlPulse * 0.5);
}`,
      );
  };
  material.customProgramCacheKey = () => `highlight-${perVertex ? "v" : "m"}`;
  material.needsUpdate = true;
  return { level };
}

/** A per-vertex level attribute for `count` vertices, all 0. */
export function highlightAttribute(count: number): THREE.BufferAttribute {
  const attr = new THREE.BufferAttribute(new Float32Array(count), 1);
  attr.setUsage(THREE.DynamicDrawUsage);
  return attr;
}

/** Advance the pulse (call once a frame): about one swell a second. */
export function pulseHighlight(t: number): void {
  HIGHLIGHT_UNIFORMS.uHlPulse.value = 0.5 + 0.5 * Math.sin(2 * Math.PI * 0.9 * t);
}

export function setHighlightActive(active: boolean, dim: boolean): void {
  HIGHLIGHT_UNIFORMS.uHlActive.value = active ? 1 : 0;
  HIGHLIGHT_UNIFORMS.uHlDim.value = dim ? 0.72 : 0;
  HIGHLIGHT_UNIFORMS.uHlSeeThrough.value = dim ? 0.6 : 0;
}
