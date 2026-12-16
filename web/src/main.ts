/**
 * The heart simulator app.
 *
 * Each frame: advance the 0-D circulation by the elapsed time (× speed), move
 * the atlas ventricles so their cavities hold the simulated volumes, stand the
 * parametric atria and vessels on the moving valve rings, swing the leaflets
 * to the simulated valve openings, emit flow jets, then draw. Charts and
 * vitals read the same recorded samples the hallmark tests measure.
 *
 * Changing a condition recomposes the scenario, hot-swaps it into the running
 * circulation, fast-forwards to the new steady state, and — for chronic
 * remodelling — rebuilds the ventricle geometry at its new resting size.
 */
import "./style.css";
import type * as THREE from "three";
import { Atlas } from "./geometry/atlas";
import { ANTERIOR, SUPERIOR, VALVES, dot, lvFrame, norm, normalize, sub, type ValveId, type Vec3 } from "./geometry/anatomy";
import { annulusFrame, extractAnnuli, type AnnulusFrame } from "./geometry/annulus";
import { ATTACHED_PART_IDS, AttachedAnatomy } from "./geometry/attached";
import { buildConductionGeometry, vertexActivation } from "./geometry/conduction";
import { ValveLeaflets, type LeafletDrive } from "./geometry/leaflets";
import type { EchoAnatomy } from "./geometry/echoViews";
import { VentricleMotion } from "./geometry/motion";
import { AttachedMesh } from "./render/attachedMesh";
import { Callout } from "./render/callout";
import { ConductionMarkers } from "./render/conductionMarkers";
import { pulseHighlight, setHighlightActive } from "./render/highlight";
import { HighlightLayer } from "./render/highlightLayer";
import { clipPlanes as buildClipPlanes, isEcho, viewForClip } from "./render/clip";
import { sideColour } from "./render/colours";
import { HeartLabels } from "./render/labels";
import { HeartMesh, PART_IDS } from "./render/heartMesh";
import { JetSystem } from "./render/jets";
import { LeafletMesh } from "./render/leafletMesh";
import { HeartStructures } from "./render/structures";
import { ThrombusMesh } from "./render/thrombusMesh";
import { Viewer } from "./render/viewer";
import { healthyAdult } from "./sim/params";
import { SimulationRun } from "./sim/run";
import { LiveCharts } from "./ui/charts";
import { activeLabels, buildConditionsPanel, initialConditions, type ConditionsPanel, type FocusReason } from "./ui/conditions";
import { EchoPanel } from "./ui/echoPanel";
import { echoReport } from "./echo/report";
import { EchoMeasurer } from "./geometry/echoMeasure";
import { renderLegend, renderVitals } from "./ui/overlay";
import { rhythmLabel } from "./ui/rhythmLabel";
import { DEFAULT_STATE, buildPanel, type ViewState } from "./ui/panel";
import { ExplainPanel, type ExplainView, type MeasureView } from "./ui/explainPanel";
import { Tour, type TourKind } from "./ui/tour";
import { tourSteps, type TourApp } from "./ui/tourSteps";
import { COMPACT, mountSheet, type TabId } from "./ui/sheet";
import { mountTopBar } from "./ui/topbar";
import type { ActiveCondition, Change } from "./explain/consequences";
import { ConsequencesClient } from "./explain/consequencesClient";
import { MEASUREMENT_TEXT, SUMMARY_READ, rowSide, sideOf, type MeasurementId, type ValueRef } from "./explain/measurements";
import { SETTERS, SHORT_NAME, TEMPLATE_WALL, type SolveSetter } from "./explain/setters";
import type { SetValue, SolveResponse } from "./explain/solve";
import { autonomicEffect } from "./sim/circulation";
import { bestEchoView, covers, expand, partInfo, type PartKey } from "./explain/parts";
import { compose } from "./variabilities/compose";
import { REGISTRY, byId } from "./variabilities/registry";
import type { Scenario } from "./variabilities/scenario";
import { resolveSettings } from "./variabilities/types";

/** Where each cut starts: short axis a third of the way to the apex; everything else through its own plane. */
const clipDefaultPosition = (mode: string) => (mode === "shortAxis" ? 0.35 : 0.5);
/** Longest simulated step per frame (s): a stalled tab resumes smoothly instead of lurching. */
const MAX_FRAME_DT = 0.05;
const CHART_INTERVAL = 1 / 30;
/** Healthy fully-open valve areas: leaflet opening is drawn relative to these. */
const NORMAL_AREA = Object.fromEntries(VALVES.map((v) => [v.id, healthyAdult().valves[v.id].areaOpen])) as Record<ValveId, number>;

