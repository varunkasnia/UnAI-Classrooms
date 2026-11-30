import assert from "node:assert/strict";
import test from "node:test";
import {
  Engine,
  defaults,
  encoder,
  fk,
  guided,
  hits,
  ik,
  parseScene,
  replay,
} from "./index.ts";

test("FK, IK branches, unreachable targets and joint bounds", () => {
  assert.ok(Math.abs(fk([0, 0])[0] - 0.6) < 1e-10);
  assert.ok(Math.abs(fk([Math.PI / 2, 0])[1] - 0.6) < 1e-10);
  const point = fk([0.6, -1.2]);
  const branches = ik(point, [0.6, -1.2]);
  assert.equal(branches.length, 2);
  assert.ok(branches[0][1] < 0);
  for (const q of branches)
    assert.ok(Math.hypot(fk(q)[0] - point[0], fk(q)[1] - point[1]) < 1e-6);
  assert.deepEqual(ik([0.7, 0], [0, 0]), []);
  assert.deepEqual(ik([0.05, 0], [0, 0]), []);
  assert.deepEqual(ik(point, [0, 0], { ...defaults, limit2: 5 }), []);
});
test("segment clearance and encoder quantization", () => {
  assert.ok(hits([-0.5, 0.23], [0, 0.23]));
  assert.ok(!hits([0.1, 0], [0.5, 0.2]));
  assert.equal(encoder(0.1, 64), (2 * Math.PI) / 64);
});
test("reference replay is deterministic and sorts five and ten parts", () => {
  for (const goal of [5, 10]) {
    const result = replay(guided(), 73, goal, 21600);
    assert.deepEqual(result, replay(guided(), 73, goal, 21600));
    assert.equal(result.phase, "complete", result.fault);
    assert.equal(result.correct, goal);
    assert.equal(result.collisions + result.overloads, 0);
  }
});
test("faults, stale part, stop latch and bounded scene", () => {
  const scene = guided();
  scene.config.stopAtPick = false;
  scene.config.conveyorSpeed = 0.35;
  assert.match(replay(scene, 73, 5, 1000).fault, /Missed pickup/);
  scene.config.stopAtPick = true;
  scene.config.payload = 1;
  assert.equal(replay(scene, 73, 5, 1000).overloads, 1);
  scene.wires = [];
  assert.match(replay(scene, 73, 5, 100).fault, /Missing connection/);
  const engine = new Engine(guided());
  engine.tick();
  engine.emergency();
  const time = engine.state.t;
  engine.tick();
  assert.equal(engine.state.t, time);
  assert.equal(new Engine(guided()).state.t, 0);
  assert.throws(() =>
    parseScene({ ...guided(), config: { ...defaults, l1: 100 } }),
  );
});

test("fixture placement produces an actual collision and moving-belt challenge is feasible", () => {
  const collision = guided();
  collision.fixture = [0.1, -0.08];
  const rejected = replay(collision, 73, 5, 21600);
  assert.equal(rejected.collisions, 1);
  assert.match(rejected.fault, /Collision/);
  const moving = guided();
  Object.assign(moving.config, {
    stopAtPick: false,
    conveyorSpeed: 0.05,
    sensorOffset: 0.015,
    delay: 0.025,
  });
  const result = replay(moving, 73, 10, 21600);
  assert.equal(result.correct, 10);
  assert.ok(result.cycles.reduce((a, b) => a + b, 0) / 10 <= 1.25);
});
