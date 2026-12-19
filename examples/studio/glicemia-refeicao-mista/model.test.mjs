import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { BASE_VARIANT, VARIANTS, simModel } from "./model.mjs";

describe("glicemia-refeicao-mista model", () => {
  it("é determinístico e finito", () => {
    assert.deepEqual(simModel({ level: 2 }, "gordura"), simModel({ level: 2 }, "gordura"));
    assert.deepEqual(Object.keys(VARIANTS), ["gordura", "proteina", "fibra"]);
    for (const o of [simModel({ level: NaN }, "x"), simModel({ level: 999 }, "fibra"), simModel({ level: -4 }, "proteina")]) {
      for (const [k, v] of Object.entries(o)) if (typeof v === "number") assert.ok(Number.isFinite(v), k);
      assert.equal(o.series.length, 25);
      for (const [m, y] of o.series) assert.ok(Number.isFinite(m) && Number.isFinite(y));
    }
    assert.equal(simModel({ level: NaN }, "x").variant, BASE_VARIANT);
    assert.equal(simModel({ level: 999 }, "fibra").level, 3);
    assert.equal(simModel({ level: NaN }, "fibra").level, 0);
  });
  it("level 0 é a glicose sozinha em qualquer aba", () => {
    for (const v of ["gordura", "proteina", "fibra"]) {
      const s = simModel({ level: 0 }, v);
      assert.equal(s.peak, 100); assert.equal(s.peakMin, 35); assert.equal(s.areaPct, 100);
      assert.deepEqual(s.series, s.baseSeries);
    }
  });
  it("mesma quantidade: proteína baixa o pico mais que gordura", () => {
    assert.equal(simModel({ level: 3 }, "gordura").peak, 88);
    assert.equal(simModel({ level: 3 }, "proteina").peak, 70);
    assert.equal(simModel({ level: 3 }, "fibra").peak, 65);
  });
  it("gordura e fibra atrasam o pico; proteína não", () => {
    assert.equal(simModel({ level: 3 }, "proteina").peakMin, 35);
    assert.equal(simModel({ level: 3 }, "gordura").peakMin, 39);
    assert.equal(simModel({ level: 3 }, "fibra").peakMin, 53);
  });
  it("níveis igualmente espaçados: efeito linear na quantidade", () => {
    assert.deepEqual([0, 1, 2, 3].map((l) => simModel({ level: l }, "proteina").peak), [100, 90, 80, 70]);
    assert.deepEqual([0, 1, 2, 3].map((l) => simModel({ level: l }, "gordura").peak), [100, 96, 92, 88]);
  });
  it("gordura no nível 3 reduz a área", () => {
    assert.equal(simModel({ level: 3 }, "gordura").areaPct, 92);
  });
  it("preset do teste e desafio com vizinhos", () => {
    assert.equal(simModel({ level: 1 }, "proteina").peak, 90);
    assert.equal(simModel({ level: 2 }, "proteina").peak, 80);
    const ch = (s) => s.variant === "proteina" && s.level === 3 && s.peak <= 75;
    assert.equal(ch(simModel({ level: 3 }, "proteina")), true);
    assert.equal(ch(simModel({ level: 2 }, "proteina")), false);
    assert.equal(ch(simModel({ level: 3 }, "gordura")), false);
    assert.equal(ch(simModel({ level: 3 }, "fibra")), false);
  });
  it("regime e área seguem o pico", () => {
    assert.equal(simModel({ level: 1 }, "gordura").regime, "Pico quase igual");
    assert.equal(simModel({ level: 1 }, "proteina").regime, "Pico menor");
    assert.equal(simModel({ level: 3 }, "gordura").regime, "Pico menor");
    assert.equal(simModel({ level: 3 }, "fibra").regime, "Pico bem menor");
    assert.ok(simModel({ level: 3 }, "fibra").areaPct < 100);
  });
});
