export const ENGINE_VERSION = "sorting-cell/1";
export const DT = 1 / 120;
const RAD = Math.PI / 180;
export type Point = [number, number];
export type Joint = [number, number];
type PortKind =
  | "digital"
  | "feedback"
  | "command"
  | "power"
  | "shaft"
  | "mount";
type Port = [id: string, direction: "in" | "out", kind: PortKind];
export const components = {
  base: {
    name: "Robot base",
    category: "Mechanical",
    size: [84, 84],
    ports: [["mount", "out", "mount"]],
    detail: "Rigid datum for joint 1. Defines the origin of the cell frame.",
  },
  servo: {
    name: "Industrial servo",
    category: "Actuation",
    size: [68, 78],
    ports: [
      ["power", "in", "power"],
      ["shaft", "out", "shaft"],
      ["mount", "in", "mount"],
    ],
    detail:
      "Generic servo assembly. The model limits joint speed and abstracts current, torque and temperature.",
  },
  encoder: {
    name: "Incremental encoder",
    category: "Sensing",
    size: [42, 42],
    ports: [
      ["shaft", "in", "shaft"],
      ["position", "out", "feedback"],
    ],
    detail:
      "Quantizes angular position by counts per revolution. Feedback is sampled in simulation time.",
  },
  link1: {
    name: "Proximal link",
    category: "Mechanical",
    size: [350, 35],
    ports: [
      ["pivot", "in", "shaft"],
      ["tip", "out", "mount"],
    ],
    detail: "First rigid arm link. Length is measured between joint axes.",
  },
  link2: {
    name: "Distal link",
    category: "Mechanical",
    size: [250, 29],
    ports: [
      ["pivot", "in", "mount"],
      ["tool", "out", "mount"],
    ],
    detail:
      "Second rigid arm link. Its angle is relative to the proximal link.",
  },
  gripper: {
    name: "Parallel gripper",
    category: "Actuation",
    size: [54, 46],
    ports: [
      ["mount", "in", "mount"],
      ["close", "in", "digital"],
    ],
    detail:
      "Idealized lift and jaws. Attachment requires a present part and payload within the configured rating.",
  },
  conveyor: {
    name: "Belt conveyor",
    category: "Handling",
    size: [390, 86],
    ports: [
      ["enable", "in", "digital"],
      ["power", "in", "power"],
    ],
    detail:
      "Moves parts towards the pick point. Stop-at-pick mode holds a part for commissioning.",
  },
  sensor: {
    name: "Photoelectric sensor",
    category: "Sensing",
    size: [35, 27],
    ports: [
      ["power", "in", "power"],
      ["detect", "out", "digital"],
    ],
    detail:
      "A virtual beam triggers when a part crosses it. Item class comes from supplied metadata.",
  },
  controller: {
    name: "Cell controller",
    category: "Control",
    size: [115, 75],
    ports: [
      ["detect", "in", "digital"],
      ["position", "in", "feedback"],
      ["safe", "in", "digital"],
      ["move", "out", "command"],
      ["close", "out", "digital"],
      ["belt", "out", "digital"],
      ["power", "in", "power"],
    ],
    detail: "Sequences pickup and placement with a configurable control delay.",
  },
  drive: {
    name: "Servo drive",
    category: "Control",
    size: [57, 83],
    ports: [
      ["command", "in", "command"],
      ["supply", "in", "power"],
      ["motor", "out", "power"],
    ],
    detail:
      "Accepts a motion command. Electrical waveforms are outside this model.",
  },
  supply: {
    name: "DC power supply",
    category: "Power",
    size: [59, 81],
    ports: [["bus", "out", "power"]],
    detail:
      "Represents the shared power supply in the connection graph. No electrical load model.",
  },
  estop: {
    name: "Emergency stop",
    category: "Safety",
    size: [53, 55],
    ports: [["safe", "out", "digital"]],
    detail:
      "Latches simulated motion off until reset. The virtual interlock is a teaching model.",
  },
  scope: {
    name: "Signal timing monitor",
    category: "Instruments",
    size: [100, 66],
    ports: [["probe", "in", "digital"]],
    detail: "Plots a modeled binary signal against simulation time.",
  },
} as const satisfies Record<
  string,
  {
    name: string;
    category: string;
    size: readonly [number, number];
    ports: readonly Port[];
    detail: string;
  }
