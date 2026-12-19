import { createEditorialStage } from "../../../src/studio/engine-c.ts";

// Engine C scene for "Glicemia depois de refeições mistas".
// Content spans x 100..900, y 70..449 (node row on top, plot below).
const CAMERA_PRESETS = {
  hero: { x: 500, y: 285, zoom: 1.0 },
  focus: { x: 500, y: 285, zoom: 1.06 },
  // compare: shifted right so the challenge card (top-left) clears the Glicose node.
  compare: { x: 380, y: 285, zoom: 0.85 },
};

const ACCENT = { gordura: "gold", proteina: "cobalt", fibra: "teal" };
const ADDED = { gordura: "+ gordura", proteina: "+ proteína", fibra: "+ fibra viscosa" };
const ALL_IDS = ["refeicao", "estomago", "intestino", "sangue", "f1", "f2", "f3", "grafico"];

export function mount(canvas, ctx = {}) {
  const stage = createEditorialStage(canvas, {
    width: 1000,
    height: 600,
    theme: ctx.theme === "dark" ? "dark" : "light",
    cameraPresets: CAMERA_PRESETS,
    initialCamera: "hero",
  });

  let hasCurve = false;

  return {
    engineKind: "C",
    getRegisteredIds() {
      return stage.getRegisteredIds();
    },
    getCameraPresets() {
      return stage.getCameraPresets();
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
      // At quantity 0 the solid curve is not drawn (it would equal glucose alone):
      // its anchors fall back to the reference curve so callouts keep a target.
      const id = !hasCurve && String(targetId).startsWith("curva_") ? targetId.replace("curva_", "glicose_") : targetId;
      return stage.projectAnchor(id);
    },
    update(dt, sim = {}) {
      const safeDt = Number.isFinite(dt) ? Math.max(0, Math.min(dt, 0.1)) : 0.016;
      const variant = sim.variant in ACCENT ? sim.variant : "gordura";
      const acc = ACCENT[variant];
      const added = Number(sim.level) > 0;
      hasCurve = added;
      // stageNode x/y are top-left corners; pipes use edge points (row centre y=105).
      stage.stageNode("refeicao", { x: 100, y: 70, w: 170, h: 70, value: "Glicose", sublabel: added ? ADDED[variant] : "sozinha", state: added ? "active" : "idle", accent: acc });
      stage.stageNode("estomago", { x: 320, y: 70, w: 160, h: 70, value: "Estômago", sublabel: "esvaziamento", state: added && variant === "gordura" ? "active" : "idle", accent: acc });
      stage.stageNode("intestino", { x: 530, y: 70, w: 160, h: 70, value: "Intestino", sublabel: "absorção", state: added && variant === "fibra" ? "active" : "idle", accent: acc });
      stage.stageNode("sangue", { x: 740, y: 70, w: 160, h: 70, value: "Sangue", sublabel: "glicemia", state: "idle" });
      stage.flowPipe("f1", { from: [270, 105], to: [320, 105], rate: 1, active: true });
      stage.flowPipe("f2", { from: [480, 105], to: [530, 105], rate: 1, active: true });
      stage.flowPipe("f3", { from: [690, 105], to: [740, 105], rate: 1, active: true });
      stage.plot("grafico", {
        x: 130, y: 235, w: 640, h: 180,
        eyebrow: "Modelo ilustrativo",
        xDomain: [0, 120], yDomain: [0, 110],
        xTicks: [0, 30, 60, 90, 120], yTicks: [0, 50, 100],
        xLabel: "min", yLabel: "Δ glicemia (u.a.)",
        series: [
          { id: "glicose", points: sim.baseSeries ?? [], style: "ghost", label: "Glicose sozinha" },
          // Quantity 0 is glucose alone: only the reference curve is drawn.
          ...(added ? [{ id: "curva", points: sim.series ?? [], accent: acc }] : []),
        ],
      });
      stage.removeMissing(ALL_IDS);
      stage.render(safeDt);
    },
  };
}

globalThis.STUDIO_SCENE = { mount };
