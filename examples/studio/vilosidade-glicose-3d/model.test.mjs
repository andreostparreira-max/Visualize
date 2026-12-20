import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { simModel, LIMITS, VARIANTS } from "./model.mjs";

const EPS = 1e-9;
const levels = [0, 1, 2, 3];
const at = (n, t) => simModel({ pumpLevel: n }, "bomba-ativa", t);

describe("vilosidade model", () => {
  it("assinatura com 3 parâmetros; t omitido = t 0", () => {
    assert.equal(simModel.length, 3);
    assert.deepEqual(simModel({ pumpLevel: 2 }, "bomba-ativa"), at(2, 0));
    assert.deepEqual(simModel({ pumpLevel: 3 }, "bomba-ativa", NaN), at(3, 0));
  });
  it("estados iniciais", () => {
    const a = simModel({ pumpLevel: 3 }, "bomba-ativa", 0);
    assert.equal(a.naInMEq, 50);
    assert.equal(a.lumenPct, 100);
    const p = simModel({ pumpLevel: 0 }, "bomba-parada", 0);
    assert.equal(p.naInMEq, 142);
    assert.equal(p.gradient, 0);
    assert.notEqual(a.pumpLabel, p.pumpLabel);
    assert.equal(LIMITS.naOutMEq, 142);
    assert.equal(LIMITS.naInPumpMEq, 50);
  });
  it("nível 3: lúmen esvazia, nunca para, sangue tende a 100", () => {
    for (const t of [LIMITS.courseSeconds, LIMITS.courseSeconds + 5, 1e6]) {
      const s = at(3, t);
      assert.equal(s.lumenPct, 0);
      assert.equal(s.state, "lumen-vazio");
    }
    assert.ok(Math.abs(at(3, 1e6).bloodPct - 100) < EPS);
    for (let t = 0; t < LIMITS.courseSeconds; t += 0.5) assert.equal(at(3, t).state, "absorvendo");
    assert.equal(at(3, 0).pumpOn, true);
    assert.equal(at(3, 0).finalState, "lumen-vazio");
  });
  it("nível 0: nada entra, parada em todo t", () => {
    for (const t of [0, 1, 6, 100, 1e6]) {
      const s = at(0, t);
      assert.equal(s.state, "parada");
      assert.equal(s.bloodPct, 0);
      assert.equal(s.lumenPct, 100);
    }
    assert.equal(at(0, 0).finalBloodPct, 0);
  });
  it("níveis 1 e 2: absorção parcial, termina parada", () => {
    const f1 = at(1, 0).finalBloodPct, f2 = at(2, 0).finalBloodPct;
    assert.ok(f1 > 0 && f1 < f2 && f2 < 100);
    assert.equal(at(1, 0).finalState, "parada");
    assert.equal(at(2, 0).finalState, "parada");
    assert.equal(at(2, 0).state, "absorvendo");
    assert.equal(at(2, 1e6).state, "parada");
    assert.ok(at(2, 1e6).lumenPct > 0);
  });
  it("conservação, monotonia, Na⁺ após a parada", () => {
    for (const n of levels) {
      let prev = at(n, 0);
      const tStop = n === 3 ? Infinity : (n / 3) * LIMITS.courseSeconds;
      for (let t = 0.25; t <= 60; t += 0.25) {
        const s = at(n, t);
        assert.ok(Math.abs(s.lumenPct + s.cellPct + s.bloodPct - 100) < EPS);
        assert.ok(s.lumenPct >= 0 && s.cellPct >= -EPS && s.bloodPct >= -EPS);
        assert.ok(s.bloodPct >= prev.bloodPct - EPS, `sangue n${n} t${t}`);
        assert.ok(s.lumenPct <= prev.lumenPct + EPS);
        assert.ok(s.naInMEq <= 142 + EPS && s.gradient >= 0 && s.gradient <= 1);
        if (t > tStop) assert.ok(s.naInMEq >= prev.naInMEq - EPS);
        prev = s;
      }
    }
  });
  it("finalBloodPct/finalState independem de t e batem com o limite", () => {
    for (const n of levels) {
      const a = at(n, 0), b = at(n, 1e6);
      assert.equal(a.finalBloodPct, b.finalBloodPct);
      assert.equal(a.finalState, b.finalState);
      assert.ok(Math.abs(b.bloodPct - a.finalBloodPct) < 1e-6);
      assert.equal(b.state, a.finalState);
    }
  });
  it("sem NaN com entradas ruins; pumpLevel limitado a 0..3", () => {
    const cases = [[{ pumpLevel: 3 }, "bomba-ativa", undefined], [{ pumpLevel: 3 }, "bomba-ativa", -5], [{ pumpLevel: 7 }], [{ pumpLevel: -1 }], [{ pumpLevel: 1.5 }], [{ pumpLevel: undefined }], [undefined, "x", NaN]];
    for (const c of cases) {
      const s = simModel(...c);
      for (const v of Object.values(s)) if (typeof v === "number") assert.ok(Number.isFinite(v));
      assert.ok(levels.includes(s.pumpLevel));
    }
    assert.equal(simModel({ pumpLevel: 7 }).pumpLevel, 3);
    assert.equal(simModel({ pumpLevel: -1 }).pumpLevel, 0);
    assert.equal(simModel({ pumpLevel: 1.5 }).pumpLevel, 2);
    assert.equal(simModel({}, "bomba-parada").pumpLevel, VARIANTS["bomba-parada"].pumpLevel);
  });
  it("rótulos corretos em todos os níveis", () => {
    assert.deepEqual(levels.map((n) => at(n, 0).pumpLabel), ["Bomba parada desde o início", "Bomba para a 1/3 do curso", "Bomba para a 2/3 do curso", "Bomba funciona o curso todo"]);
  });
});