>;
export type Component = keyof typeof components;
export const required: [string, string][] = [
  ["base.mount", "servo.mount"],
  ["servo.shaft", "encoder.shaft"],
  ["servo.shaft", "link1.pivot"],
  ["link1.tip", "link2.pivot"],
  ["link2.tool", "gripper.mount"],
  ["sensor.detect", "controller.detect"],
  ["encoder.position", "controller.position"],
  ["estop.safe", "controller.safe"],
  ["controller.move", "drive.command"],
  ["controller.close", "gripper.close"],
  ["controller.belt", "conveyor.enable"],
  ["supply.bus", "drive.supply"],
  ["supply.bus", "sensor.power"],
  ["supply.bus", "controller.power"],
  ["supply.bus", "conveyor.power"],
  ["drive.motor", "servo.power"],
];
export type Scene = {
  version: 1;
  parts: Partial<Record<Component, Point>>;
  wires: [string, string][];
  config: Config;
  fixture?: Point;
};
const bounds = {
  l1: [0.15, 0.5],
  l2: [0.15, 0.5],
  limit1: [5, 180],
  limit2: [5, 180],
  jointSpeed: [15, 180],
  counts: [64, 8192],
  noise: [0, 1],
  detectionDelay: [0, 1],
  conveyorSpeed: [0.025, 0.35],
  sensorOffset: [0.015, 0.15],
  spacing: [0.03, 0.45],
  dwell: [0.05, 1],
  payload: [0.05, 3],
  rating: [0.05, 3],
  delay: [0, 1],
} as const;
export type Config = Record<keyof typeof bounds, number> & {
  stopAtPick: boolean;
};
export const defaults: Config = {
  l1: 0.35,
  l2: 0.25,
  limit1: 170,
  limit2: 170,
  jointSpeed: 90,
  counts: 2048,
  noise: 0.03,
  detectionDelay: 0.03,
  conveyorSpeed: 0.1,
  sensorOffset: 0.07,
  spacing: 0.14,
  dwell: 0.16,
  payload: 0.35,
  rating: 0.75,
  delay: 0.05,
  stopAtPick: true,
};
export const range = bounds;
export const pick: Point = [0.35, 0.15];
export const bins: Point[] = [
  [0.25, 0.3],
  [0.4, -0.15],
];
export const obstacle = { x: -0.2, y: 0.19, w: 0.08, h: 0.09 };
export const home: Joint = [-0.45, 1.3];
export function guided(): Scene {
  return {
    version: 1,
    config: { ...defaults },
    parts: {
      base: [0, 0],
      servo: [0, 0],
      encoder: [0, 0],
      link1: [0, 0],
      link2: [0, 0],
      gripper: [0, 0],
      conveyor: [0.35, 0.2],
      sensor: [0.28, 0.23],
      controller: [-0.4, -0.2],
      drive: [-0.25, -0.24],
      supply: [-0.46, -0.34],
      estop: [-0.1, -0.29],
      scope: [-0.37, 0.16],
    },
    wires: [...required, ["sensor.detect", "scope.probe"]],
  };
}
export function connectionError(
  wire: [string, string],
  parts: Scene["parts"],
): string | undefined {
  const lookup = (name: string) => {
    const [type, id, ...extra] = name.split(".");
    if (
      extra.length ||
      !Object.hasOwn(components, type) ||
      !Object.hasOwn(parts, type)
    )
      return;
    return (components[type as Component].ports as readonly Port[]).find(
      (port) => port[0] === id,
    );
  };
  const from = lookup(wire[0]),
    to = lookup(wire[1]);
  if (!from || !to) return "Place both components and select existing ports.";
  if (from[1] !== "out" || to[1] !== "in" || from[2] !== to[2])
    return "Connect an output to an input of the same type.";
}
export function parseScene(input: unknown): Scene {
  if (!input || typeof input !== "object")
    throw Error("Scene must be an object.");
  const { version, parts, wires, config, fixture } = input as Scene;
  if (
    version !== 1 ||
    !parts ||
    Array.isArray(parts) ||
    typeof parts !== "object" ||
    !Array.isArray(wires) ||
    wires.length > 30 ||
    !config ||
    typeof config !== "object" ||
    typeof config.stopAtPick !== "boolean"
  )
    throw Error("Invalid scene schema.");
  const normalized: Scene = {
    version,
    parts: {},
    wires: [],
    config: { ...defaults, stopAtPick: config.stopAtPick },
  };
  for (const [key, [min, max]] of Object.entries(bounds)) {
    const field = key as keyof typeof bounds,
      value = config[field];
    if (
      typeof value !== "number" ||
      !Number.isFinite(value) ||
      value < min ||
      value > max ||
      (key === "counts" && !Number.isInteger(value))
    )
      throw Error(`Invalid parameter: ${key}.`);
    normalized.config[field] = value;
  }
  for (const [key, point] of Object.entries(parts)) {
    if (
      !Object.hasOwn(components, key) ||
      !Array.isArray(point) ||
      point.length !== 2 ||
      point.some(
        (v) => typeof v !== "number" || !Number.isFinite(v) || Math.abs(v) > 1,
      )
    )
      throw Error("Invalid component or location.");
    normalized.parts[key as Component] = point;
  }
  if (fixture !== undefined) {
    if (
      !Array.isArray(fixture) ||
      fixture.length !== 2 ||
      fixture.some(
        (v) =>
          typeof v !== "number" || !Number.isFinite(v) || v < -0.45 || v > 0.45,
      )
    )
      throw Error("Invalid fixture position.");
    normalized.fixture = fixture;
  }
  const used = new Set<string>();
  for (const wire of wires) {
    if (
      !Array.isArray(wire) ||
      wire.length !== 2 ||
      wire.some((v) => typeof v !== "string" || v.length > 50)
    )
      throw Error("Invalid connection data.");
    const problem = connectionError(wire, normalized.parts);
    if (problem) throw Error(problem);
    if (used.has(wire[1])) throw Error("Each input accepts one connection.");
    used.add(wire[1]);
    normalized.wires.push(wire);
  }
  return normalized;
}
export function assemblyIssue(scene: Scene) {
  const missing = required.find(
    ([a, b]) => !scene.wires.some(([x, y]) => x === a && y === b),
  );
  return missing ? `Missing connection: ${missing.join(" → ")}.` : undefined;
}
export function fk(q: Joint, l1 = 0.35, l2 = 0.25): Point {
  return [
    l1 * Math.cos(q[0]) + l2 * Math.cos(q[0] + q[1]),
    l1 * Math.sin(q[0]) + l2 * Math.sin(q[0] + q[1]),
  ];
}
const wrap = (angle: number) => Math.atan2(Math.sin(angle), Math.cos(angle));
export function ik(target: Point, near: Joint, c: Config = defaults): Joint[] {
  const [x, y] = target;
  const { l1, l2 } = c;
  if (Math.hypot(x, y) < 1e-10) return [];
  const cosine = (x * x + y * y - l1 * l1 - l2 * l2) / (2 * l1 * l2);
  if (cosine < -1 - 1e-10 || cosine > 1 + 1e-10) return [];
  const elbow = Math.acos(Math.max(-1, Math.min(1, cosine)));
  return (elbow < 1e-10 ? [elbow] : [elbow, -elbow])
    .map(
      (q2): Joint => [
        wrap(
          Math.atan2(y, x) -
            Math.atan2(l2 * Math.sin(q2), l1 + l2 * Math.cos(q2)),
        ),
        q2,
      ],
    )
    .filter(
      (q) =>
        Math.abs(q[0]) <= c.limit1 * RAD + 1e-10 &&
        Math.abs(q[1]) <= c.limit2 * RAD + 1e-10,
    )
    .sort(
      (a, b) =>
        Math.hypot(a[0] - near[0], a[1] - near[1]) -
        Math.hypot(b[0] - near[0], b[1] - near[1]),
    );
}
export function hits(a: Point, b: Point, box = obstacle) {
  const margin = 0.021;
  let enter = 0,
    exit = 1;
  for (const [i, min, max] of [
    [0, box.x - margin, box.x + box.w + margin],
    [1, box.y - margin, box.y + box.h + margin],
  ]) {
    const delta = b[i] - a[i];
    if (Math.abs(delta) < 1e-12) {
      if (a[i] < min || a[i] > max) return false;
      continue;
    }
    const first = (min - a[i]) / delta,
      last = (max - a[i]) / delta;
    enter = Math.max(enter, Math.min(first, last));
    exit = Math.min(exit, Math.max(first, last));
    if (enter > exit) return false;
  }
  return true;
}
export const encoder = (angle: number, counts: number) =>
  Math.round((angle / (2 * Math.PI)) * counts) * ((2 * Math.PI) / counts);
