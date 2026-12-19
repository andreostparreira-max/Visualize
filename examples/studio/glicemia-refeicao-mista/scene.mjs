import { createEditorialStage } from "../../../src/studio/engine-c.ts";

// Starter Engine C (2D Tactile Conceptual Studio) scene for: "Glicemia depois de refeições mistas"
const CAMERA_PRESETS = {
  hero: { x: 500, y: 300, zoom: 1.0 },
  focus: { x: 500, y: 310, zoom: 1.14 },
  compare: { x: 500, y: 300, zoom: 0.96 },
};

const REGISTERED_IDS = [
  "housing",
  "core",
  "flow",
  "slot_A",
  "slot_B",
  "slot_C",
  "slot_D",
  "slot_A_top",
  "slot_B_top",
  "tile_A",
  "tile_B",
  "tile_C",
  "tile_A_bottom",
  "tile_B_bottom",
  "core_evict",
];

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
      const boosted = Number(sim.gain ?? 1.0) >= 1.3;
      const activeKey = boosted ? "B" : "A";
      const val = Math.round(Number(sim.intensity ?? 60));

      stage.strip("housing", {
        x: 312,
        y: 148,
        eyebrow: "INDEX",
        items: ["A", "B", "C", "D"].map((k) => ({
          id: `slot_${k}`,
          key: k,
          occupied: k === "A" || k === "B" || k === "C",
          active: k === activeKey,
          accent: boosted ? "orange" : "cobalt",
        })),
      });

      stage.track("core", {
        x: 244,
        y: 364,
        eyebrow: "ACTIVE RAIL",
        slots: 4,
        evictEdge: true,
        tiles: [
          { id: "tile_A", key: "A", sublabel: String(val), state: activeKey === "A" ? "active" : "idle", accent: "cobalt" },
          { id: "tile_B", key: "B", sublabel: String(Math.round(val * 1.4)), state: activeKey === "B" ? "active" : "idle", accent: "orange" },
          { id: "tile_C", key: "C", sublabel: "24", state: "idle" },
        ],
      });

      stage.arcLink("flow", {
        from: `slot_${activeKey}`,
        to: `tile_${activeKey}`,
        active: true,
        pulse: true,
        accent: boosted ? "orange" : "cobalt",
      });

      stage.render(safeDt);
    },
  };
}

globalThis.STUDIO_SCENE = { mount };
