import { createEditorialStage } from "../../../src/studio/engine-c.ts";

// Starter Engine C (2D Tactile Conceptual Studio) scene for: "Como a creatina aumenta a ressíntese de ATP"
const CAMERA_PRESETS = {
  hero: { x: 450, y: 290, zoom: 1.0 },
  focus: { x: 450, y: 290, zoom: 1.06 },
  compare: { x: 305, y: 290, zoom: 0.9 },
};

const REGISTERED_IDS = ["supl","creat","pcr","atp","adp","musc","ck","uso","ress","serie","s1","s2","s3"];

export function mount(canvas, ctx = {}) {
  const stage = createEditorialStage(canvas, {
    width: 1000,
    height: 600,
    theme: ctx.theme === "dark" ? "dark" : "light",
    cameraPresets: CAMERA_PRESETS,
    initialCamera: "hero",
  });

  return {
    engineKind: "C",
    getRegisteredIds() {
      return typeof stage.getRegisteredIds === "function"
        ? stage.getRegisteredIds()
        : [...REGISTERED_IDS];
    },
    getCameraPresets() {
      return typeof stage.getCameraPresets === "function"
        ? stage.getCameraPresets()
        : Object.keys(CAMERA_PRESETS);
    },
    setFocus(ids, accents) {
      stage.setFocus(ids ?? null, accents || undefined);
    },
    setReveal(ids) {
      stage.setReveal(ids ?? null);
    },
    setCamera(preset, zoom) {
      stage.goToCamera(preset || "hero", zoom);
    },
    resetCamera() {
      stage.resetCamera();
    },
    setTheme(theme) {
      stage.setTheme(theme === "dark" ? "dark" : "light");
    },
    resize() {
      stage.resize();
    },
    getCalloutPos(targetId) {
      return stage.projectAnchor(targetId);
    },
    update(dt, sim = {}) {
      const safeDt = Number.isFinite(dt) ? Math.max(0, Math.min(dt, 0.1)) : 0.016;
      const crea = sim.variant === "creatina";
      const acc = crea ? "orange" : "cobalt";
      const cov = Number(sim.pcrCoveragePct ?? 66);
      // Layout: stageNode x/y are top-left corners. Pipes use explicit edge points so
      // horizontal links run edge to edge (a node id would route bottom -> top).
      // Row 1 centers y=170, row 2 centers y=330; content spans x 60..825, y 108..465.
      stage.stageNode("supl", { x: 60, y: 133, w: 140, h: 74, value: crea ? "Com" : "Sem", sublabel: "suplemento", state: crea ? "active" : "muted", accent: "orange" });
      stage.stageNode("creat", { x: 255, y: 133, w: 150, h: 74, value: "Creatina", sublabel: "no músculo", state: "idle" });
      stage.stageNode("pcr", { x: 478, y: 108, shape: "circle", r: 62, value: String(sim.pcr0 ?? 75), sublabel: "PCr (u.a.)", state: "active", accent: acc });
      stage.stageNode("musc", { x: 675, y: 133, w: 150, h: 74, value: `${cov}%`, sublabel: "via PCr", state: cov >= 80 ? "active" : "idle", accent: acc });
      stage.stageNode("adp", { x: 240, y: 298, w: 140, h: 64, value: "ADP", sublabel: "após contração", state: "idle" });
      stage.stageNode("ck", { x: 445, y: 298, w: 190, h: 64, value: "Creatina quinase", sublabel: "PCr + ADP → ATP + Cr", state: "active", accent: acc });
      stage.stageNode("atp", { x: 684, y: 264, shape: "circle", r: 66, value: "ATP", sublabel: "uso imediato", state: "active", accent: acc });
      stage.flowPipe("f1", { from: [200, 170], to: [255, 170], rate: crea ? 1 : 0.1, active: crea, accent: "orange" });
      stage.flowPipe("ress", { from: [405, 170], to: [478, 170], rate: 0.6, active: true, accent: acc });
      stage.flowPipe("f2", { from: [540, 232], to: [540, 298], rate: 1, active: true, accent: acc });
      stage.flowPipe("f3", { from: [380, 330], to: [445, 330], rate: 1, active: true });
      stage.flowPipe("uso", { from: [635, 330], to: [684, 330], rate: 1.2, active: true, accent: acc });
      stage.flowPipe("f4", { from: [750, 264], to: [750, 207], rate: 1.2, active: true, accent: acc });
      stage.strip("serie", { x: 60, y: 415, eyebrow: `3 SPRINTS DE 10 s · DESCANSO ${sim.rest ?? 20} s`, items: [1, 2, 3].map((n) => ({ id: `s${n}`, key: `S${n}`, active: n === 3, occupied: true, accent: acc })) });
      stage.removeMissing(["supl","creat","pcr","ck","adp","atp","musc","f1","ress","f2","f3","uso","f4","serie"]);
      stage.render(safeDt);
    },
  };
}

globalThis.STUDIO_SCENE = { mount };
