import { useCallback, useEffect, useState } from 'react';
import type { ChipKind, CircuitState, CustomBlueprintMap } from '../../core/gates/engine';

const SAVE_KEY = 'turing-co-schematic.v2';

export interface GameSave {
  stars: Record<string, 1 | 2 | 3>;
  customBlueprints: CustomBlueprintMap;
  savedCircuits: Record<string, CircuitState>;
  savedCode: Record<string, string>;
}

const EMPTY_SAVE: GameSave = {
  stars: {},
  customBlueprints: {},
  savedCircuits: {},
  savedCode: {},
};

function loadSave(): GameSave {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return EMPTY_SAVE;
    return { ...EMPTY_SAVE, ...(JSON.parse(raw) as Partial<GameSave>) };
  } catch {
    return EMPTY_SAVE;
  }
}

export function useGameSave() {
  const [save, setSave] = useState<GameSave>(loadSave);

  useEffect(() => {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(save));
    } catch {
      // ignore quota
    }
  }, [save]);

  const recordWin = useCallback(
    (levelId: string, starCount: 1 | 2 | 3, unlockChip?: ChipKind, circuit?: CircuitState) => {
      setSave((s) => ({
        ...s,
        stars: {
          ...s.stars,
          [levelId]: Math.max(s.stars[levelId] ?? 0, starCount) as 1 | 2 | 3,
        },
        customBlueprints:
          unlockChip && circuit
            ? { ...s.customBlueprints, [unlockChip]: structuredClone(circuit) }
            : s.customBlueprints,
        savedCircuits: circuit
          ? { ...s.savedCircuits, [levelId]: structuredClone(circuit) }
          : s.savedCircuits,
      }));
    },
    []
  );

  const saveDraftCircuit = useCallback((levelId: string, circuit: CircuitState) => {
    setSave((s) => ({
      ...s,
      savedCircuits: { ...s.savedCircuits, [levelId]: structuredClone(circuit) },
    }));
  }, []);

  const saveCode = useCallback((levelId: string, code: string) => {
    setSave((s) => ({ ...s, savedCode: { ...s.savedCode, [levelId]: code } }));
  }, []);

  const resetAll = useCallback(() => {
    setSave(EMPTY_SAVE);
  }, []);

  return { save, recordWin, saveDraftCircuit, saveCode, resetAll };
}
