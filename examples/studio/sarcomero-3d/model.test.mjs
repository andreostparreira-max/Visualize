import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { simModel, LIMITS, VARIANTS } from "./model.mjs";

const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-5, `${a} != ${b}`);

describe("sarcomero model", () => {
  it("assinatura com 3 parâmetros (o player só passa t se length >= 3); t omitido = t 0", () => {
    assert.equal(simModel.length, 3);
    assert.deepEqual(simModel({ atpEnd: 2 }, "com-atp"), simModel({ atpEnd: 2 }, "com-atp", 0));
    assert.deepEqual(simModel(undefined, "sem-atp"), simModel({}, "sem-atp", 0));
    assert.deepEqual(simModel({ atpEnd: 3 }, "com-atp", NaN), simModel({ atpEnd: 3 }, "com-atp", 0));
  });
  it("com ATP até o fim: de restUm a minUm, termina em linhas-z", () => {
    assert.equal(simModel({ atpEnd: 3 }, "com-atp", 0).sarcomereUm, LIMITS.restUm);
    const f = simModel({ atpEnd: 3 }, "com-atp", LIMITS.courseSeconds);
    assert.equal(f.sarcomereUm, LIMITS.minUm);
    assert.equal(f.state, "linhas-z");
    assert.equal(simModel({ atpEnd: 3 }, "com-atp", 0).state, "encurtando");
  });
  it("ATP acaba antes: trava no comprimento interpolado", () => {
    for (const n of [1, 2]) {
      const f = simModel({ atpEnd: n }, "com-atp", 1000);
      near(f.sarcomereUm, LIMITS.restUm - ((LIMITS.restUm - LIMITS.minUm) * n) / 3);
      assert.equal(f.state, "travado");
      assert.equal(f.cyclePhase, 3); // fim do golpe, sem ATP: rigor
    }
    const z = simModel({ atpEnd: 0 }, "sem-atp", 0);
    assert.equal(z.sarcomereUm, LIMITS.restUm);
    assert.equal(z.state, "travado");
    assert.equal(z.cyclePhase, 3);
  });
  it("monotonia, banda A constante, banda I, lockUm/finalState independentes de t", () => {
    for (const n of [0, 1, 2, 3]) {
      let prev = Infinity;
      for (let t = 0; t <= LIMITS.courseSeconds + 2; t += 0.25) {
        const s = simModel({ atpEnd: n }, "com-atp", t);
        assert.ok(s.sarcomereUm <= prev);
        prev = s.sarcomereUm;
        assert.equal(s.bandaAUm, LIMITS.myosinUm);
        near(s.bandaIUm, s.sarcomereUm - s.bandaAUm);
        assert.ok(s.bandaIUm >= 0);
      }
      const a = simModel({ atpEnd: n }, "com-atp", 0), b = simModel({ atpEnd: n }, "com-atp", 1000);
      assert.equal(a.lockUm, b.lockUm);
      assert.equal(a.finalState, b.finalState);
      assert.equal(b.lockUm, b.sarcomereUm);
      assert.equal(b.finalState, b.state);
    }
  });
  it("rótulo difere entre variantes; ciclo gira com ATP", () => {
    assert.notEqual(simModel({}, "com-atp", 0).atpLabel, simModel({}, "sem-atp", 0).atpLabel);
    assert.deepEqual([0, 1, 2, 3].map((k) => simModel({ atpEnd: 3 }, "com-atp", k * LIMITS.cycleSeconds).cyclePhase), [0, 1, 2, 3]);
  });
  it("sem NaN com entradas ruins", () => {
    const cases = [[{ atpEnd: 3 }, "com-atp", undefined], [{ atpEnd: 3 }, "com-atp", -5], [{ atpEnd: 7 }], [{ atpEnd: -1 }], [{ atpEnd: 1.5 }], [{ atpEnd: undefined }], [undefined, "x", NaN]];
    for (const c of cases) {
      const s = simModel(...c);
      for (const v of Object.values(s)) if (typeof v === "number") assert.ok(Number.isFinite(v));
      assert.ok([0, 1, 2, 3].includes(s.atpEnd));
    }
    assert.equal(simModel({ atpEnd: 7 }).atpEnd, 3);
    assert.equal(simModel({ atpEnd: -1 }).atpEnd, 0);
    assert.equal(simModel({ atpEnd: 1.5 }).atpEnd, 2);
    assert.equal(simModel({}, "sem-atp").atpEnd, VARIANTS["sem-atp"].atpEnd);
  });
});
