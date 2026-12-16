/**
 * The "Conditions" panel, generated from the variability registry: a folder
 * per group, a folder per variability with a Present switch and its own
 * controls, and a preset picker. Nothing here is specific to any condition —
 * adding one to the registry adds it here.
 */
import type GUI from "lil-gui";
import type { Controller } from "lil-gui";
import { PRESETS } from "../variabilities/presets";
import { GROUPS, REGISTRY } from "../variabilities/registry";
import { resolveSettings, type Settings, type Variability } from "../variabilities/types";

export interface ConditionState {
  enabled: boolean;
  settings: Settings;
}
export type ConditionsState = Record<string, ConditionState>;

export function initialConditions(): ConditionsState {
  return Object.fromEntries(REGISTRY.map((v) => [v.id, { enabled: false, settings: resolveSettings(v) }]));
}

/**
 * Replace the active set with a preset's. Mutates in place, so the panel's
 * controls (bound to these objects) stay bound and only need a redraw.
 */
export function applyPreset(state: ConditionsState, presetId: string): void {
  const preset = PRESETS.find((p) => p.id === presetId);
  if (!preset) throw new Error(`unknown preset '${presetId}'`);
  for (const v of REGISTRY) {
    const partial = preset.conditions[v.id];
    state[v.id].enabled = partial !== undefined;
    Object.assign(state[v.id].settings, resolveSettings(v, partial ?? {}));
  }
}

export function activeLabels(state: ConditionsState): string[] {
  // Lower-case a label's first letter mid-sentence, but never an acronym ("AV block", "LBBB").
  const midSentence = (label: string) => (/^[A-Z][a-z]/.test(label) ? label[0].toLowerCase() + label.slice(1) : label);
  return REGISTRY.filter((v) => state[v.id].enabled).map((v) => {
    const sev = state[v.id].settings.severity;
    return typeof sev === "string" ? `${sev} ${midSentence(v.label)}` : midSentence(v.label);
  });
}

/** Why a condition came into view: for the Explain card. */
export type FocusReason = "opened" | "enabled" | "disabled" | "changed" | "preset";

/**
 * @param onChange called after any change that alters the scenario; sliders
 *                 report on release, since each change re-settles the physiology.
 * @param onFocus  called after a condition is switched, changed or its folder
 *                 opened (and after a preset, with an empty id).
 */
export interface ConditionsPanel {
  /** Choose a preset, as if picked in the panel. */
  preset(id: string): void;
  /** Re-read state into every control and title (after a preset, or a value set from the Explain card). */
  refresh(): void;
}

/**
 * @param tagOf    an extra note for a condition's title, e.g. "set to match EF 35 %"
 */
export function buildConditionsPanel(
  parent: GUI,
  state: ConditionsState,
  onChange: () => void,
  onFocus: (id: string, reason: FocusReason) => void = () => {},
  tagOf: (id: string) => string | undefined = () => undefined,
): ConditionsPanel {
  const retitle = (v: Variability, folder: GUI, st: ConditionsState) => retitleWith(v, folder, st, tagOf(v.id));
  const root = parent.addFolder("Conditions");
  const presetState = { preset: "healthy" };
  const presetCtl = root
    .add(presetState, "preset", Object.fromEntries([...PRESETS.map((p) => [p.label, p.id]), ["Custom", "custom"]]))
    .name("Preset")
    .onChange((id: string) => {
      if (id !== "custom") choosePreset(id);
    });
  function choosePreset(id: string): void {
    applyPreset(state, id);
    refresh();
    onChange();
    onFocus("", "preset");
  }

  const folders: { v: Variability; folder: GUI }[] = [];
  const markCustom = () => {
    presetState.preset = "custom";
    presetCtl.updateDisplay();
  };

  for (const group of GROUPS) {
    const gFolder = root.addFolder(group);
    for (const v of REGISTRY.filter((x) => x.group === group)) {
      const folder = gFolder.addFolder(v.label);
      folders.push({ v, folder });
      const cs = state[v.id];
      folder.add(cs, "enabled").name("Present").onChange(() => {
        markCustom();
        retitle(v, folder, state);
        onChange();
        onFocus(v.id, cs.enabled ? "enabled" : "disabled");
      });
      folder.onOpenClose((g) => {
        if (g === folder && !folder._closed) onFocus(v.id, "opened");
      });
      const numbers: { key: string; ctl: Controller }[] = [];
      for (const [key, spec] of Object.entries(v.controls)) {
        if (spec.kind === "choice") {
          folder
            .add(cs.settings, key, Object.fromEntries(spec.options.map((o) => [o.label, o.value])))
            .name(spec.label)
            .onChange(() => {
              // Numbers that follow this choice (area follows severity) jump to its preset value.
              for (const n of numbers) {
                const f = (v.controls[n.key] as { follows?: { control: string; values: Record<string, number> } }).follows;
                if (f?.control === key) {
                  cs.settings[n.key] = f.values[cs.settings[key] as string];
                  n.ctl.updateDisplay();
                }
              }
              markCustom();
              retitle(v, folder, state);
              if (cs.enabled) onChange();
              onFocus(v.id, "changed");
            });
        } else {
          const ctl = folder
            .add(cs.settings, key, spec.min, spec.max, spec.step)
            .name(`${spec.label} (${spec.unit})`)
            .onFinishChange(() => {
              markCustom();
              retitle(v, folder, state);
              if (cs.enabled) onChange();
              onFocus(v.id, "changed");
            });
          numbers.push({ key, ctl });
        }
      }
      folder.close();
      retitle(v, folder, state);
    }
    gFolder.close();
  }
  // Everything starts folded: the panel opens as one "Conditions" row.
  root.close();

  /** Re-read state into every control (after a preset). */
  function refresh(): void {
    for (const { v, folder } of folders) {
      for (const c of folder.controllers) c.updateDisplay();
      retitle(v, folder, state);
    }
  }
  return {
    refresh,
    preset: (id) => {
      presetState.preset = id;
      presetCtl.updateDisplay();
      choosePreset(id);
    },
  };
}

function retitleWith(v: Variability, folder: GUI, state: ConditionsState, tag: string | undefined): void {
  const cs = state[v.id];
  folder.title(cs.enabled ? `${v.label} · ${tag ?? v.status(cs.settings)}` : v.label);
  folder.domElement.classList.toggle("condition-on", cs.enabled);
}