async function main(): Promise<void> {
  const el = (id: string) => document.getElementById(id)!;
  // The explanation text is a chunk of its own, fetched while the atlas loads.
  const explainLoad = import("./explain/runtime");
  const atlas = await Atlas.load(`${import.meta.env.BASE_URL}atlas`);
  const { EXPLANATIONS, explainLevels, modelParts, resolveExplanation } = await explainLoad;
  const state: ViewState = structuredClone(DEFAULT_STATE);
  const conditions = initialConditions();

  let scenario: Scenario = compose([]).scenario;
  const run = new SimulationRun({ ...scenario.circulation, heartRate: state.heartRate });
  run.settle();

  const meanED = atlas.shape([], "ED");
  const lv = lvFrame(atlas, meanED); // cut planes and views stay put while the heart beats
  const rings = extractAnnuli(atlas, meanED);
  // Valve centres and the LV frame of the mean shape: echo view planes stay put while the heart beats.
  const echoAnatomy: EchoAnatomy = {
    lv,
    centres: Object.fromEntries(VALVES.map((v) => [v.id, annulusFrame(rings[v.id], meanED).innerCentre])) as Record<ValveId, Vec3>,
  };
  const anatomy = new AttachedAnatomy();
  // Electrical geometry for the activation map: per-vertex paths from every source site.
  const conductionGeo = buildConductionGeometry(atlas, meanED);
  const vertexTimes = new Map<string, Float32Array>();
  const vfPhase = Float32Array.from(conductionGeo.distance["rv-apex"], (d) => d / 12);
  let motion = new VentricleMotion(atlas);
  let leaflets = new ValveLeaflets(scenario.looks);
  let frames = {} as Record<ValveId, AnnulusFrame>;

  const leafletDrive = (): Record<ValveId, LeafletDrive> => {
    const v = run.circulation.valves;
    const drive = Object.fromEntries(
      VALVES.map(({ id }) => [id, { zeta: v[id].zeta, areaOpen: v[id].params.areaOpen, areaClosed: v[id].params.areaClosed, areaNormal: NORMAL_AREA[id] }]),
    ) as Record<ValveId, LeafletDrive>;
    drive.mitral.sam = run.circulation.sam;
    return drive;
  };

  const updateGeometry = () => {
    const c = run.circulation;
    motion.update(c.vLV, c.vRV, c.xSpt);
    frames = Object.fromEntries(VALVES.map((v) => [v.id, annulusFrame(rings[v.id], motion.positions)])) as Record<ValveId, AnnulusFrame>;
    const look = scenario.looks.aortic;
    anatomy.update({
      frames,
      laVolume: c.vLA,
      raVolume: c.vRA,
      aorticPressure: c.pAo,
      pulmonaryPressure: c.pPA,
      supravalvularRadius: look.level === 2 ? Math.sqrt(c.valves.aortic.params.areaOpen / Math.PI) * 10 : undefined,
      fibrillating: c.params.rhythm.atrial === "af" && c.params.rhythm.ventricular !== "svt" && c.params.rhythm.ventricular !== "junctional",
      time: c.t,
      aorticRootMm: scenario.structures.aorticRoot,
      coarctationRadius: c.params.aorta.coarctation > 0 ? Math.sqrt(c.params.aorta.coarctation / Math.PI) * 10 : undefined,
      dissection: scenario.structures.dissection,
      // An aneurysmal septum swings toward the lower-pressure atrium.
      septalBulge: scenario.structures.septalAneurysm * Math.tanh((c.pRA - c.pLA) / 2),
    });
    leaflets.update(frames, leafletDrive());
    thrombus.update(motion.positions, scenario.remodel.lvThrombus);
    structures.update(motion.positions, frames, anatomy.landmarks, c, scenario.structures);
  };
  const thrombus = new ThrombusMesh(atlas, meanED);
  const structures = new HeartStructures(atlas, meanED, conductionGeo.segmentOf);
  updateGeometry();

  const viewer = new Viewer(el("stage"));
  const heart = new HeartMesh(atlas, motion.positions);
  const attached = new AttachedMesh(anatomy);
  let leafletMesh = new LeafletMesh(leaflets, scenario.looks);
  const jets = new JetSystem();
  const labels = new HeartLabels(atlas, anatomy);
  const markers = new ConductionMarkers(atlas, conductionGeo);
  const callout = new Callout();
  viewer.heart.add(heart.group, attached.group, leafletMesh.group, thrombus.mesh, structures.group, jets.points, labels.group, markers.group, callout.object);
  labels.update(motion.positions);
  const highlight = new HighlightLayer(atlas, meanED, conductionGeo, { heart, attached, leaflets: () => leafletMesh, thrombus, structures, markers, anatomy });

  const bounds = boundingSphere([motion.positions, ...ATTACHED_PART_IDS.map((id) => anatomy.groups[id].positions)]);
  /** The heart's placement in the chest; a large effusion lets it swing, alternate beats one way then the other. */
  const placeHeart = () => {
    const c = run.circulation;
    const effusion = c.params.pericardium.effusion;
    let swing = 0;
    if (effusion > 300) {
      const rr = run.lastBeat ? run.lastBeat.duration : 60 / c.params.heartRate;
      swing = 4 * Math.min(1, (effusion - 300) / 400) * Math.sin((Math.PI * c.t) / rr);
    }
    viewer.setHeartTransform(bounds.centre, scenario.display.mirrored, scenario.display.axis + swing);
  };
  placeHeart();
  viewer.setTarget(bounds.centre);
  viewer.setFitRadius(bounds.radius);
  const applyInsets = () => {
    // In the compact layout the heart has an area of its own: nothing overlaps it.
    const wide = !window.matchMedia(COMPACT).matches;
    const left = wide ? el("left-col").getBoundingClientRect().right : 0;
    const right = wide ? window.innerWidth - el("panel").getBoundingClientRect().left : 0;
    viewer.setInsets(left, right);
    const { heightPx, fovDeg } = viewer.projection;
    jets.setProjection(heightPx, fovDeg);
  };
  new ResizeObserver(applyInsets).observe(el("stage"));

  const charts = new LiveCharts(el("charts"));
  /** Vitals: the last beat for a regular rhythm; a 20 s average for an irregular one. */
  /** The latest value of every vitals tile and echo row, so an explained value stays current. */
  const latestValues = new Map<string, ValueRef>();
  const showVitals = () => {
    const regular = run.circulation.isRegular();
    const m = run.beats.length === 0 ? undefined : regular ? run.lastBeat : run.summary();
    const respiratory = run.circulation.rhythm.isRegular() && run.circulation.params.thorax.breathing !== "none";
    for (const ref of renderVitals(el("vitals"), m, rhythmLabel(run.circulation.params.rhythm), !regular, respiratory, (r) => explainValue(r))) latestValues.set(ref.id, ref);
  };
  showVitals();
  run.onBeat(showVitals);

  // Virtual echo: measured on the posed heart once a second while the report is open.
  const echoMeasurer = new EchoMeasurer(atlas, rings);
  const echoPanel = new EchoPanel(el("echo"));
  echoPanel.onPick = (r) => {
    latestValues.set(r.id, r);
    explainValue(r);
  };
  let lastEcho = -Infinity;
  const showEcho = (force = false) => {
    if (!echoPanel.open || run.beats.length === 0) return;
    if (!force && run.circulation.t - lastEcho < 1) return;
    lastEcho = run.circulation.t;
    const regular = run.circulation.isRegular();
    const m = regular ? run.lastBeat! : run.summary();
    const g = echoMeasurer.measure(motion, {
      lvEdv: m.lvEdv,
      lvEsv: m.lvEsv,
      rvEdv: m.rvEdv,
      rvEsv: m.rvEsv,
      septalDia: m.septalShiftDia,
      septalSys: m.septalShiftSys,
      laMax: m.laMax,
      raMax: m.raMax,
      aorticPressure: m.aoMean,
      pulmonaryPressure: m.paMean,
      aorticRootMm: scenario.structures.aorticRoot,
    });
    // Measuring poses the ventricles at end-diastole and end-systole: put them back.
    updateGeometry();
    redrawHeart();
    const rows = echoReport(g, m);
    echoPanel.render(rows, !regular);
    for (const r of rows) {
      const prev = latestValues.get(r.id);
      if (prev && prev.id === r.id) latestValues.set(r.id, { ...prev, value: r.value, text: Number.isFinite(r.value) ? r.value.toFixed(r.digits) : "–", side: rowSide(r.id, r.value, r.normal) });
    }
  };
  run.onBeat(() => showEcho());
  echoPanel.onToggle(() => showEcho(true));
  run.onBeat(() => {
    if (state.colourMode === "wallMotion" && run.circulation.ischaemia > 0) showWallMotion();
  });

  let clipPlanes: THREE.Plane[] = [];
  const applyClip = () => {
    clipPlanes =
      state.clip === "off"
        ? []
        : buildClipPlanes(state.clip, state.clipPosition, state.clipFlip, state.clipSlice, lv, echoAnatomy, (v) => viewer.toWorld(v), (v) => viewer.dirToWorld(v));
    heart.setClipPlanes(clipPlanes);
    attached.setClipPlanes(clipPlanes);
    leafletMesh.setClipPlanes(clipPlanes);
    thrombus.setClipPlanes(clipPlanes);
    structures.setClipPlanes(clipPlanes);
    jets.setClipPlanes(clipPlanes);
    markers.setClipPlanes(clipPlanes);
  };
  const lookAtCut = () => {
    if (state.clip === "off") return;
    const { direction, up } = viewForClip(state.clip, state.clipFlip, lv, echoAnatomy);
    viewer.lookFrom(direction, up);
  };

  const applyColours = () => {
    heart.setColourMode(state.colourMode);
    attached.setColourMode(state.colourMode);
    leafletMesh.setColourMode(state.colourMode);
    thrombus.setColourMode(state.colourMode);
    structures.setColourMode(state.colourMode);
    showWallMotion();
    labels.setColours(sideColour);
    renderLegend(el("legend"), state.colourMode, state.jets);
  };

  const applyOpacity = () => {
    heart.setWallOpacity(state.outerOpacity);
    attached.setWallOpacity(state.outerOpacity);
  };

  /** Recompose the active conditions and bring the whole heart to the new steady state. */
  const applyScenario = () => {
    const active = REGISTRY.filter((v) => conditions[v.id].enabled).map((v) => ({ variability: v, settings: conditions[v.id].settings }));
    const composed = compose(active);
    scenario = composed.scenario;
    scenario.circulation.heartRate = state.heartRate;
    run.setParams(scenario.circulation);

    const beat = run.lastBeat!;
    const r = scenario.remodel;
    motion = new VentricleMotion(
      atlas,
      scenario.anatomy.shape,
      {
        lvWall: r.lvWall,
        rvWall: r.rvWall,
        lvEdv: r.lvResize ? beat.lvEdv : undefined,
        rvEdv: r.rvResize ? beat.rvEdv : undefined,
        segmentWall: r.segmentWall,
        segmentBulge: r.segmentBulge,
        trabeculation: r.trabeculation,
        lvSphericity: r.lvSphericity,
      },
      // The drawn wall moves segment by segment as the physiology contracts it.
      { contractility: scenario.circulation.segments.contractility, ...scenario.wallMotion },
    );

    // Leaflet topology depends on the look (e.g. a bicuspid valve): rebuild.
    viewer.root.remove(leafletMesh.group);
    leafletMesh.dispose();
    leaflets = new ValveLeaflets(scenario.looks);
    updateGeometry();
    leafletMesh = new LeafletMesh(leaflets, scenario.looks);
    leafletMesh.setVisible(state.leaflets);
    viewer.root.add(leafletMesh.group);
    highlight.apply();
    applyColours();
    applyClip();
    redrawHeart();

    const labelsNow = activeLabels(conditions);
    el("subtitle").textContent = labelsNow.length ? `${sentence(labelsNow.join(" · "))} · simulated` : "Healthy adult at rest · simulated";
    const note = el("conflicts");
    note.hidden = composed.conflicts.length === 0;
    note.textContent = composed.conflicts.map((c) => `⚠ ${c}`).join("\n");
    showVitals();
    charts.update(run.recorder);
  };

  const redrawHeart = () => {
    heart.setPositions(motion.positions);
    attached.sync();
    leafletMesh.sync();
    labels.update(motion.positions);
    const c = run.circulation;
    heart.setPressures({ lv: c.pLV, rv: c.pRV });
    attached.setPressures({ la: c.pLA, ra: c.pRA, ao: c.pAo, pa: c.pPA });
    // Saturation by compartment: la, lv, ao, sa, sv, ra, rv, pa, pv.
    const s = c.saturation;
    heart.setOxygen({ lv: s[1] * 100, rv: s[6] * 100 });
    attached.setOxygen({ la: s[0] * 100, ra: s[5] * 100, pulmonaryVeins: s[8] * 100, cavae: s[4] * 100, aorta: s[2] * 100, pulmonaryArtery: s[7] * 100 });
    if (state.colourMode === "activation") showActivation();
    placeHeart();
  };

  /** Wall-motion map: the scenario's regional function, times any ischaemia the coronary supply is causing now. */
  const showWallMotion = () => {
    const c = run.circulation.params.segments.contractility;
    const perfusion = run.circulation.perfusion;
    heart.setWallMotion(conductionGeo.segmentOf, c.map((x, i) => x * perfusion[i]));
  };

  /** Activation map: colour the wave of the latest ventricular beat as it spreads. */
  const showActivation = () => {
    const c = run.circulation;
    const r = c.params.rhythm;
    attached.setAtrialActivation(c.eA, r.atrial === "af" && r.ventricular !== "svt" && r.ventricular !== "junctional");
    if (r.ventricular === "vf") {
      heart.setActivation(vfPhase, 0, 0, { t: c.t, phase: vfPhase });
      return;
    }
    const { ventricular } = c.rhythm.events(c.t);
    let beat = null;
    for (const v of ventricular) if (v.t <= c.t) beat = v;
    if (!beat) return;
    let times = vertexTimes.get(beat.pattern.key);
    if (!times) {
      times = vertexActivation(conductionGeo, beat.pattern.conduction);
      vertexTimes.set(beat.pattern.key, times);
    }
    // Tissue stays depolarised for most of the QT.
    const active = 0.85 * r.qtc * Math.sqrt(Math.min(1.6, Math.max(0.3, beat.rr)));
    heart.setActivation(times, c.t - beat.t, active, null);
  };

  // ---- Explain mode: highlight the condition in focus and explain it.
  const explain = {
    selected: null as string | null,
    all: false,
    dim: true,
    focus: null as PartKey[] | null,
    changes: null as Change[] | null,
    calloutPart: null as PartKey | null,
    /** A value being explained (measurement mode), instead of a condition. */
    measure: null as ValueRef | null,
    /** The with/without pair behind the card, for reading single values. */
    pairKey: "",
    /** Conditions set from a value: their tag ("set to match EF 35 %"), the value they match, and whether the model reached it. */
    provided: new Map<string, { tag: string; measurement: MeasurementId; inputs: number[]; exact: boolean }>(),
    /** A sinus heart rate set from a value (not a condition). */
    providedRate: null as string | null,
    solving: null as string | null,
    solved: null as string | null,
  };
  const consequences = new ConsequencesClient();
  const enabledIds = () => REGISTRY.filter((v) => conditions[v.id].enabled).map((v) => v.id);
  const activeConditions = (): ActiveCondition[] => enabledIds().map((id) => ({ id, settings: structuredClone(conditions[id].settings) }));
  const explained = (id: string) => EXPLANATIONS[id] !== undefined;

  /** What the card shows and which parts glow, for the current selection. */
  const explainView = (): ExplainView => {
    const active = enabledIds().map((id) => ({ id, label: byId(id).label }));
    const base = { active, dim: explain.dim, sites: [], changes: null, explanation: null, id: "", label: "", status: "", preview: false };
    const measure = explain.measure ? measureView(explain.measure) : null;
    if (measure) return { ...base, mode: "measure", measure, changes: explain.changes };
    if (explain.all && active.length > 0) {
      const sites = active.filter((a) => explained(a.id)).map((a) => {
        const r = resolveExplanation(EXPLANATIONS[a.id], conditions[a.id].settings);
        return { label: a.label, tagline: r.tagline, site: r.site };
      });
      return { ...base, mode: "all", sites };
    }
    const id = explain.selected;
    if (!id || !explained(id)) return { ...base, mode: "none" };
    const v = byId(id);
    const settings = conditions[id].settings;
    return {
      ...base,
      mode: "one",
      id,
      label: v.label,
      status: v.status(settings),
      preview: !conditions[id].enabled,
      explanation: resolveExplanation(EXPLANATIONS[id], settings),
      changes: explain.changes,
      provided: explain.provided.get(id)?.tag,
    };
  };

  /** The card's view of an explained value: its text, range side, healthy-vs-here reading, what acts on it, and its setter. */
  const measureView = (ref: ValueRef): MeasureView | null => {
    const text = MEASUREMENT_TEXT[ref.measurement];
    if (!text) return null;
    const reading = SUMMARY_READ[ref.measurement];
    const active = enabledIds();
    let healthyNow: MeasureView["healthyNow"];
    if (reading && active.length > 0) {
      const pair = consequences.cached(explain.pairKey);
      healthyNow = pair && !providedFor(ref.measurement) ? { ...reading, healthy: reading.read(pair.before), now: reading.read(pair.after) } : providedFor(ref.measurement) ? undefined : null;
    }
    // Conditions acting where the value is taken: their site, affected parts or model changes cover a site part.
    const drivers = active
      .filter((id) => {
        const s = conditions[id].settings;
        const named: PartKey[] = explained(id) ? (() => { const r = resolveExplanation(EXPLANATIONS[id], s); return [...r.site, ...r.affects.map((a) => a.part)]; })() : [];
        named.push(...modelParts(byId(id), s));
        return text.site.some((p) => covers(named, p));
      })
      .map((id) => ({ id, label: byId(id).label }));
    const setter = SETTERS[ref.measurement];
    const m = run.lastBeat;
    const values = ref.measurement === "bloodPressure" && m ? [Math.round(m.aoSys), Math.round(m.aoDia)] : [Number.isFinite(ref.value) ? Math.round(ref.value * 10) / 10 : setter?.inputs[0].min ?? 0];
    const provided = providedFor(ref.measurement);
    return {
      ref,
      text,
      side: ref.side ?? sideOf(ref.value, ref.normal),
      healthyNow,
      drivers,
      setter: setter ? { inputs: setter.inputs, values } : undefined,
      provided: provided?.tag ?? (ref.measurement === "heartRate" ? explain.providedRate ?? undefined : undefined),
      solving: explain.solving ?? undefined,
      solved: explain.solved ?? undefined,
    };
  };
  /** The conditions set to match a measurement (blood pressure may take two), if any. */
  const providedFor = (measurement: MeasurementId) => {
    const set = [...explain.provided].filter(([c, p]) => p.measurement === measurement && conditions[c].enabled);
    return set.length ? { conditions: set.map(([c]) => c), tag: set[0][1].tag } : undefined;
  };

  /** Ask for (or reuse) the with/without pair of the condition in focus. */
  const requestConsequences = () => {
    explain.changes = null;
    if (explain.measure) {
      // A value set by the user: the heart without that setting and with it. Otherwise: a healthy heart and this one.
      const active = activeConditions();
      const provided = providedFor(explain.measure.measurement);
      if (!provided && active.length === 0) return;
      const without = provided ? active.filter((a) => !provided.conditions.includes(a.id)) : [];
      const key = JSON.stringify([without, active, state.heartRate]);
      explain.pairKey = key;
      explain.changes = consequences.request({ key, without, with: active, heartRate: state.heartRate });
      return;
    }
    const id = explain.selected;
    if (explain.all || !id) return;
    const active = activeConditions();
    const self: ActiveCondition = { id, settings: structuredClone(conditions[id].settings) };
    const without = active.filter((a) => a.id !== id);
    const withIt = conditions[id].enabled ? active : [...active, self];
    const key = JSON.stringify([without, withIt, state.heartRate]);
    explain.changes = consequences.request({ key, without, with: withIt, heartRate: state.heartRate });
  };

  /** Light the parts for the current selection (or the hovered part alone) and place the callout. */
  const applyHighlight = () => {
    const view = explainView();
    let levels = new Map<PartKey, number>();
    let calloutPart: PartKey | null = null;
    let tagline = "";
    if (explain.focus) {
      for (const p of explain.focus) levels.set(p, 2);
      calloutPart = explain.focus[0];
    } else if (view.mode === "one") {
      const knockOn = (view.changes ?? []).map((c) => c.part).filter((p): p is PartKey => p !== null);
      levels = explainLevels([view.id], (id) => conditions[id].settings, knockOn);
      // The first drawn site part; for a site that is not drawn (the lung vessels), the first drawn part it contains.
      const site = view.explanation!.site;
      calloutPart = site.find((p) => partInfo(p).kind !== "outside") ?? site.flatMap((p) => [...expand(p)]).find((p) => partInfo(p).kind !== "outside") ?? null;
      tagline = view.explanation!.tagline;
    } else if (view.mode === "all") {
      levels = explainLevels(enabledIds().filter(explained), (id) => conditions[id].settings);
    } else if (view.mode === "measure") {
      const mv = view.measure!;
      const side = mv.side === "low" ? mv.text.low : mv.side === "high" ? mv.text.high : undefined;
      for (const a of side?.affects ?? []) levels.set(a.part, 1);
      if (mv.provided) for (const c of view.changes ?? []) if (c.part && !levels.has(c.part)) levels.set(c.part, 0.5);
      for (const p of mv.text.site) levels.set(p, 2);
      calloutPart = mv.text.site.find((p) => partInfo(p).kind !== "outside") ?? null;
      tagline = `${mv.ref.label} ${mv.ref.text}${mv.ref.unit ? ` ${mv.ref.unit}` : ""}${mv.side !== "normal" ? ` · ${mv.side}` : ""}`;
    }
    const p = run.circulation.params;
    highlight.set(levels, p.coronary.dominance, p.rhythm.wpwSite, frames);
    setHighlightActive(levels.size > 0, explain.dim);
    explain.calloutPart = calloutPart;
    if (calloutPart) callout.show(partInfo(calloutPart).label, tagline);
    else callout.hide();
  };

  const explainPanel = new ExplainPanel(el("explain"), {
    select: (id) => {
      explain.all = id === "all";
      explain.measure = null;
      if (id !== "all") explain.selected = id;
      refreshExplain();
    },
    focus: (parts) => {
      explain.focus = parts;
      applyHighlight();
    },
    showMe: (part) => {
      const target = part ?? explain.calloutPart;
      if (!target) return;
      // An inner part is shown the way a sonographer would: in the echo view that cuts through it.
      const view = bestEchoView(target);
      if (view) {
        state.clip = view;
        changed("clip");
        return;
      }
      if (state.clip !== "off") {
        state.clip = "off";
        changed("clip");
        gui.controllersRecursive().forEach((c) => c.updateDisplay());
      }
      const at = highlight.anchor(target, motion.positions, bounds.centre);
      if (!at) return;
      const dir = normalize(sub(at, bounds.centre));
      viewer.lookFrom(dir, Math.abs(dot(dir, SUPERIOR)) > 0.85 ? ANTERIOR : SUPERIOR);
    },
    setDim: (dim) => {
      explain.dim = dim;
      setHighlightActive(highlight.active, dim);
      explainPanel.render(explainView());
    },
    setValue: (inputs) => void setValue(inputs),
  });

  /** Explain a clicked value. The rhythm tile explains the active rhythm condition, when there is one. */
  const explainValue = (ref: ValueRef) => {
    if (ref.measurement === "rhythm") {
      const rhythm = enabledIds().find((id) => byId(id).group === "Rhythm & conduction");
      if (rhythm) {
        explain.measure = null;
        focusCondition(rhythm, "opened");
        return;
      }
    }
    explain.measure = ref;
    explain.all = false;
    explain.solved = null;
    explainPanel.open();
    sheet.show("explain");
    refreshExplain();
  };

  const RESET = new Error("reset");
  /** "EF 35 %", "BP 150/95 mmHg". */
  const valueLabel = (v: SetValue) => `${SHORT_NAME[v.measurement] ?? MEASUREMENT_TEXT[v.measurement]!.label} ${v.inputs.join("/")} ${SETTERS[v.measurement]!.inputs[0].unit}`;

  /** Values set earlier by solving, that the model reached: each should still hold after a later change. */
  const heldValues = (except: MeasurementId): SetValue[] => {
    const seen = new Map<MeasurementId, SetValue>();
    for (const [c, p] of explain.provided)
      if (p.exact && conditions[c].enabled && p.measurement !== except && !seen.has(p.measurement)) seen.set(p.measurement, { measurement: p.measurement, inputs: p.inputs });
    return [...seen.values()];
  };

  /** Solve one value into its condition(s), switch them on and tag them; the response says whether earlier values still hold. */
  const solveValue = async (v: SetValue, at: number): Promise<SolveResponse> => {
    const setter = SETTERS[v.measurement] as SolveSetter;
    const condition = setter.condition, second = setter.second?.condition;
    const res = await consequences.solve({
      key: `solve:${v.measurement}:${Date.now()}`,
      measurement: v.measurement,
      inputs: v.inputs,
      others: activeConditions().filter((a) => a.id !== condition && a.id !== second),
      current: conditions[condition].enabled ? structuredClone(conditions[condition].settings) : undefined,
      secondCurrent: second && conditions[second].enabled ? structuredClone(conditions[second].settings) : undefined,
      heartRate: state.heartRate,
      check: heldValues(v.measurement),
    });
    if (at !== resets) throw RESET; // reset while solving: drop it
    // A new match replaces the last one for this value; a second condition kept as it was stays part of it.
    const before = new Set([...explain.provided].filter(([, p]) => p.measurement === v.measurement).map(([c]) => c));
    for (const c of before) explain.provided.delete(c);
    const exact = res.result.reached && (!res.second || res.second.result.reached);
    const tag = { tag: `set to match ${valueLabel(v)}`, measurement: v.measurement, inputs: v.inputs, exact };
    for (const r of [res, ...(res.second ? [res.second] : [])]) {
      Object.assign(conditions[r.condition].settings, r.settings);
      conditions[r.condition].enabled = true;
      explain.provided.set(r.condition, tag);
    }
    if (second && !res.second && before.has(second) && conditions[second].enabled) explain.provided.set(second, tag);
    applyScenario();
    conditionsPanel?.refresh();
    return res;
  };

  /** Set the explained measurement to a value: directly (heart rate, wall thickness) or by solving for the setting behind it. */
  const setValue = async (inputs: number[]) => {
    const ref = explain.measure;
    const setter = ref && SETTERS[ref.measurement];
    if (!ref || !setter || explain.solving) return;
    const target: SetValue = { measurement: ref.measurement, inputs };
    const shown = valueLabel(target);
    const tagFor = (condition: string) => explain.provided.set(condition, { tag: `set to match ${shown}`, measurement: ref.measurement, inputs, exact: false });
    if (setter.kind === "direct") {
      if (ref.measurement === "heartRate") {
        const [rate] = inputs;
        if (conditions["atrial-fibrillation"].enabled) {
          // AF's rate setting is the untreated rate, slowed by AV-nodal drugs and tone.
          const dromotropy = autonomicEffect(scenario.circulation, 0).dromotropy;
          conditions["atrial-fibrillation"].settings.rate = Math.round(rate * dromotropy);
          tagFor("atrial-fibrillation");
          applyScenario();
        } else {
          state.heartRate = Math.round(rate);
          changed("heartRate");
          explain.providedRate = `heart rate set to ${Math.round(rate)} bpm`;
        }
        explain.solved = `Done: heart rate ${Math.round(rate)} bpm.`;
      } else if (ref.measurement === "wallThickness") {
        const [t] = inputs;
        const geo = conditions["lv-geometry"];
        const keep = geo.enabled ? geo.settings : { size: 0, sphericity: 0 };
        Object.assign(geo.settings, { size: keep.size ?? 0, sphericity: keep.sphericity ?? 0, septum: Math.max(-3, Math.round((t - TEMPLATE_WALL.ivsd) * 10) / 10), freeWall: Math.max(-3, Math.round((t - TEMPLATE_WALL.pwtd) * 10) / 10) });
        geo.enabled = true;
        tagFor("lv-geometry");
        applyScenario();
        explain.solved = `Done: LV walls drawn at about ${t} mm (from the template's own reading; approximate).`;
      }
      conditionsPanel?.refresh();
      gui.controllersRecursive().forEach((c) => c.updateDisplay());
      refreshExplain();
      return;
    }
    explain.solving = `Finding the setting that gives ${shown}… (a few seconds: each try is a full simulation)`;
    explain.solved = null;
    explainPanel.render(explainView());
    const at = resets;
    try {
      const latest = new Map<MeasurementId, SolveResponse>();
      let last = await solveValue(target, at);
      latest.set(target.measurement, last);
      // Values set earlier that this one moved (a higher blood pressure lowers a weak LV's EF): match them again in turn, until every value holds.
      const rematched = new Set<string>();
      for (let round = 0; round < 4; round++) {
        const off = last.checks.find((c) => !c.holds);
        if (!off) break;
        explain.solving = `The values act on each other: ${valueLabel(off)} now reads ${off.reads}, so it is being matched again…`;
        explainPanel.render(explainView());
        last = await solveValue(off, at);
        latest.set(off.measurement, last);
        if (off.measurement !== target.measurement) rematched.add(valueLabel(off));
      }
      const res = latest.get(target.measurement)!;
      const matching = [...explain.provided].filter(([, p]) => p.measurement === target.measurement).map(([c]) => c);
      const named = matching.map((c) => `${byId(c).label} at ${byId(c).status(conditions[c].settings)}`).join(" and ");
      const reads = (last === res ? undefined : last.checks.find((c) => c.measurement === target.measurement)?.reads) ?? res.report ?? `${setter.targetLabel} ${res.result.achieved.toFixed(setter.targetUnit === "m/s" ? 2 : 1)} ${setter.targetUnit}`;
      const give = matching.length > 1 ? "give" : "gives";
      const lines = [
        !res.result.reached
          ? `The model cannot reach that. The nearest it gets is ${reads}, with ${named} (the end of its range).`
          : res.second && !res.second.result.reached
            ? `Nearest: ${named} ${give} ${reads}. The mean matches, but this heart cannot reach a ${setter.second!.label} of ${Math.round(res.second.target)} ${setter.targetUnit}: it also depends on how much blood the LV ejects each beat.`
            : `Done: ${named} ${give} ${reads}.`,
      ];
      if (rematched.size) lines.push(`${[...rematched].join(" and ")} matched again, as this value moved ${rematched.size > 1 ? "them" : "it"}; the values were set in turn until all hold.`);
      const still = last.checks.filter((c) => !c.holds);
      if (still.length) lines.push(`These cannot all hold together here: ${still.map((c) => `${valueLabel(c)} now reads ${c.reads}`).join("; ")}.`);
      explain.solved = lines.join(" ");
    } catch (err) {
      if (err === RESET) return;
      explain.solved = `Could not set it: ${err instanceof Error ? err.message : String(err)}`;
    }
    explain.solving = null;
    refreshExplain();
  };

  /** Everything Explain shows, after the selection or the scenario changed. */
  const refreshExplain = () => {
    // An explained value follows the heart: take its latest reading (echo values update while the report is open).
    if (explain.measure) explain.measure = latestValues.get(explain.measure.id) ?? explain.measure;
    requestConsequences();
    explainPanel.render(explainView());
    applyHighlight();
  };
  consequences.onResult(() => {
    requestConsequences(); // now answered from the cache
    explainPanel.render(explainView());
    applyHighlight();
  });

  /** A condition came into view in the conditions panel. */
  const focusCondition = (id: string, reason: FocusReason) => {
    const ids = enabledIds();
    // Changed by hand: no longer "set to match" a value.
    const was = explain.provided.get(id);
    if ((reason === "changed" || reason === "disabled") && was) {
      for (const [c, p] of explain.provided) if (p.measurement === was.measurement) explain.provided.delete(c);
      conditionsPanel?.refresh();
    }
    explain.measure = null;
    if (reason === "preset") {
      // A preset replaces the conditions: none is set to match a value any more.
      if (explain.provided.size) {
        explain.provided.clear();
        conditionsPanel?.refresh();
      }
      explain.selected = ids.length === 1 ? ids[0] : null;
      explain.all = ids.length > 1;
    } else if (reason === "disabled") {
      if (explain.selected === id) explain.selected = ids[ids.length - 1] ?? null;
      if (ids.length < 2) explain.all = false;
    } else {
      explain.selected = id;
      explain.all = false;
      explainPanel.open();
    }
    refreshExplain();
  };

  let conditionsPanel: ConditionsPanel | null = null;
  const changed = (key: keyof ViewState) => {
    switch (key) {
      case "heartRate":
        scenario.circulation.heartRate = state.heartRate;
        run.circulation.params.heartRate = state.heartRate; // the sinus node reads it from the next beat
        explain.providedRate = null; // set by hand (setValue re-labels it after)
        refreshExplain();
        break;
      case "colourMode":
      case "jets":
        jets.setVisible(state.jets);
        applyColours();
        break;
      case "outerOpacity":
        applyOpacity();
        break;
      case "labels":
        labels.setMode(state.labels);
        break;
      case "parts":
        for (const id of PART_IDS) heart.setVisible(id, state.parts[id]);
        break;
      case "attached":
        for (const id of ATTACHED_PART_IDS) attached.setVisible(id, state.attached[id]);
        break;
      case "leaflets":
        leafletMesh.setVisible(state.leaflets);
        break;
      case "clip":
        if (state.clip !== "off") {
          state.clipPosition = clipDefaultPosition(state.clip);
          // An echo view reads best as a thin slice, like the echo image itself.
          state.clipSlice = isEcho(state.clip);
          // A cut exposes the valves, so their labels become useful.
          if (state.labels === "anatomy") {
            state.labels = "all";
            labels.setMode(state.labels);
          }
          gui.controllersRecursive().forEach((c) => c.updateDisplay());
        }
        lookAtCut();
        applyClip();
        break;
      case "clipFlip":
        lookAtCut();
        applyClip();
        break;
      case "clipPosition":
      case "clipSlice":
        applyClip();
        break;
      case "autoRotate":
        viewer.controls.autoRotate = state.autoRotate;
        break;
      case "playing":
      case "speed":
        break; // read every frame
    }
  };

  const gui = buildPanel(el("panel"), state, { changed, view: (name) => viewer.setView(name, lv), reset: () => reset() }, (g) =>
    (conditionsPanel = buildConditionsPanel(g, conditions, applyScenario, focusCondition, (id) => explain.provided.get(id)?.tag)),
  );
  const topBar = mountTopBar(el("topbar"), gui, el("app"));
  // Compact layout: a tab shows its card open. The echo report measures while open, so it closes with its tab.
  const sheet = mountSheet(el("tabs"), el("app"), (id: TabId) => {
    if (id === "explain") explainPanel.open();
    echoPanel.setOpen(id === "echo");
  });

  /** Put a whole view state in place and apply it. Nested objects are copied into the panel's own, so its controls stay bound. */
  const setViewState = (src: ViewState) => {
    const { parts, attached, ...rest } = structuredClone(src);
    Object.assign(state, rest);
    Object.assign(state.parts, parts);
    Object.assign(state.attached, attached);
    for (const key of ["heartRate", "colourMode", "outerOpacity", "labels", "parts", "attached", "leaflets", "clip", "autoRotate"] as const) changed(key);
    gui.controllersRecursive().forEach((c) => c.updateDisplay());
  };

  /** Back to a healthy adult at rest: every condition off, values set from the Explain card cleared, the default view. Play/pause stays as it is. */
  let resets = 0;
  const reset = () => {
    if (tour.running) return;
    resets++; // a value still being solved is dropped when it arrives
    explain.provided.clear();
    explain.providedRate = null;
    explain.solving = null;
    explain.solved = null;
    explain.measure = null;
    setViewState({ ...DEFAULT_STATE, playing: state.playing });
    for (const m of topBar.menus) m.close();
    viewer.setView("anterior", lv);
    conditionsPanel?.preset("healthy"); // switches everything off, applies the scenario and refreshes the card
  };

  // Development builds only: a handle for inspecting the running simulation from the console.
  if (import.meta.env.DEV) Object.assign(window, { __heart: { run, state, conditions, get scenario() { return scenario; }, get motion() { return motion; }, get leaflets() { return leaflets; }, anatomy, viewer, applyScenario, thrombus, heart, explain, focusCondition, highlight } });

  for (const id of PART_IDS) heart.setVisible(id, state.parts[id]);
  applyColours();
  applyOpacity();
  applyInsets();
  labels.setMode(state.labels);
  viewer.setView("anterior", lv);
  charts.update(run.recorder);
  refreshExplain();

  let chartClock = 0;
  /** One frame's work: advance the physiology by `simDt` and bring every visual along. */
  const tick = (simDt: number, realDt: number) => {
    const t0 = run.circulation.t;
    run.advance(simDt);
    updateGeometry();
    redrawHeart();
    const v = run.circulation.valves;
    jets.update(
      run.circulation.t - t0,
      frames,
      Object.fromEntries(VALVES.map(({ id }) => [id, { q: v[id].q, area: v[id].area }])) as Record<ValveId, { q: number; area: number }>,
      scenario.looks,
      leaflets.keys,
      structures.shuntJets(run.circulation, motion.positions, anatomy.landmarks),
    );
    chartClock += realDt;
    if (chartClock >= CHART_INTERVAL) {
      charts.update(run.recorder);
      chartClock = 0;
    }
  };
  viewer.onFrame((dt) => {
    if (state.playing) tick(Math.min(dt, MAX_FRAME_DT) * state.speed, dt);
    labels.updateFacing(viewer.camera, clipPlanes, viewer.target);
    // Explain mode: the pulse, the conduction markers and the callout follow the beating heart.
    if (highlight.active) {
      pulseHighlight(performance.now() / 1000);
      const r = run.circulation.params.rhythm;
      markers.update(motion.positions, frames, anatomy, r.ventricular === "crt");
      const at = explain.calloutPart ? highlight.anchor(explain.calloutPart, motion.positions, bounds.centre, state.clip === "off") : null;
      if (at) callout.place(at, clipPlanes);
      else callout.hide();
    }
  });
  if (import.meta.env.DEV) Object.assign((window as unknown as { __heart: object }).__heart, { tick, jets });
  // ---- The tour: offered once per browser, replayed from the Tour button. Demonstrations change the
  // heart; your own settings come back when the tour ends.
  const tour = new Tour((target) => sheet.reveal(target));
  const tourApp: TourApp = {
    byId: (id) => document.getElementById(id),
    folder: (title) => {
      const f = gui.foldersRecursive().find((g) => g._title === title);
      if (!f) return null;
      for (let g: typeof f | undefined = f; g && g !== gui; g = g.parent) g.open();
      return topBar.spotlight(f);
    },
    control: (name) => gui.controllersRecursive().find((c) => c._name === name)?.domElement ?? null,
    showCondition: (id) => {
      const c = conditions[id];
      c.enabled = true;
      if ("severity" in byId(id).controls) Object.assign(c.settings, resolveSettings(byId(id), { severity: "severe" }));
      applyScenario();
      conditionsPanel?.refresh();
      // The panel starts folded: open the condition's group so it can be seen switched on.
      gui.foldersRecursive().find((g) => g._title === byId(id).group)?.open();
      focusCondition(id, "enabled");
    },
    setColourMode: (mode) => {
      state.colourMode = mode;
      changed("colourMode");
      gui.controllersRecursive().forEach((c) => c.updateDisplay());
    },
    setEchoView: (view) => {
      state.clip = view;
      changed("clip");
      gui.controllersRecursive().forEach((c) => c.updateDisplay());
      if (view === "off") viewer.setView("anterior", lv);
    },
    openEchoReport: (open) => echoPanel.setOpen(open),
    explainTile: (id) => {
      const ref = latestValues.get(id);
      if (ref) explainValue(ref);
    },
    settle: () => new Promise((resolve) => setTimeout(resolve, 400)),
  };
  /** Everything a demonstration may change, and a way to put it back. */
  const snapshot = () => {
    const saved = {
      conditions: structuredClone(conditions),
      state: structuredClone(state),
      explain: { selected: explain.selected, all: explain.all, measure: explain.measure, dim: explain.dim },
      echoOpen: echoPanel.open,
      folders: gui.foldersRecursive().map((f) => [f, f._closed] as const),
      scroll: [el("panel").scrollTop, el("left-col").scrollTop],
      tab: sheet.current,
    };
    return () => {
      for (const id of Object.keys(conditions)) {
        conditions[id].enabled = saved.conditions[id].enabled;
        const s = conditions[id].settings;
        for (const k of Object.keys(s)) delete s[k];
        Object.assign(s, saved.conditions[id].settings); // same object: the panel's controls stay bound
      }
      Object.assign(explain, saved.explain);
      applyScenario();
      setViewState(saved.state);
      conditionsPanel?.refresh();
      echoPanel.setOpen(saved.echoOpen);
      for (const [f, closed] of saved.folders) f.open(!closed);
      sheet.show(saved.tab);
      [el("panel").scrollTop, el("left-col").scrollTop] = saved.scroll;
      if (state.clip === "off") viewer.setView("anterior", lv);
      refreshExplain();
    };
  };
  const runTour = (kind: TourKind) => {
    const restore = snapshot();
    tour.start(tourSteps(kind, tourApp), restore);
  };
  const offerTour = () => tour.welcome((kind) => (kind ? runTour(kind) : undefined));
  el("tour-button").addEventListener("click", () => {
    if (!tour.running) offerTour();
  });

  viewer.start();
  el("status").remove();
  if (!tourOffered()) {
    markTourOffered();
    offerTour();
  }
}

