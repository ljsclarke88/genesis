import { create } from 'zustand';

export interface Discovery {
  id: string;
  kind: 'peak' | 'lake' | 'forest' | 'river' | 'lineage' | 'burn';
  name: string;
  position: [number, number, number];
  bornAt: number;
  note?: string;
}

interface WorldState {
  seed: number;
  worldTime: number;
  timeOfDay: number;
  windStrength: number;
  discoveries: Discovery[];
  focused: Discovery | null;
  oracleText: string | null;
  oracleLoading: boolean;

  setSeed: (s: number) => void;
  tick: (dt: number) => void;
  setWind: (w: number) => void;
  addDiscovery: (d: Discovery) => void;
  setFocused: (d: Discovery | null) => void;
  setOracle: (text: string | null) => void;
  setOracleLoading: (b: boolean) => void;
}

export const useWorld = create<WorldState>((set) => ({
  seed: 1337,
  worldTime: 0,
  timeOfDay: 0,
  windStrength: 0.3,
  discoveries: [],
  focused: null,
  oracleText: null,
  oracleLoading: false,

  setSeed: (s) => set({ seed: s }),
  tick: (dt) =>
    set((st) => {
      const worldTime = st.worldTime + dt;
      const timeOfDay = (worldTime / 180) % 1;
      const wind = 0.3 + 0.25 * Math.sin(worldTime * 0.07) + 0.15 * Math.sin(worldTime * 0.31);
      return { worldTime, timeOfDay, windStrength: Math.min(1, Math.max(0, wind)) };
    }),
  setWind: (w) => set({ windStrength: w }),
  addDiscovery: (d) =>
    set((st) =>
      st.discoveries.some((x) => x.id === d.id)
        ? st
        : { discoveries: [d, ...st.discoveries].slice(0, 40) }
    ),
  setFocused: (d) => set({ focused: d }),
  setOracle: (text) => set({ oracleText: text }),
  setOracleLoading: (b) => set({ oracleLoading: b }),
}));
