"use client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Activity,
  BookOpen,
  Cable,
  ChevronDown,
  FlaskConical,
  Grid2X2,
  Hand,
  Minus,
  Pause,
  Play,
  Plus,
  Redo2,
  RotateCcw,
  Save,
  Search,
  SkipForward,
  Square,
  Undo2,
} from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import Image from "next/image";
import Link from "next/link";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import {
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  assemblyIssue,
  components,
  connectionError,
  defaults,
  DT,
  guided,
  obstacle,
  parseScene,
  range,
  type Component,
  type Config,
  type Point,
  type Scene,
  type Snapshot,
} from "@practicx/simulation";
import { api, session, type Attempt } from "../api";
import { CellCanvas } from "./canvas";
import { useAssembly } from "./store";

const params: Record<Component, [keyof Config, string, string][]> = {
  base: [],
  servo: [
    ["jointSpeed", "Joint speed", "°/s"],
    ["limit1", "Joint 1 limit", "°"],
    ["limit2", "Joint 2 limit", "°"],
  ],
  encoder: [["counts", "Encoder resolution", "counts/rev"]],
  link1: [["l1", "Link length", "m"]],
  link2: [["l2", "Link length", "m"]],
  gripper: [
    ["payload", "Part payload", "kg"],
    ["rating", "Payload rating", "kg"],
    ["dwell", "Lift / jaw dwell", "s"],
  ],
  conveyor: [
    ["conveyorSpeed", "Belt speed", "m/s"],
    ["spacing", "Item spacing", "m"],
  ],
  sensor: [
    ["sensorOffset", "Beam distance before pick", "m"],
    ["detectionDelay", "Detection delay", "s"],
    ["noise", "Seeded timing jitter", "s"],
  ],
  controller: [["delay", "Control delay", "s"]],
  drive: [],
  supply: [],
  estop: [],
  scope: [],
};
type Draft = { scene: Scene | null; revision: number };
type Sample = { t: number; value: number };
const blank = (): Scene => ({
  version: 1,
  parts: {},
  wires: [],
  config: { ...defaults },
});
const terminal = (phase?: string) =>
  ["complete", "fault", "e-stop"].includes(phase || "");
const degrees = (q?: number) => (((q || 0) * 180) / Math.PI).toFixed(1);

export function Workshop() {
  const identity = useQuery({ queryKey: ["session"], queryFn: session });
  const authorization = useQuery({
    queryKey: ["course"],
    queryFn: () => api("course/"),
  });
  if (authorization.isPending)
    return (
      <p className="lab-loading" role="status">
        Checking workshop access…
      </p>
    );
  if (authorization.isError)
    return (
      <p className="lab-loading" role="alert">
        Workshop unavailable. {authorization.error.message}{" "}
        <Link href="/catalog">View catalogue</Link>
      </p>
    );
  if (!identity.data?.user) return null;
  const user = identity.data.user;
  return (
    <Lab
      key={user.id}
      account={user.slug + ":" + user.id}
      reduced={!!user.preferences.reduced_effects}
    />
  );
}