/** Whether this browser has been offered the tour (storage can be unavailable: then offer it). */
const TOUR_KEY = "heart-sim.tour-offered";
function tourOffered(): boolean {
  try {
    return localStorage.getItem(TOUR_KEY) === "1";
  } catch {
    return false;
  }
}
function markTourOffered(): void {
  try {
    localStorage.setItem(TOUR_KEY, "1");
  } catch {
    // Private mode or blocked storage: the tour is simply offered again next time.
  }
}

function sentence(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function boundingSphere(arrays: Float32Array[]): { centre: Vec3; radius: number } {
  const lo: Vec3 = [Infinity, Infinity, Infinity], hi: Vec3 = [-Infinity, -Infinity, -Infinity];
  for (const a of arrays) {
    for (let i = 0; i < a.length; i += 3) {
      for (let d = 0; d < 3; d++) {
        lo[d] = Math.min(lo[d], a[i + d]);
        hi[d] = Math.max(hi[d], a[i + d]);
      }
    }
  }
  const centre: Vec3 = [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2];
  let radius = 0;
  for (const a of arrays) {
    for (let i = 0; i < a.length; i += 3) radius = Math.max(radius, norm(sub([a[i], a[i + 1], a[i + 2]], centre)));
  }
  return { centre, radius };
}

main().catch((err: unknown) => {
  const status = document.getElementById("status");
  if (status) {
    status.textContent = `✕ could not load the heart · ${err instanceof Error ? err.message : String(err)}`;
    status.classList.add("error");
  }
  console.error(err);
});
