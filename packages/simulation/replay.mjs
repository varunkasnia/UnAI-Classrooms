import { readFileSync } from "node:fs";
import { replay } from "./src/index.ts";

try {
  const input = JSON.parse(readFileSync(0, "utf8"));
  process.stdout.write(
    JSON.stringify(replay(input.scene, input.seed, input.goal, input.ticks)),
  );
} catch (error) {
  process.stdout.write(
    JSON.stringify({
      error: error instanceof Error ? error.message : "Invalid replay input.",
    }),
  );
  process.exitCode = 1;
}