function Lab({
  account,
  reduced: profileReduced,
}: {
  account: string;
  reduced: boolean;
}) {
  const systemReduced = useReducedMotion();
  const reduced = profileReduced || !!systemReduced;
  const assembly = useAssembly(),
    cache = useQueryClient(),
    scene = assembly.scene;
  const [ready, setReady] = useState(false),
    [revision, setRevision] = useState(0),
    [saveState, setSaveState] = useState("Loading scene…");
  const [selected, setSelected] = useState<Component | null>("controller"),
    [filter, setFilter] = useState("");
  const [zoom, setZoom] = useState(1),
    [gridOn, setGridOn] = useState(true),
    [pan, setPan] = useState(false),
    [canvasKey, setCanvasKey] = useState(0);
  const [from, setFrom] = useState(""),
    [to, setTo] = useState(""),
    [alert, setAlert] = useState(""),
    [snapshot, setSnapshot] = useState<Snapshot>();
  const [running, setRunning] = useState(false),
    [speed, setSpeed] = useState(1),
    [goal, setGoal] = useState(5),
    [seed, setSeed] = useState(73);
  const [samples, setSamples] = useState<Sample[]>([]),
    [tab, setTab] = useState<"signals" | "events" | "cycles" | "throughput">(
      "signals",
    );
  const [submitted, setSubmitted] = useState<Attempt>(),
    [submitting, setSubmitting] = useState(false);
  const worker = useRef<Worker | null>(null),
    write = useRef(false),
    conflict = useRef(false),
    lastAttempt = useRef<{ fingerprint: string; key: string } | null>(null);
  const sampleTime = useRef(-1);
  const key = "practicx:draft:" + account;
  const probe = scene.wires.find(([, target]) => target === "scope.probe")?.[0];
  const [windowSec, setWindowSec] = useState(5),
    [signalScale, setSignalScale] = useState(1);
  useEffect(() => {
    const engine = new Worker(new URL("./worker.ts", import.meta.url), {
      type: "module",
    });
    worker.current = engine;
    return () => {
      engine.terminate();
      worker.current = null;
    };
  }, []);
  useEffect(() => {
    const engine = worker.current;
    if (!engine) return;
    engine.onmessage = ({
      data,
    }: {
      data: { state?: Snapshot; running?: boolean; error?: string };
    }) => {
      if (data.error) {
        setAlert(data.error);
        setRunning(false);
        return;
      }
      const state = data.state;
      if (!state) return;
      setSnapshot(state);
      setRunning(!!data.running);
      if (state.t === 0) {
        sampleTime.current = -1;
        setSamples([]);
      }
      if (state.t - sampleTime.current >= 0.11 && probe) {
        sampleTime.current = state.t;
        const high =
          probe === "sensor.detect"
            ? state.detected
            : probe === "controller.close"
              ? state.attached
              : probe === "controller.belt"
                ? state.belt
                : probe === "estop.safe"
                  ? state.phase !== "e-stop"
                  : false;
        setSamples((previous) => [
          ...previous.slice(-239),
          { t: state.t, value: Number(high) },
        ]);
      }
    };
    return () => {
      engine.onmessage = null;
    };
  }, [probe]);
  useEffect(() => {
    let active = true;
    void api<Draft>("workshop/draft/")
      .then((remote) => {
        if (!active) return;
        let local: Draft | null = null;
        try {
          const raw = localStorage.getItem(key);
          if (raw) {
            const payload = JSON.parse(raw);
            local = {
              scene: parseScene(payload.scene),
              revision: payload.revision,
            };
          }
        } catch {}
        if (local?.scene && local.revision === remote.revision) {
          useAssembly.getState().load(local.scene, true);
          setSaveState("Recovered unsaved edits");
        } else if (local?.scene && local.revision !== remote.revision) {
          useAssembly.getState().load(local.scene, true);
          conflict.current = true;
          setSaveState(
            "Recovered local edits. A newer server revision exists.",
          );
        } else {
          useAssembly
            .getState()
            .load(remote.scene ? parseScene(remote.scene) : guided());
          setSaveState(
            remote.scene ? "Saved scene restored" : "Guided scene loaded",
          );
        }
        setRevision(remote.revision);
        setReady(true);
      })
      .catch((error: Error) => {
        if (active) setSaveState(error.message);
      });
    return () => {
      active = false;
    };
  }, [key]);
  useEffect(() => {
    if (ready) worker.current?.postMessage({ type: "load", scene, goal, seed });
  }, [scene, ready, goal, seed]);
  useEffect(() => {
    function pause() {
      if (document.hidden) worker.current?.postMessage({ type: "pause" });
    }
    document.addEventListener("visibilitychange", pause);
    return () => document.removeEventListener("visibilitychange", pause);
  }, []);
  const save = useCallback(async () => {
    if (!ready || write.current || conflict.current) return;
    write.current = true;
    setSaveState("Saving scene…");
    try {
      const remote = await api<{ revision: number }>("workshop/draft/", "PUT", {
        scene,
        revision,
      });
      setRevision(remote.revision);
      if (useAssembly.getState().scene === scene) {
        useAssembly.getState().clean();
        localStorage.removeItem(key);
        setSaveState("Scene saved");
      } else setSaveState("Unsaved edits");
    } catch (error) {
      if (error instanceof Error && "status" in error && error.status === 409)
        conflict.current = true;
      setSaveState((error as Error).message);
    } finally {
      write.current = false;
    }
  }, [ready, scene, revision, key]);
  useEffect(() => {
    if (!ready || !assembly.changed) return;
    try {
      localStorage.setItem(key, JSON.stringify({ scene, revision }));
    } catch {}
    const timer = setTimeout(() => void save(), 3000);
    return () => clearTimeout(timer);
  }, [ready, assembly.changed, scene, revision, key, save]);
  async function recoverRemote() {
    try {
      const remote = await api<Draft>("workshop/draft/");
      localStorage.removeItem(key);
      conflict.current = false;
      setRevision(remote.revision);
      useAssembly
        .getState()
        .load(remote.scene ? parseScene(remote.scene) : guided());
      setSaveState("Server scene restored");
    } catch (error) {
      setSaveState((error as Error).message);
    }
  }
  const editing = ready && !running && snapshot?.phase !== "e-stop";
  const safePoint = (point: Point): Point =>
    point.map((value) =>
      Math.max(-0.85, Math.min(0.85, Math.round(value * 100) / 100)),
    ) as Point;
  function place(part: Component, point?: Point) {
    setSelected(part);
    if (!editing || scene.parts[part]) return;
    const slots: Point[] = [
      [-0.39, 0.36],
      [-0.22, 0.37],
      [-0.06, 0.38],
      [-0.39, 0.2],
      [-0.27, 0.12],
      [-0.38, -0.05],
      [-0.24, -0.12],
      [-0.43, -0.23],
      [-0.23, -0.27],
      [-0.06, -0.27],
      [0.13, -0.27],
      [0.32, -0.29],
      [0.54, -0.26],
    ];
    const used = Object.values(scene.parts);
    const available = slots.find(([a, b]) =>
      used.every(([x, y]) => Math.hypot(x - a, y - b) > 0.075),
    ) || [0, 0];
    assembly.edit({
      ...scene,
      parts: { ...scene.parts, [part]: safePoint(point || available) },
    });
  }
  function move(part: Component, point: Point) {
    if (editing)
      assembly.edit({
        ...scene,
        parts: { ...scene.parts, [part]: safePoint(point) },
      });
  }
  function remove(part: Component) {
    const parts = { ...scene.parts };
    delete parts[part];
    assembly.edit({
      ...scene,
      parts,
      wires: scene.wires.filter((wire) =>
        wire.every((endpoint) => !endpoint.startsWith(part + ".")),
      ),
    });
    setFrom("");
    setTo("");
  }
  function parameter(name: keyof Config, value: number | boolean) {
    try {
      assembly.edit(
        parseScene({ ...scene, config: { ...scene.config, [name]: value } }),
      );
      setAlert("");
    } catch (error) {
      setAlert((error as Error).message);
    }
  }
  function wirePorts(output: string, input: string) {
    if (!editing || !output || !input) return;
    const wire: [string, string] = [output, input];
    const error = connectionError(wire, scene.parts);
    if (error) {
      setAlert(error);
      return;
    }
    assembly.edit({
      ...scene,
      wires: [...scene.wires.filter(([, target]) => target !== input), wire],
    });
    setAlert("");
    setFrom("");
    setTo("");
  }
  function connect(event: FormEvent) {
    event.preventDefault();
    wirePorts(from, to);
  }
  function connectPort(socket: string, direction: "in" | "out") {
    if (!editing) return;
    setSelected(socket.split(".")[0] as Component);
    if (direction === "out") setFrom(socket);
    else if (from) wirePorts(from, socket);
    else setTo(socket);
  }
  function reset() {
    worker.current?.postMessage({ type: "load", scene, goal, seed });
    setAlert("");
    setSubmitted(undefined);
  }
  function command(type: string) {
    worker.current?.postMessage({ type, speed });
  }
  function changeSpeed(value: number) {
    setSpeed(value);
    if (running) worker.current?.postMessage({ type: "run", speed: value });
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!snapshot || running || snapshot.t <= 0 || snapshot.phase === "e-stop")
      return;
    const data = new FormData(event.currentTarget);
    const input = {
      scene,
      seed,
      goal,
      ticks: Math.round(snapshot.t / DT),
      observations: String(data.get("observations") || ""),
      reflection: String(data.get("reflection") || ""),
    };
    const fingerprint = JSON.stringify(input);
    if (lastAttempt.current?.fingerprint !== fingerprint)
      lastAttempt.current = { fingerprint, key: crypto.randomUUID() };
    setSubmitting(true);
    setAlert("");
    try {
      await save();
      const result = await api<Attempt>("experiments/", "POST", {
        ...input,
        request_id: lastAttempt.current.key,
      });
      setSubmitted(result);
      await cache.invalidateQueries({ queryKey: ["course"] });
      await cache.invalidateQueries({ queryKey: ["experiments"] });
    } catch (error) {
      setAlert((error as Error).message);
    } finally {
      setSubmitting(false);
    }
  }
  const parts = (Object.keys(components) as Component[]).filter((key) =>
    [components[key].name, components[key].category]
      .join(" ")
      .toLowerCase()
      .includes(filter.toLowerCase()),
  );
  const ports = (Object.keys(scene.parts) as Component[]).flatMap((key) =>
    components[key].ports.map(([id, direction, type]) => ({
      id: key + "." + id,
      direction,
      type,
    })),
  );
  const issue = assemblyIssue(scene);
  const active = selected && components[selected],
    canRun = ready && !terminal(snapshot?.phase);
  const last = samples.at(-1)?.t || 0;
  const plot = samples.filter((sample) => sample.t >= last - windowSec);
  const trace = plot.length
    ? plot
        .flatMap((sample, i) => {
          const a =
              48 +
              ((windowSec - Math.min(windowSec, last - sample.t)) / windowSec) *
                525,
            y = 78 - sample.value * (signalScale === 1 ? 43 : 62);
          return i
            ? [
                `${a},${78 - plot[i - 1].value * (signalScale === 1 ? 43 : 62)}`,
                `${a},${y}`,
              ]
            : [`${a},${y}`];
        })
        .join(" ")
    : "";
  return (
    <div className="workshop">
      <header className="lab-heading">
        <div>
          <div className="lab-kicker">
            <FlaskConical size={15} /> CHAPTER 01 WORKSHOP
          </div>
          <h1>Industrial sorting cell</h1>
          <p>
            Commission a two-joint arm, wire the control signals, and verify the
            sort.
          </p>
        </div>
        <Link href="/learn/1" className="lab-button">
          <BookOpen size={17} /> Lesson
        </Link>
      </header>
      <div className="lab-instruction">
        <div>
          <strong>Aim</strong> Sort five parts in guided mode, or commission ten
          parts in the independent challenge.
        </div>
        <details>
          <summary>
            Commissioning guide <ChevronDown size={14} />
          </summary>
          <ol>
            <li>
              Check the assembly, sensor signal, payload and stop-at-pick mode.
            </li>
            <li>
              Run and observe the beam trigger, placement, return and timing.
              Pause or step to inspect a transition.
            </li>
            <li>
              Log observations and submit. The server computes the results
              independently.
            </li>
          </ol>
          <p>
            Ten-part challenge target is at least 90% accuracy, no collisions or
            overloads, and a mean cycle of 1.25 s or less.
          </p>
        </details>
      </div>
      <section className="lab-toolbar" aria-label="Simulation controls">
        <div className="lab-toolbar-group">
          <button
            className="lab-button run"
            onClick={() => command(running ? "pause" : "run")}
            disabled={!canRun}
          >
            {running ? <Pause size={16} /> : <Play size={16} />}{" "}
            {running ? "Pause" : "Run"}
          </button>
          <button
            className="lab-button"
            onClick={() => command("step")}
            disabled={!canRun || running}
          >
            <SkipForward size={16} /> Step
          </button>
          <button className="lab-button" onClick={reset} disabled={!ready}>
            <RotateCcw size={16} /> Reset
          </button>
          <button
            className="lab-button estop"
            onClick={() => command("estop")}
            disabled={!ready}
          >
            <Square size={14} /> Emergency stop
          </button>
        </div>
        <div className="lab-toolbar-group">
          <label className="sr-only" htmlFor="lab-speed">
            Simulation speed
          </label>
          <select
            id="lab-speed"
            value={speed}
            onChange={(e) => changeSpeed(Number(e.target.value))}
          >
            <option value={0.5}>0.5× speed</option>
            <option value={1}>1× speed</option>
            <option value={2}>2× speed</option>
            <option value={4}>4× speed</option>
          </select>
          <label className="sr-only" htmlFor="lab-goal">
            Sorting target
          </label>
          <select
            id="lab-goal"
            value={goal}
            onChange={(e) => setGoal(Number(e.target.value))}
            disabled={!editing}
          >
            <option value={5}>Guided · 5 parts</option>
            <option value={10}>Challenge · 10 parts</option>
          </select>
          <button
            className="lab-button"
            onClick={() => void save()}
            disabled={!ready}
          >
            <Save size={16} /> Save
          </button>
        </div>
      </section>
      <div className="lab-status">
        <span role="status">{saveState}</span>
        <button
          className="small-lab-link"
          onClick={() => void recoverRemote()}
          disabled={running || snapshot?.phase === "e-stop"}
        >
          Restore server scene
        </button>
        <span
          className={
            terminal(snapshot?.phase) && snapshot?.phase !== "complete"
              ? "fault-text"
              : "run-status"
          }
        >
          {snapshot?.phase === "e-stop"
            ? "Emergency stop latched"
            : snapshot?.phase?.replaceAll("-", " ") || "idle"}
        </span>
      </div>
      <div className="lab-grid">
        <aside className="lab-panel parts">
          <div className="lab-panel-title">
            <h2>Parts drawer</h2>
            <span>{Object.keys(scene.parts).length} installed</span>
          </div>
          <div className="part-search">
            <Search size={16} />
            <input
              aria-label="Search parts"
              placeholder="Search parts"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            />
          </div>
          <div className="part-list">
            {parts.map((key) => (
              <button
                key={key}
                className={selected === key ? "part selected-part" : "part"}
                onClick={() => place(key)}
                draggable={editing && !scene.parts[key]}
                onDragStart={(e) => e.dataTransfer.setData("text/plain", key)}
              >
                <Image
                  src={"/art/" + key + ".svg"}
                  alt=""
                  width={37}
                  height={37}
                  unoptimized
                />
                <span>
                  <strong>{components[key].name}</strong>
                  <small>
                    {scene.parts[key] ? "Installed" : components[key].category}
                  </small>
                </span>
                {!scene.parts[key] && <Plus size={15} />}
              </button>
            ))}
            {!parts.length && <p className="lab-muted">No matching parts.</p>}
          </div>
          <div className="part-footer">
            <button
              className="lab-button"
              disabled={!editing}
              onClick={() => {
                assembly.edit(guided());
                setAlert("");
                setFrom("");
                setTo("");
              }}
            >
              Guided scene
            </button>
            <button
              className="lab-button"
              disabled={!editing}
              onClick={() => {
                assembly.edit(blank());
                setSelected(null);
                setFrom("");
                setTo("");
              }}
            >
              Empty scene
            </button>
          </div>
        </aside>
        <section className="lab-panel canvas-panel">
          <div className="lab-panel-title canvas-tools">
            <h2>
              Cell workspace <span>· top view</span>
            </h2>
            <div>
              <button
                aria-label="Undo"
                title="Undo"
                className="lab-icon"
                disabled={!editing || !assembly.past.length}
                onClick={assembly.undo}
              >
                <Undo2 size={17} />
              </button>
              <button
                aria-label="Redo"
                title="Redo"
                className="lab-icon"
                disabled={!editing || !assembly.future.length}
                onClick={assembly.redo}
              >
                <Redo2 size={17} />
              </button>
              <button
                aria-label="Zoom out"
                title="Zoom out"
                className="lab-icon"
                onClick={() => setZoom(Math.max(0.75, zoom - 0.15))}
              >
                <Minus size={16} />
              </button>
              <button
                aria-label="Reset view"
                title="Reset view"
                className="lab-icon zoom-text"
                onClick={() => {
                  setZoom(1);
                  setCanvasKey(canvasKey + 1);
                }}
              >
                {Math.round(zoom * 100)}%
              </button>
              <button
                aria-label="Zoom in"
                title="Zoom in"
                className="lab-icon"
                onClick={() => setZoom(Math.min(2, zoom + 0.15))}
              >
                <Plus size={16} />
              </button>
              <button
                aria-label="Pan"
                title="Drag to pan"
                aria-pressed={pan}
                className="lab-icon"
                onClick={() => setPan(!pan)}
              >
                <Hand size={15} />
              </button>
              <button
                aria-label="Grid"
                title="Toggle grid"
                aria-pressed={gridOn}
                className="lab-icon"
                onClick={() => setGridOn(!gridOn)}
              >
                <Grid2X2 size={16} />
              </button>
            </div>
          </div>
          <CellCanvas
            key={canvasKey}
            scene={scene}
            snapshot={snapshot}
            selected={selected}
            zoom={zoom}
            setSelected={setSelected}
            move={move}
            place={place}
            gridOn={gridOn}
            panning={pan}
            reduced={reduced}
            activeOutput={from}
            connectPort={connectPort}
          />
          <p className="lab-mobile-note">
            For full assembly, use a desktop or tablet. Guided simulation
            controls work here.
          </p>
          <div className="canvas-status">
            <span>PLANAR MODEL · SI UNITS</span>
            <span>
              BIN A {snapshot?.counts[0] || 0} / BIN B{" "}
              {snapshot?.counts[1] || 0}
            </span>
          </div>
          <details className="fixture-controls">
            <summary>Fixture position</summary>
            <div className="lab-fields split">
              {["X", "Y"].map((axis, index) => (
                <label key={axis}>
                  {axis} from base (m)
                  <input
                    type="number"
                    min={-0.45}
                    max={0.45}
                    step=".01"
                    disabled={!editing}
                    key={scene.fixture?.[index]}
                    defaultValue={
                      scene.fixture?.[index] ??
                      (index ? obstacle.y : obstacle.x)
                    }
                    onBlur={(e) => {
                      const value = e.target.valueAsNumber;
                      if (!Number.isFinite(value)) return;
                      const point: Point = scene.fixture
                        ? [...scene.fixture]
                        : [obstacle.x, obstacle.y];
                      if (point[index] === value) return;
                      point[index] = value;
                      try {
                        assembly.edit(parseScene({ ...scene, fixture: point }));
                        setAlert("");
                      } catch (error) {
                        setAlert((error as Error).message);
                      }
                    }}
                  />
                </label>
              ))}
            </div>
          </details>
        </section>
        <aside className="lab-panel inspector">
          <div className="lab-panel-title">
            <h2>Inspector</h2>
          </div>
          <div className="property-scroll">
            {active && selected ? (
              <>
                <div className="inspect-component">
                  <Image
                    src={"/art/" + selected + ".svg"}
                    width={46}
                    height={46}
                    alt=""
                    unoptimized
                  />
                  <div>
                    <strong>{active.name}</strong>
                    <small>Generic representative</small>
                  </div>
                </div>
                <p className="lab-muted">{active.detail}</p>
                <p className="lab-muted">
                  Nominal footprint {active.size.join(" × ")} mm
                </p>
                {scene.parts[selected] ? (
                  <>
                    <div className="lab-fields">
                      {params[selected].map(([name, label, unit]) => {
                        const numeric = name as keyof typeof range;
                        const limits = range[numeric];
                        return (
                          <label key={name}>
                            {label} <span>{unit}</span>
                            <input
                              type="number"
                              defaultValue={Number(scene.config[name])}
                              key={String(scene.config[name])}
                              disabled={!editing}
                              min={limits[0]}
                              max={limits[1]}
                              step={name === "counts" ? 1 : "any"}
                              onBlur={(e) => {
                                if (
                                  e.target.value &&
                                  Number(e.target.value) !== scene.config[name]
                                )
                                  parameter(name, Number(e.target.value));
                              }}
                            />
                          </label>
                        );
                      })}
                      {selected === "conveyor" && (
                        <label className="check">
                          <input
                            type="checkbox"
                            checked={scene.config.stopAtPick}
                            disabled={!editing}
                            onChange={(e) =>
                              parameter("stopAtPick", e.target.checked)
                            }
                          />{" "}
                          Stop at pick
                        </label>
                      )}
                      {selected === "controller" && (
                        <label>
                          Run seed
                          <input
                            aria-label="Run seed"
                            type="number"
                            min={1}
                            max={4294967295}
                            value={seed}
                            disabled={!editing}
                            onChange={(e) => {
                              const value = Number(e.target.value);
                              if (
                                Number.isInteger(value) &&
                                value >= 1 &&
                                value <= 4294967295
                              )
                                setSeed(value);
                            }}
                          />
                        </label>
                      )}
                    </div>
                    <div className="port-pills">
                      {active.ports.map(([id, direction, type]) => (
                        <button
                          type="button"
                          key={id}
                          className="port-pill"
                          title={direction + " · " + type}
                          disabled={!editing}
                          onClick={() =>
                            direction === "out"
                              ? setFrom(selected + "." + id)
                              : setTo(selected + "." + id)
                          }
                        >
                          {id} <small>{direction}</small>
                        </button>
                      ))}
                    </div>
                    <button
                      className="small-lab-link"
                      disabled={!editing}
                      onClick={() => remove(selected)}
                    >
                      Remove component
                    </button>
                  </>
                ) : (
                  <p className="lab-muted">
                    Select this part in the drawer to install it.
                  </p>
                )}
              </>
            ) : (
              <p className="lab-muted">
                Pick a component to inspect its properties.
              </p>
            )}
            <div className="connections">
              <h3>
                <Cable size={16} /> Connections
              </h3>
              <form className="lab-fields" onSubmit={connect}>
                <label>
                  Output
                  <select
                    aria-label="Output port"
                    value={from}
                    onChange={(e) => setFrom(e.target.value)}
                    disabled={!editing}
                  >
                    <option value="">Select output</option>
                    {ports
                      .filter((p) => p.direction === "out")
                      .map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.id} · {p.type}
                        </option>
                      ))}
                  </select>
                </label>
                <label>
                  Input
                  <select
                    aria-label="Input port"
                    value={to}
                    onChange={(e) => setTo(e.target.value)}
                    disabled={!editing}
                  >
                    <option value="">Select input</option>
                    {ports
                      .filter((p) => p.direction === "in")
                      .map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.id} · {p.type}
                        </option>
                      ))}
                  </select>
                </label>
                <button
                  className="lab-button"
                  disabled={!editing || !from || !to}
                >
                  Connect ports
                </button>
              </form>
              <details>
                <summary>Installed connections ({scene.wires.length})</summary>
                <ul>
                  {scene.wires.map(([a, b]) => (
                    <li key={b}>
                      <span>
                        {a} to {b}
                      </span>
                      <button
                        disabled={!editing}
                        type="button"
                        className="small-lab-link"
                        onClick={() =>
                          assembly.edit({
                            ...scene,
                            wires: scene.wires.filter((w) => w[1] !== b),
                          })
                        }
                      >
                        Disconnect
                      </button>
                    </li>
                  ))}
                </ul>
              </details>
              <p className={issue ? "fault-text" : "run-status"}>
                {issue || "Required connections verified."}
              </p>
            </div>
          </div>
        </aside>
      </div>
      <div className="lab-stats" aria-label="Live telemetry">
        <div>
          <span>Simulation time</span>
          <strong>{(snapshot?.t || 0).toFixed(2)} s</strong>
        </div>
        <div>
          <span>Sorted correctly</span>
          <strong>
            {snapshot?.correct || 0} / {goal}
          </strong>
        </div>
        <div>
          <span>Encoder J1 / J2</span>
          <strong>
            {degrees(snapshot?.enc[0])}° / {degrees(snapshot?.enc[1])}°
          </strong>
        </div>
        <div>
          <span>Joint tachometer</span>
          <strong>{(snapshot?.rpm || 0).toFixed(2)} rpm</strong>
        </div>
        <div>
          <span>Target error</span>
          <strong>{((snapshot?.error || 0) * 1000).toFixed(1)} mm</strong>
        </div>
        <div>
          <span>Throughput</span>
          <strong>
            {snapshot?.t
              ? ((snapshot.correct * 60) / snapshot.t).toFixed(1)
              : "0.0"}{" "}
            / min
          </strong>
        </div>
      </div>
      {alert && (
        <p className="lab-alert" role="alert">
          {alert}
        </p>
      )}
      {snapshot?.fault && (
        <p className="lab-alert" role="alert">
          {snapshot.fault}
        </p>
      )}
      <details open className="lab-panel telemetry">
        <summary>
          <Activity size={17} /> Telemetry and instruments
        </summary>
        <div className="lab-tabs" aria-label="Instrument displays">
          {(["signals", "events", "cycles", "throughput"] as const).map(
            (item) => (
              <button
                key={item}
                className="lab-button"
                aria-pressed={tab === item}
                onClick={() => setTab(item)}
              >
                {item === "signals"
                  ? "Signal timing"
                  : item === "events"
                    ? "Event log"
                    : item === "cycles"
                      ? "Cycle times"
                      : "Throughput"}
              </button>
            ),
          )}
        </div>
        {tab === "signals" && (
          <>
            <div className="lab-toolbar-group plot-controls">
              <span>
                {probe
                  ? "Probe: " + probe
                  : "Connect a digital output to scope.probe to observe signal timing."}
              </span>
              <label>
                Timebase{" "}
                <select
                  value={windowSec}
                  onChange={(e) => setWindowSec(Number(e.target.value))}
                >
                  <option value={2}>2 s</option>
                  <option value={5}>5 s</option>
                  <option value={10}>10 s</option>
                </select>
              </label>
              <label>
                Scale{" "}
                <select
                  value={signalScale}
                  onChange={(e) => setSignalScale(Number(e.target.value))}
                >
                  <option value={1}>1×</option>
                  <option value={2}>2×</option>
                </select>
              </label>
            </div>
            <svg
              className="scope-chart"
              viewBox="0 0 593 105"
              role="img"
              aria-label="Timing trace of the selected modeled binary signal"
            >
              <rect width="593" height="105" rx="7" fill="#0b1728" />
              <g stroke="#263952">
                {[16, 35, 56, 78].map((y) => (
                  <path key={y} d={`M48 ${y}H570`} />
                ))}
                {[48, 153, 258, 363, 468, 573].map((x) => (
                  <path key={x} d={`M${x} 13v70`} />
                ))}
              </g>
              <g fill="#a8c0d8" fontSize="10" fontFamily="monospace">
                <text x="17" y="33">
                  HIGH
                </text>
                <text x="22" y="82">
                  LOW
                </text>
                <text x="48" y="98">
                  −{windowSec} s
                </text>
                <text x="550" y="98">
                  now
                </text>
              </g>
              {trace && (
                <polyline
                  points={trace}
                  fill="none"
                  stroke="#6ee7bc"
                  strokeWidth="2"
                />
              )}
            </svg>
          </>
        )}
        {tab === "events" && (
          <ul className="event-list">
            {snapshot?.events.length ? (
              snapshot.events.map((e, i) => (
                <li key={e.t + "-" + i}>
                  <time>{e.t.toFixed(3)} s</time>
                  {e.message}
                </li>
              ))
            ) : (
              <li>No events yet. Run or step the cell.</li>
            )}
          </ul>
        )}
        {tab === "throughput" &&
          (snapshot?.placements?.length ? (
            <div className="cycle-chart">
              <ResponsiveContainer width="100%" height={170}>
                <BarChart
                  data={snapshot.placements.map((time, i) => ({
                    part: i + 1,
                    rate: Number((((i + 1) * 60) / time).toFixed(2)),
                  }))}
                >
                  <XAxis dataKey="part" tick={{ fill: "#b6c6db" }} />
                  <YAxis unit=" / min" tick={{ fill: "#b6c6db" }} />
                  <Tooltip
                    contentStyle={{ background: "#172a40", color: "#fff" }}
                  />
                  <Bar
                    dataKey="rate"
                    name="Parts/min at placement"
                    fill="#65cfb6"
                    isAnimationActive={false}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="lab-muted">
              Throughput appears after a correct placement.
            </p>
          ))}
        {tab === "cycles" &&
          (snapshot?.cycles.length ? (
            <div className="cycle-chart">
              <ResponsiveContainer width="100%" height={170}>
                <BarChart
                  data={snapshot.cycles.map((seconds, i) => ({
                    part: i + 1,
                    seconds: Number(seconds.toFixed(3)),
                  }))}
                >
                  <XAxis dataKey="part" tick={{ fill: "#b6c6db" }} />
                  <YAxis unit=" s" tick={{ fill: "#b6c6db" }} />
                  <Tooltip
                    contentStyle={{ background: "#172a40", color: "#fff" }}
                  />
                  <Bar
                    dataKey="seconds"
                    fill="#65cfb6"
                    isAnimationActive={false}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="lab-muted">
              Cycle times appear after a correct placement.
            </p>
          ))}
      </details>
      <section className="lab-panel submission">
        <h2>Evidence and submission</h2>
        <p className="lab-muted">
          Use the guided task or record a challenge. The server replays the
          scene, seed and simulated ticks. Your notes are attached to the
          attempt.
        </p>
        <details>
          <summary>Fault hints</summary>
          <ol>
            <li>
              Check that every required destination has the intended port
              connection.
            </li>
            <li>
              Compare configured payload against the gripper rating and inspect
              the joint limits.
            </li>
            <li>
              Trace the trigger and controller delay against the time for a part
              to pass the pick window.
            </li>
          </ol>
        </details>
        <form className="lab-fields" onSubmit={submit}>
          <div className="split">
            <label>
              Observations
              <textarea
                name="observations"
                maxLength={4000}
                placeholder="Detected parts, cycle timing, placement and faults"
                required
              />
            </label>
            <label>
              Reflection
              <textarea
                name="reflection"
                maxLength={4000}
                placeholder="What limited the run? Which settings changed the outcome?"
                required
              />
            </label>
          </div>
          <div className="lab-toolbar-group">
            <button
              className="lab-button run"
              disabled={
                submitting ||
                running ||
                !snapshot?.t ||
                snapshot.phase === "e-stop"
              }
            >
              {submitting ? "Replaying…" : "Submit and verify"}
            </button>
            <Link href="/submissions" className="lab-button">
              Attempt history
            </Link>
          </div>
        </form>
        {submitted && (
          <motion.p
            className="lab-success"
            role="status"
            initial={reduced ? false : { opacity: 0, y: 3 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.17 }}
          >
            Verified score {submitted.score}/100 · {submitted.results.correct}{" "}
            of {submitted.results.goal} sorted.{" "}
            <Link href={"/submissions?attempt=" + submitted.id}>
              View evidence
            </Link>
          </motion.p>
        )}
      </section>
      <p className="lab-footer">
        Teaching model for planar motion and binary signals. Virtual interlocks
        do not certify industrial safety.
      </p>
    </div>
  );
}
