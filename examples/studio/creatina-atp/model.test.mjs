import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { simModel } from "./model.mjs";

describe("creatina-atp model", () => {
  it("é determinístico e finito", () => {
    assert.deepEqual(simModel({}, "placebo"), simModel({}, "placebo"));
    for (const o of [simModel({ intensity: NaN, rest: Infinity }, "x"), simModel({ intensity: 999, rest: -5 }, "creatina")])
      for (const [k, v] of Object.entries(o)) if (typeof v === "number") assert.ok(Number.isFinite(v), k);
  });
  it("creatina aumenta o estoque inicial e a cobertura pela PCr", () => {
    const p = simModel({}, "placebo"), c = simModel({}, "creatina");
    assert.ok(c.pcr0 > p.pcr0);
    assert.ok(c.pcrCoveragePct > p.pcrCoveragePct);
    assert.ok(c.pcrBeforeLast > p.pcrBeforeLast);
  });
  it("mais descanso aumenta a PCr antes do último sprint", () => {
    assert.ok(simModel({ rest: 120 }, "placebo").pcrBeforeLast > simModel({ rest: 20 }, "placebo").pcrBeforeLast);
  });
  it("casos de referência e respostas erradas próximas", () => {
    const p = simModel({}, "placebo"), c = simModel({}, "creatina");
    assert.equal(p.pcrCoveragePct, 66);
    assert.notEqual(p.pcrCoveragePct, c.pcrCoveragePct);
    assert.equal(c.pcrCoveragePct, 77);
    const ch = (s) => s.variant === "creatina" && s.pcrCoveragePct >= 95;
    assert.equal(ch(c), false);
    assert.equal(ch(simModel({ rest: 45 }, "creatina")), true);
    assert.equal(ch(simModel({ rest: 45 }, "placebo")), false);
  });
});
