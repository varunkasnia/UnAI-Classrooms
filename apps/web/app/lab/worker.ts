import { DT, Engine, type Scene } from "@practicx/simulation";

type Message =
  | { type: "load"; scene: Scene; seed: number; goal: number }
  | { type: "run"; speed: number }
  | { type: "pause" | "step" | "estop" };
const scope = self as unknown as {
  onmessage: ((event: MessageEvent<Message>) => void) | null;
  postMessage: (value: unknown) => void;
};
let engine: Engine | undefined;
let timer: ReturnType<typeof setInterval> | undefined;
let time = 0,
  accumulator = 0,
  speed = 1,
  lastPublish = 0;
function publish(running: boolean) {
  if (engine) scope.postMessage({ state: engine.state, running });
}
function stop() {
  if (timer) clearInterval(timer);
  timer = undefined;
  accumulator = 0;
}
function pump() {
  if (!engine) return;
  const now = performance.now();
  const elapsed = (now - time) / 1000;
  time = now;
  if (elapsed > 0.3) {
    stop();
    publish(false);
    return;
  }
  accumulator += elapsed * speed;
  let steps = 0;
  while (accumulator >= DT && steps < 80) {
    engine.tick();
    accumulator -= DT;
    steps++;
  }
  if (["complete", "fault", "e-stop"].includes(engine.state.phase)) {
    stop();
    publish(false);
  } else if (now - lastPublish >= 40) {
    lastPublish = now;
    publish(true);
  }
}
scope.onmessage = ({ data }) => {
  try {
    if (data.type === "load") {
      stop();
      engine = new Engine(data.scene, data.seed, data.goal);
      publish(false);
    }
    if (data.type === "pause") {
      stop();
      publish(false);
    }
    if (data.type === "step") {
      stop();
      engine?.tick();
      publish(false);
    }
    if (data.type === "estop") {
      stop();
      engine?.emergency();
      publish(false);
    }
    if (data.type === "run") {
      if (
        !engine ||
        ["complete", "fault", "e-stop"].includes(engine.state.phase)
      )
        return;
      speed = data.speed;
      if (!timer) {
        time = performance.now();
        timer = setInterval(pump, 12);
      }
      publish(true);
    }
  } catch (error) {
    stop();
    scope.postMessage({ error: (error as Error).message });
  }
};