export type Phase =
  | "idle"
  | "detect"
  | "move-to-pick"
  | "grip"
  | "move-to-bin"
  | "release"
  | "return"
  | "fault"
  | "complete"
  | "e-stop";
export type Event = { t: number; message: string };
export type Snapshot = {
  phase: Phase;
  t: number;
  q: Joint;
  target: Joint;
  position: Point;
  error: number;
  enc: Joint;
  rpm: number;
  item: number;
  itemY: number;
  attached: boolean;
  detected: boolean;
  belt: boolean;
  counts: [number, number];
  cycles: number[];
  placements: number[];
  events: Event[];
  fault: string;
  collisions: number;
  overloads: number;
  correct: number;
  goal: number;
  seed: number;
};
export class Engine {
  scene: Scene;
  state: Snapshot;
  private ticks = 0;
  private random: number;
  private since = 0;
  private cycleStart = 0;
  private wait = 0;
  constructor(input: Scene, seed = 73, goal = 5) {
    this.scene = parseScene(input);
    if (
      !Number.isInteger(seed) ||
      seed < 1 ||
      seed > 0xffffffff ||
      ![5, 10].includes(goal)
    )
      throw Error("Invalid run settings.");
    this.random = seed;
    this.state = {
      phase: "idle",
      t: 0,
      q: [...home],
      target: [...home],
      position: [0, 0],
      error: 0,
      enc: [0, 0],
      rpm: 0,
      item: 0,
      itemY:
        pick[1] + this.scene.config.sensorOffset + this.scene.config.spacing,
      attached: false,
      detected: false,
      belt: true,
      counts: [0, 0],
      cycles: [],
      placements: [],
      events: [],
      fault: "",
      collisions: 0,
      overloads: 0,
      correct: 0,
      goal,
      seed,
    };
    this.telemetry(0);
  }
  private log(message: string) {
    const { events, t } = this.state;
    events.push({ t, message });
    if (events.length > 48) events.shift();
  }
  private change(phase: Phase) {
    this.state.phase = phase;
    this.since = this.ticks;
  }
  private fail(message: string) {
    this.state.fault = message;
    this.state.belt = false;
    this.state.rpm = 0;
    this.change("fault");
    this.log(message);
  }
  emergency() {
    this.state.belt = false;
    this.state.rpm = 0;
    this.change("e-stop");
    this.log("Emergency stop latched. Reset to move.");
  }
  private randomUnit() {
    let value = this.random;
    value ^= value << 13;
    value ^= value >>> 17;
    value ^= value << 5;
    this.random = value >>> 0;
    return this.random / 4294967296;
  }
  private telemetry(velocity: number) {
    const s = this.state,
      c = this.scene.config;
    s.position = fk(s.q, c.l1, c.l2);
    const target = fk(s.target, c.l1, c.l2);
    s.error = Math.hypot(s.position[0] - target[0], s.position[1] - target[1]);
    s.enc = [encoder(s.q[0], c.counts), encoder(s.q[1], c.counts)];
    s.rpm = (velocity * 60) / (Math.PI * 2);
  }
  private target(point: Point, phase: Phase) {
    const result = ik(point, this.state.q, this.scene.config)[0];
    if (!result) {
      this.fail(
        "Unreachable target under the configured link lengths and joint limits.",
      );
      return;
    }
    this.state.target = result;
    this.change(phase);
  }
  private collision(q: Joint) {
    const c = this.scene.config;
    const origin = this.scene.fixture || [obstacle.x, obstacle.y];
    const box = { ...obstacle, x: origin[0], y: origin[1] };
    const elbow: Point = [c.l1 * Math.cos(q[0]), c.l1 * Math.sin(q[0])];
    return hits([0, 0], elbow, box) || hits(elbow, fk(q, c.l1, c.l2), box);
  }
  private move() {
    const s = this.state,
      c = this.scene.config;
    const delta: Joint = [s.target[0] - s.q[0], s.target[1] - s.q[1]];
    const travel = Math.max(...delta.map(Math.abs));
    const factor = travel ? Math.min(1, (c.jointSpeed * RAD * DT) / travel) : 1;
    const steps = Math.max(1, Math.ceil((travel * factor) / 0.002));
    for (let i = 1; i <= steps; i++) {
      const q: Joint = [
        s.q[0] + (delta[0] * factor * i) / steps,
        s.q[1] + (delta[1] * factor * i) / steps,
      ];
      if (this.collision(q)) {
        s.collisions++;
        this.fail(
          "Collision predicted. The arm stopped before intersecting the fixture.",
        );
        return false;
      }
    }
    s.q = [s.q[0] + delta[0] * factor, s.q[1] + delta[1] * factor];
    this.telemetry((travel * factor) / DT);
    return factor === 1;
  }
  tick() {
    const s = this.state,
      c = this.scene.config;
    if (["fault", "complete", "e-stop"].includes(s.phase)) return;
    this.ticks++;
    s.t = this.ticks * DT;
    s.rpm = 0;
    if (s.t > 180) {
      this.fail("Run exceeded the 180-second simulation budget.");
      return;
    }
    if (this.ticks === 1) {
      const issue = assemblyIssue(this.scene);
      if (issue) {
        this.fail(issue);
        return;
      }
      if (
        Math.abs(home[0]) > c.limit1 * RAD ||
        Math.abs(home[1]) > c.limit2 * RAD
      ) {
        this.fail("Home pose is outside the configured joint limits.");
        return;
      }
      if (this.collision(s.q)) {
        s.collisions++;
        this.fail(
          "Collision at the home pose. Clear the fixture before running.",
        );
        return;
      }
      this.log("Cycle started. Awaiting photoelectric trigger.");
    }
    const elapsed = (this.ticks - this.since) * DT;
    if (
      !s.attached &&
      ["idle", "detect", "move-to-pick", "grip"].includes(s.phase)
    ) {
      const next = s.itemY - c.conveyorSpeed * DT;
      s.itemY = c.stopAtPick ? Math.max(pick[1], next) : next;
      s.belt = !c.stopAtPick || s.itemY > pick[1];
      if (s.itemY < pick[1] - 0.018) {
        this.fail("Missed pickup: the workpiece passed the pick window.");
        return;
      }
    } else {
      s.belt = false;
    }
    switch (s.phase) {
      case "idle":
        if (s.itemY <= pick[1] + c.sensorOffset) {
          this.cycleStart = this.ticks;
          this.wait = Math.max(
            0,
            c.detectionDelay + (this.randomUnit() * 2 - 1) * c.noise,
          );
          this.change("detect");
        }
        break;
      case "detect":
        if (!s.detected && elapsed >= this.wait) {
          s.detected = true;
          this.log(
            `Beam triggered · part ${s.item + 1} · type ${s.item % 2 ? "B" : "A"}.`,
          );
        }
        if (elapsed >= this.wait + c.delay) this.target(pick, "move-to-pick");
        break;
      case "move-to-pick":
        if (this.move()) this.change("grip");
        break;
      case "grip":
        if (elapsed < c.dwell || s.itemY > pick[1] + 0.018) break;
        if (c.payload > c.rating) {
          s.overloads++;
          this.fail("Overload: workpiece exceeds the gripper payload rating.");
          break;
        }
        s.attached = true;
        s.detected = false;
        this.log("Gripper attached workpiece.");
        this.target(bins[s.item % 2], "move-to-bin");
        break;
      case "move-to-bin":
        if (this.move()) this.change("release");
        break;
      case "release":
        if (elapsed < c.dwell) break;
        if (
          !s.attached ||
          Math.hypot(
            s.position[0] - bins[s.item % 2][0],
            s.position[1] - bins[s.item % 2][1],
          ) > 0.01
        ) {
          this.fail("Release was outside the assigned bin.");
          break;
        }
        s.attached = false;
        s.correct++;
        s.counts[s.item % 2]++;
        s.cycles.push((this.ticks - this.cycleStart) * DT);
        s.placements.push(s.t);
        this.log(`Placed part ${s.item + 1} in bin ${s.item % 2 ? "B" : "A"}.`);
        s.target = [...home];
        this.change("return");
        break;
      case "return":
        if (!this.move()) break;
        if (s.correct >= s.goal) {
          this.change("complete");
          this.log("Sorting target achieved.");
          break;
        }
        s.item++;
        s.itemY = pick[1] + c.sensorOffset + c.spacing;
        this.change("idle");
        break;
    }
  }
}
export const simulationAdapters = { [ENGINE_VERSION]: Engine } as const;

export function replay(
  scene: Scene,
  seed: number,
  goal: number,
  ticks: number,
) {
  if (!Number.isInteger(ticks) || ticks < 1 || ticks > 21601)
    throw Error("Invalid simulation duration.");
  const engine = new Engine(scene, seed, goal);
  for (let i = 0; i < ticks; i++) engine.tick();
  return engine.state;
}
