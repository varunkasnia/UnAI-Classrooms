import { create } from "zustand";
import { guided, type Scene } from "@practicx/simulation";

type Store = {
  scene: Scene;
  past: Scene[];
  future: Scene[];
  changed: boolean;
  load: (scene: Scene, changed?: boolean) => void;
  edit: (scene: Scene) => void;
  undo: () => void;
  redo: () => void;
  clean: () => void;
};
export const useAssembly = create<Store>((set) => ({
  scene: guided(),
  past: [],
  future: [],
  changed: false,
  load: (scene, changed = false) =>
    set({ scene, changed, past: [], future: [] }),
  edit: (scene) =>
    set((s) => ({
      scene,
      past: [...s.past.slice(-32), s.scene],
      future: [],
      changed: true,
    })),
  undo: () =>
    set((s) =>
      s.past.length
        ? {
            scene: s.past.at(-1)!,
            past: s.past.slice(0, -1),
            future: [s.scene, ...s.future],
            changed: true,
          }
        : s,
    ),
  redo: () =>
    set((s) =>
      s.future.length
        ? {
            scene: s.future[0],
            past: [...s.past, s.scene],
            future: s.future.slice(1),
            changed: true,
          }
        : s,
    ),
  clean: () => set({ changed: false }),
}));
