"use client";
import Konva from "konva";
import { useEffect, useRef, useState } from "react";
import {
  Stage,
  Layer,
  Rect,
  Group,
  Circle,
  Line,
  Text,
  Image as KImage,
} from "react-konva";
import {
  bins,
  components,
  fk,
  home,
  obstacle,
  pick,
  type Component,
  type Joint,
  type Point,
  type Scene,
  type Snapshot,
} from "@practicx/simulation";

const W = 720,
  H = 510,
  scale = 486,
  ox = 278,
  oy = 293;
const x = (value: number) => ox + value * scale;
const y = (value: number) => oy - value * scale;
const physical = new Set<Component>([
  "base",
  "servo",
  "encoder",
  "link1",
  "link2",
  "gripper",
  "conveyor",
  "sensor",
]);
const grid = Array.from({ length: 31 }, (_, i) => i * 24);
export function CellCanvas({
  scene,
  snapshot,
  selected,
  zoom,
  setSelected,
  move,
  place,
  gridOn,
  panning,
  reduced,
  activeOutput,
  connectPort,
}: {
  scene: Scene;
  snapshot: Snapshot | undefined;
  selected: Component | null;
  zoom: number;
  setSelected: (key: Component) => void;
  move: (key: Component, point: Point) => void;
  place: (key: Component, point: Point) => void;
  gridOn: boolean;
  panning: boolean;
  reduced: boolean;
  activeOutput: string;
  connectPort: (port: string, direction: "in" | "out") => void;
}) {
  const wrap = useRef<HTMLDivElement>(null),
    stage = useRef<Konva.Stage>(null),
    motion = useRef<Konva.Group>(null);
  const current = useRef<Joint>([...home]),
    target = useRef<Joint>([...home]);
  const [width, setWidth] = useState(W),
    [images, setImages] = useState<
      Partial<Record<Component, HTMLImageElement>>
    >({});
  useEffect(() => {
    Konva.pixelRatio = reduced ? 1 : Math.min(window.devicePixelRatio, 2);
  }, [reduced]);
  useEffect(() => {
    const element = wrap.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) =>
      setWidth(Math.max(260, entry.contentRect.width)),
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    let active = true;
    Promise.all(
      (Object.keys(components) as Component[]).map(
        (key) =>
          new Promise<[Component, HTMLImageElement]>((resolve, reject) => {
            const img = new window.Image();
            img.onload = () => resolve([key, img]);
            img.onerror = reject;
            img.src = "/art/" + key + ".svg";
          }),
      ),
    )
      .then((loaded) => {
        if (active) setImages(Object.fromEntries(loaded));
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);
  useEffect(() => {
    target.current = snapshot?.q || home;
  }, [snapshot]);
  useEffect(() => {
    let frame = 0,
      last = 0;
    function draw(now: number) {
      const q = current.current,
        dest = target.current;
      const alpha = reduced ? 1 : Math.min(1, (now - (last || now - 16)) / 33);
      last = now;
      const next: Joint = [
        q[0] + (dest[0] - q[0]) * alpha,
        q[1] + (dest[1] - q[1]) * alpha,
      ];
      if (Math.hypot(next[0] - q[0], next[1] - q[1]) > 0.00005) {
        current.current = next;
        const joint = motion.current;
        if (joint) {
          joint.rotation((-next[0] * 180) / Math.PI);
          const distal = joint.findOne("#joint-two");
          distal?.rotation((-next[1] * 180) / Math.PI);
          joint.getLayer()?.batchDraw();
        }
      }
      frame = requestAnimationFrame(draw);
    }
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [reduced]);
  const ratio = width / W;
  const cfg = scene.config;
  const fixture = {
    ...obstacle,
    x: scene.fixture?.[0] ?? obstacle.x,
    y: scene.fixture?.[1] ?? obstacle.y,
  };
  const pt = snapshot?.position || fk(home, cfg.l1, cfg.l2);
  const has = (key: Component) => !!scene.parts[key];
  const connected = (p: string) => scene.wires.some(([, to]) => to === p);
  const mounted = {
    base: true,
    servo: connected("servo.mount"),
    encoder: connected("encoder.shaft"),
    link1: connected("link1.pivot"),
    link2: connected("link2.pivot"),
    gripper: connected("gripper.mount"),
    conveyor: true,
    sensor: true,
  };
  function location(key: Component): Point {
    if (key === "sensor") return [pick[0] - 0.067, pick[1] + cfg.sensorOffset];
    if (key === "conveyor") return [pick[0], pick[1] + 0.155];
    if (key === "gripper" && mounted.gripper) return pt;
    if (key === "link1" && mounted.link1) return [0, 0];
    if (key === "link2" && mounted.link2)
      return [cfg.l1 * Math.cos(home[0]), cfg.l1 * Math.sin(home[0])];
    if (
      (key === "servo" && mounted.servo) ||
      (key === "encoder" && mounted.encoder) ||
      key === "base"
    )
      return [0, 0];
    return scene.parts[key] || [0, 0];
  }
  function local(clientX: number, clientY: number): Point {
    const s = stage.current;
    if (!s) return [0, 0];
    const rect = s.container().getBoundingClientRect();
    const p = s
      .getAbsoluteTransform()
      .copy()
      .invert()
      .point({ x: clientX - rect.left, y: clientY - rect.top });
    return [(p.x - ox) / scale, (oy - p.y) / scale];
  }
  return (
    <div
      className="canvas-wrap"
      ref={wrap}
      role="region"
      aria-label="Orthographic sorting cell. Use the parts drawer and property inspector for keyboard alternatives."
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        const id = e.dataTransfer.getData("text/plain");
        if (Object.hasOwn(components, id))
          place(id as Component, local(e.clientX, e.clientY));
      }}
    >
      <Stage
        ref={stage}
        width={width}
        height={Math.max(290, H * ratio)}
        scaleX={ratio * zoom}
        scaleY={ratio * zoom}
        draggable={panning}
      >
        <Layer listening={false}>
          <Rect width={W * 3} height={H * 3} x={-W} y={-H} fill="#101b2b" />
          {gridOn &&
            grid.map((g) => (
              <Group key={g}>
                <Line
                  points={[g, 0, g, H]}
                  stroke="#233348"
                  strokeWidth={0.65}
                />
                {g < H && (
                  <Line
                    points={[0, g, W, g]}
                    stroke="#233348"
                    strokeWidth={0.65}
                  />
                )}
              </Group>
            ))}
          <Circle
            x={ox}
            y={oy}
            radius={(cfg.l1 + cfg.l2) * scale}
            stroke="#4e7894"
            strokeWidth={1}
            dash={[6, 7]}
            opacity={0.58}
          />
          <Circle
            x={ox}
            y={oy}
            radius={Math.abs(cfg.l1 - cfg.l2) * scale}
            stroke="#4e7894"
            strokeWidth={1}
            dash={[5, 6]}
            opacity={0.5}
          />
          <Line
            points={[28, oy, 690, oy]}
            stroke="#45627c"
            strokeWidth={1}
            dash={[4, 6]}
          />
          <Line
            points={[ox, 18, ox, 484]}
            stroke="#45627c"
            strokeWidth={1}
            dash={[4, 6]}
          />
          <Text
            x={681}
            y={oy + 5}
            text="+X"
            fill="#a9bfd5"
            fontFamily="monospace"
            fontSize={11}
          />
          <Text
            x={ox + 6}
            y={19}
            text="+Y"
            fill="#a9bfd5"
            fontFamily="monospace"
            fontSize={11}
          />
          <Rect
            x={x(fixture.x)}
            y={y(fixture.y + fixture.h)}
            width={obstacle.w * scale}
            height={obstacle.h * scale}
            cornerRadius={4}
            fill="#633e36"
            stroke="#c87b5f"
            strokeWidth={2}
          />
          {[0, 1, 2, 3].map((i) => (
            <Line
              key={i}
              points={[
                x(fixture.x) + 6,
                y(fixture.y + fixture.h) + 11 + i * 8,
                x(fixture.x) + obstacle.w * scale - 6,
                y(fixture.y + fixture.h) + 11 + i * 8,
              ]}
              stroke="#986552"
            />
          ))}
          <Text
            x={x(fixture.x) - 5}
            y={y(fixture.y) + 7}
            text="FIXTURE"
            fill="#d99e82"
            fontFamily="monospace"
            fontSize={10}
          />
          {bins.map(([bx, by], i) => (
            <Group key={bx} x={x(bx)} y={y(by)}>
              <Rect
                x={-31}
                y={-28}
                width={62}
                height={56}
                fill={i ? "#58482d" : "#244f53"}
                stroke={i ? "#d2a868" : "#6cbfb3"}
                strokeWidth={2}
                cornerRadius={5}
                shadowColor="#000"
                shadowBlur={5}
                shadowOpacity={0.45}
              />
              <Rect
                x={-25}
                y={-22}
                width={50}
                height={44}
                fill={i ? "#322d29" : "#183439"}
                stroke={i ? "#927349" : "#427974"}
                cornerRadius={4}
              />
              {Array.from({ length: snapshot?.counts[i] || 0 }, (_, n) => (
                <Rect
                  key={n}
                  x={-20 + (n % 3) * 13}
                  y={-15 + Math.floor(n / 3) * 13}
                  width={10}
                  height={10}
                  cornerRadius={2}
                  fill={i ? "#e8ac55" : "#61bfb2"}
                />
              ))}
              <Text
                x={-28}
                y={33}
                text={i ? "BIN B" : "BIN A"}
                fill="#bccbda"
                fontFamily="monospace"
                fontSize={10}
              />
            </Group>
          ))}
          <Line
            points={[617, 479, 617 + 0.1 * scale, 479]}
            stroke="#a9bfd5"
            strokeWidth={2}
          />
          <Text
            x={617}
            y={487}
            text="100 mm"
            fill="#a9bfd5"
            fontFamily="monospace"
            fontSize={10}
          />
        </Layer>
        <Layer>
          {scene.wires
            .filter(
              ([a, b]) =>
                !["mount", "shaft"].includes(
                  components[a.split(".")[0] as Component].ports.find(
                    (p) => p[0] === a.split(".")[1],
                  )?.[2] || "",
                ),
            )
            .map(([a, b], i) => {
              const A = location(a.split(".")[0] as Component),
                B = location(b.split(".")[0] as Component);
              return (
                <Line
                  key={a + b}
                  points={[
                    x(A[0]),
                    y(A[1]),
                    (x(A[0]) + x(B[0])) / 2,
                    y(A[1]) + (i % 4) * 5,
                    x(B[0]),
                    y(B[1]),
                  ]}
                  stroke={a.startsWith("supply") ? "#d19654" : "#58c9b5"}
                  strokeWidth={1.3}
                  opacity={0.42}
                  dash={[4, 3]}
                  listening={false}
                />
              );
            })}
          {has("conveyor") && (
            <Group
              x={x(pick[0])}
              y={y(pick[1])}
              onClick={() => setSelected("conveyor")}
              onTap={() => setSelected("conveyor")}
            >
              <Rect
                x={-22}
                y={-194}
                width={44}
                height={216}
                cornerRadius={7}
                stroke={selected === "conveyor" ? "#93e1d3" : "#a0b4c8"}
                fill="#586d83"
                strokeWidth={2}
              />
              <Rect
                x={-16}
                y={-188}
                width={32}
                height={204}
                fill="#1c2b3c"
                cornerRadius={4}
                stroke="#23384e"
              />
              {Array.from({ length: 16 }, (_, i) => (
                <Line
                  key={i}
                  points={[-15, -182 + i * 12, 15, -182 + i * 12]}
                  stroke="#3c5268"
                  strokeWidth={1}
                />
              ))}
              <Line points={[-19, -186, -19, 15]} stroke="#b7c7d4" />
              <Line points={[19, -186, 19, 15]} stroke="#b7c7d4" />
              <Text
                x={28}
                y={-172}
                text="CV-01 / FEED"
                fill="#a5bad0"
                fontSize={11}
                fontFamily="monospace"
                rotation={90}
              />
            </Group>
          )}
          {has("sensor") && (
            <Group
              x={x(pick[0] - 0.067)}
              y={y(pick[1] + cfg.sensorOffset)}
              onClick={() => setSelected("sensor")}
              onTap={() => setSelected("sensor")}
            >
              <KImage
                image={images.sensor}
                x={-21}
                y={-21}
                width={42}
                height={42}
              />
              <Line
                points={[19, 0, 70, 0]}
                stroke={snapshot?.detected ? "#ecca65" : "#6be1bd"}
                strokeWidth={1.5}
                dash={[4, 3]}
              />
            </Group>
          )}
          {has("conveyor") &&
            !snapshot?.attached &&
            snapshot?.phase !== "return" &&
            snapshot?.phase !== "complete" && (
              <Rect
                x={x(pick[0]) - 9}
                y={
                  y(
                    snapshot?.itemY ?? pick[1] + cfg.sensorOffset + cfg.spacing,
                  ) - 8
                }
                width={18}
                height={16}
                fill={
                  snapshot?.item && snapshot.item % 2 ? "#d99541" : "#53a89e"
                }
                stroke="#d1e7e4"
                cornerRadius={3}
              />
            )}
          <Circle
            x={x(pick[0])}
            y={y(pick[1])}
            radius={15}
            stroke="#f1c36e"
            strokeWidth={1.4}
            dash={[3, 3]}
            listening={false}
          />
          {has("base") && (
            <Group
              x={ox}
              y={oy}
              onClick={() => setSelected("base")}
              onTap={() => setSelected("base")}
            >
              <KImage
                image={images.base}
                x={-39}
                y={-39}
                width={78}
                height={78}
              />
            </Group>
          )}
          {has("servo") && mounted.servo && (
            <Circle
              x={ox}
              y={oy}
              radius={17}
              fill="#63798e"
              stroke="#a8c6d9"
              strokeWidth={2}
              onClick={() => setSelected("servo")}
              onTap={() => setSelected("servo")}
            />
          )}
          <Group
            ref={motion}
            x={ox}
            y={oy}
            rotation={(-home[0] * 180) / Math.PI}
          >
            {has("link1") && mounted.link1 && (
              <ArmLink
                length={cfg.l1 * scale}
                primary
                selected={selected === "link1"}
                onSelect={() => setSelected("link1")}
              />
            )}
            <Group
              id="joint-two"
              x={cfg.l1 * scale}
              rotation={(-home[1] * 180) / Math.PI}
            >
              {has("link2") && mounted.link2 && (
                <ArmLink
                  length={cfg.l2 * scale}
                  selected={selected === "link2"}
                  onSelect={() => setSelected("link2")}
                />
              )}
              {has("gripper") && mounted.gripper && (
                <Group
                  x={cfg.l2 * scale}
                  onClick={() => setSelected("gripper")}
                  onTap={() => setSelected("gripper")}
                >
                  <Rect
                    x={-13}
                    y={-12}
                    width={29}
                    height={24}
                    cornerRadius={5}
                    fill="#475e75"
                    stroke="#aebfd2"
                    strokeWidth={1.5}
                  />
                  {[-1, 1].map((s) => (
                    <Line
                      key={s}
                      points={[
                        12,
                        s * 7,
                        21,
                        s * (snapshot?.attached ? 7 : 13),
                        27,
                        s * (snapshot?.attached ? 7 : 13),
                      ]}
                      stroke="#c0cfdd"
                      strokeWidth={4}
                      lineCap="round"
                    />
                  ))}
                  {snapshot?.attached && (
                    <Rect
                      x={18}
                      y={-6}
                      width={13}
                      height={12}
                      fill={snapshot.item % 2 ? "#d99541" : "#53a89e"}
                      stroke="#d1e7e4"
                      cornerRadius={2}
                    />
                  )}
                </Group>
              )}
            </Group>
          </Group>
          {has("encoder") && mounted.encoder && (
            <Circle
              x={ox}
              y={oy}
              radius={10}
              fill="#294159"
              stroke="#9cb7c9"
              strokeWidth={2}
              dash={[3, 2]}
              onClick={() => setSelected("encoder")}
              onTap={() => setSelected("encoder")}
            />
          )}
          {(Object.keys(scene.parts) as Component[])
            .filter(
              (key) =>
                !physical.has(key) || !mounted[key as keyof typeof mounted],
            )
            .map((key) => {
              const at = location(key),
                name = components[key].name;
              return (
                <Group
                  key={key}
                  x={x(at[0])}
                  y={y(at[1])}
                  draggable={!panning}
                  onClick={() => setSelected(key)}
                  onTap={() => setSelected(key)}
                  onDragEnd={(e) =>
                    move(key, [
                      (e.target.x() - ox) / scale,
                      (oy - e.target.y()) / scale,
                    ])
                  }
                >
                  <Rect
                    x={-27}
                    y={-28}
                    width={54}
                    height={53}
                    cornerRadius={6}
                    fill="#1b2b41"
                    stroke={selected === key ? "#82e7d1" : "#3b566e"}
                  />
                  <KImage
                    image={images[key]}
                    x={-26}
                    y={-27}
                    width={52}
                    height={52}
                  />
                  {components[key].ports.map(
                    ([port, direction, kind], index) => {
                      const compatible =
                        direction === "in" &&
                        activeOutput &&
                        components[
                          activeOutput.split(".")[0] as Component
                        ]?.ports.find(
                          (p) => p[0] === activeOutput.split(".")[1],
                        )?.[2] === kind;
                      const socket = key + "." + port;
                      const chosen = socket === activeOutput;
                      return (
                        <Circle
                          key={port}
                          x={direction === "in" ? -27 : 27}
                          y={-19 + index * 6}
                          radius={chosen || compatible ? 3.8 : 2.5}
                          fill={
                            chosen
                              ? "#ffcf73"
                              : compatible
                                ? "#9ef9dd"
                                : kind === "power"
                                  ? "#d89a5f"
                                  : "#71b9b1"
                          }
                          stroke="#182736"
                          hitStrokeWidth={8}
                          onClick={(e) => {
                            e.cancelBubble = true;
                            connectPort(socket, direction);
                          }}
                          onTap={(e) => {
                            e.cancelBubble = true;
                            connectPort(socket, direction);
                          }}
                        />
                      );
                    },
                  )}
                  <Text
                    x={-53}
                    y={30}
                    width={106}
                    align="center"
                    text={name}
                    fill="#b5c9dd"
                    fontSize={10}
                    fontFamily="monospace"
                  />
                </Group>
              );
            })}
          {snapshot?.fault && (
            <Text
              x={22}
              y={23}
              width={W - 44}
              text={snapshot.fault}
              fill="#ffbaaa"
              fontSize={13}
              fontFamily="monospace"
            />
          )}
        </Layer>
      </Stage>
    </div>
  );
}
function ArmLink({
  length,
  primary = false,
  selected,
  onSelect,
}: {
  length: number;
  primary?: boolean;
  selected: boolean;
  onSelect: () => void;
}) {
  const h = primary ? 24 : 20;
  return (
    <Group onClick={onSelect} onTap={onSelect}>
      <Rect
        x={-h / 2}
        y={-h / 2}
        width={length + h}
        height={h}
        cornerRadius={h / 2}
        fillLinearGradientStartPoint={{ x: 0, y: -h / 2 }}
        fillLinearGradientEndPoint={{ x: 0, y: h / 2 }}
        fillLinearGradientColorStops={
          primary
            ? [0, "#ffe08b", 0.36, "#edae3f", 1, "#965823"]
            : [0, "#dce5ef", 0.4, "#91abc0", 1, "#415870"]
        }
        stroke={selected ? "#83edd6" : primary ? "#fdd584" : "#a7bfce"}
        strokeWidth={1.6}
        shadowColor="#080d17"
        shadowBlur={5}
        shadowOpacity={0.65}
      />
      <Line
        points={[15, -h * 0.24, length - 15, -h * 0.24]}
        stroke={primary ? "#ffe4a6" : "#cfdae6"}
        strokeWidth={1}
      />
      {[0, length].map((p) => (
        <Group key={p} x={p}>
          <Circle
            radius={h * 0.36}
            fill="#283e55"
            stroke="#a9c0d1"
            strokeWidth={1.3}
          />
          <Circle radius={h * 0.17} fill="#8097a9" />
          <Line points={[-3, 0, 3, 0]} stroke="#2b3b4d" strokeWidth={1.3} />
        </Group>
      ))}
    </Group>
  );
}
