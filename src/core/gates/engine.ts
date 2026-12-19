export type Bit = 0 | 1;

export type ChipKind =
  | 'INPUT'
  | 'OUTPUT'
  | 'NAND'
  | 'NOT'
  | 'AND'
  | 'OR'
  | 'NOR'
  | 'XOR'
  | 'XNOR'
  | 'MUX'
  | 'DMUX'
  | 'DEC2'
  | 'HALF_ADDER'
  | 'FULL_ADDER'
  | 'ADD2'
  | 'ALU4'
  | 'DFF'
  | 'BIT_CELL'
  | 'REG2'
  | 'INC2'
  | 'PC2'
  | 'ROM4';

export interface ChipSpec {
  kind: ChipKind;
  label: string;
  inputs: string[];
  outputs: string[];
  defaultNandCost: number;
  width: number;
  height: number;
  color: string;
  sequential?: boolean;
  isGateSymbol?: boolean;
  fallbackEval: (inputs: Bit[]) => Bit[];
}

// Heights & widths aligned cleanly to 20px major / 10px minor schematic grid!
export const CHIP_SPECS: Record<ChipKind, ChipSpec> = {
  INPUT: { kind: 'INPUT', label: 'IN', inputs: [], outputs: ['out'], defaultNandCost: 0, width: 80, height: 40, color: '#38bdf8', fallbackEval: () => [0] },
  OUTPUT: { kind: 'OUTPUT', label: 'OUT', inputs: ['in'], outputs: [], defaultNandCost: 0, width: 80, height: 40, color: '#34d399', fallbackEval: (i) => i },

  // IEEE/ANSI Logic Gates (authentic schematic shapes)
  NAND: { kind: 'NAND', label: 'NAND', inputs: ['a', 'b'], outputs: ['y'], defaultNandCost: 1, width: 80, height: 60, color: '#f59e0b', isGateSymbol: true, fallbackEval: ([a, b]) => [a === 1 && b === 1 ? 0 : 1] },
  NOT: { kind: 'NOT', label: 'NOT', inputs: ['A'], outputs: ['Y'], defaultNandCost: 1, width: 80, height: 40, color: '#38bdf8', isGateSymbol: true, fallbackEval: ([a]) => [a === 1 ? 0 : 1] },
  AND: { kind: 'AND', label: 'AND', inputs: ['A', 'B'], outputs: ['Y'], defaultNandCost: 2, width: 80, height: 60, color: '#22d3ee', isGateSymbol: true, fallbackEval: ([a, b]) => [a === 1 && b === 1 ? 1 : 0] },
  OR: { kind: 'OR', label: 'OR', inputs: ['A', 'B'], outputs: ['Y'], defaultNandCost: 3, width: 80, height: 60, color: '#34d399', isGateSymbol: true, fallbackEval: ([a, b]) => [a === 1 || b === 1 ? 1 : 0] },
  NOR: { kind: 'NOR', label: 'NOR', inputs: ['A', 'B'], outputs: ['Y'], defaultNandCost: 4, width: 80, height: 60, color: '#10b981', isGateSymbol: true, fallbackEval: ([a, b]) => [a === 0 && b === 0 ? 1 : 0] },
  XOR: { kind: 'XOR', label: 'XOR', inputs: ['A', 'B'], outputs: ['Y'], defaultNandCost: 4, width: 80, height: 60, color: '#a78bfa', isGateSymbol: true, fallbackEval: ([a, b]) => [a !== b ? 1 : 0] },
  XNOR: { kind: 'XNOR', label: 'XNOR', inputs: ['A', 'B'], outputs: ['Y'], defaultNandCost: 5, width: 80, height: 60, color: '#c084fc', isGateSymbol: true, fallbackEval: ([a, b]) => [a === b ? 1 : 0] },

  // Routing & Decoder
  MUX: { kind: 'MUX', label: 'MUX', inputs: ['A', 'B', 'S'], outputs: ['Y'], defaultNandCost: 8, width: 80, height: 80, color: '#f472b6', isGateSymbol: true, fallbackEval: ([a, b, s]) => [s === 0 ? a : b] },
  DMUX: { kind: 'DMUX', label: 'DMUX', inputs: ['In', 'S'], outputs: ['A', 'B'], defaultNandCost: 5, width: 80, height: 60, color: '#fb7185', isGateSymbol: true, fallbackEval: ([d, s]) => (s === 0 ? [d, 0] : [0, d]) },
  DEC2: { kind: 'DEC2', label: 'DEC2', inputs: ['I0', 'I1'], outputs: ['O0', 'O1', 'O2', 'O3'], defaultNandCost: 10, width: 100, height: 100, color: '#e879f9', fallbackEval: ([i0, i1]) => { const idx = i1 * 2 + i0; return [0, 1, 2, 3].map((k) => (k === idx ? 1 : 0) as Bit); } },

  // Arithmetic & ALU IC Packages
  HALF_ADDER: { kind: 'HALF_ADDER', label: 'HA', inputs: ['A', 'B'], outputs: ['Sum', 'Carry'], defaultNandCost: 6, width: 100, height: 60, color: '#fb923c', fallbackEval: ([a, b]) => [a !== b ? 1 : 0, a === 1 && b === 1 ? 1 : 0] },
  FULL_ADDER: { kind: 'FULL_ADDER', label: 'FA', inputs: ['A', 'B', 'Cin'], outputs: ['Sum', 'Cout'], defaultNandCost: 15, width: 100, height: 80, color: '#facc15', fallbackEval: ([a, b, ci]) => { const t = a + b + ci; return [(t & 1) as Bit, (t >> 1) as Bit]; } },
  ADD2: { kind: 'ADD2', label: 'RCA2', inputs: ['A0', 'B0', 'A1', 'B1', 'Cin'], outputs: ['S0', 'S1', 'Cout'], defaultNandCost: 30, width: 100, height: 120, color: '#eab308', fallbackEval: ([a0, b0, a1, b1, ci]) => { const t = a0 + a1 * 2 + b0 + b1 * 2 + ci; return [(t & 1) as Bit, ((t >> 1) & 1) as Bit, ((t >> 2) & 1) as Bit]; } },
  ALU4: { kind: 'ALU4', label: 'ALU4', inputs: ['A', 'B', 'Op0', 'Op1'], outputs: ['Y'], defaultNandCost: 34, width: 100, height: 100, color: '#f43f5e', fallbackEval: ([a, b, op0, op1]) => { const op = op1 * 2 + op0; return [(op === 0 ? a & b : op === 1 ? a | b : op === 2 ? a ^ b : a === 1 ? 0 : 1) as Bit]; } },

  // Sequential Memory & CPU Control IC Packages
  DFF: { kind: 'DFF', label: 'DFF', inputs: ['D'], outputs: ['Q'], defaultNandCost: 4, width: 80, height: 60, color: '#34d399', sequential: true, fallbackEval: ([d]) => [d] },
  BIT_CELL: { kind: 'BIT_CELL', label: 'BIT', inputs: ['In', 'Load'], outputs: ['Q'], defaultNandCost: 12, width: 100, height: 60, color: '#2dd4bf', sequential: true, fallbackEval: ([i]) => [i] },
  REG2: { kind: 'REG2', label: 'REG2', inputs: ['D0', 'D1', 'Load'], outputs: ['Q0', 'Q1'], defaultNandCost: 24, width: 100, height: 80, color: '#38bdf8', sequential: true, fallbackEval: ([d0, d1]) => [d0, d1] },
  INC2: { kind: 'INC2', label: 'INC2', inputs: ['A0', 'A1'], outputs: ['Y0', 'Y1'], defaultNandCost: 5, width: 100, height: 60, color: '#fb923c', fallbackEval: ([a0, a1]) => { const n = (a0 + a1 * 2 + 1) & 3; return [(n & 1) as Bit, ((n >> 1) & 1) as Bit]; } },
  PC2: { kind: 'PC2', label: 'PC2', inputs: ['Run'], outputs: ['Q0', 'Q1'], defaultNandCost: 29, width: 100, height: 60, color: '#06b6d4', sequential: true, fallbackEval: ([r]) => [r, 0] },
  ROM4: {
    kind: 'ROM4', label: 'ROM4', inputs: ['A0', 'A1'], outputs: ['Op0', 'Op1', 'D'],
    defaultNandCost: 0, width: 100, height: 80, color: '#fbbf24',
    fallbackEval: ([a0, a1]) => {
      const prog: [Bit, Bit, Bit][] = [
        [0, 0, 1], // 00: AND, D=1
        [1, 0, 1], // 01: OR,  D=1
        [0, 1, 1], // 10: XOR, D=1
        [1, 1, 0], // 11: NOT, D=0
      ];
      return prog[a1 * 2 + a0];
    },
  },
};

export interface WirePoint {
  x: number;
  y: number;
}

export interface CircuitNode {
  id: string;
  kind: ChipKind;
  name?: string;
  x: number;
  y: number;
  fixed?: boolean;
}

export interface CircuitWire {
  id: string;
  fromNodeId: string;
  fromPinIndex: number;
  toNodeId: string;
  toPinIndex: number;
  /** Optional manual schematic bend waypoints (routed orthogonally!) */
  waypoints?: WirePoint[];
}

export interface CircuitState {
  nodes: CircuitNode[];
  wires: CircuitWire[];
}

export type CustomBlueprintMap = Partial<Record<ChipKind, CircuitState>>;

export interface CircuitMemory {
  bits: Record<string, Bit[]>;
  sub: Record<string, CircuitMemory>;
}

export const emptyMemory = (): CircuitMemory => ({ bits: {}, sub: {} });

export interface EvalResult {
  hasCycle: boolean;
  cycleNodeIds: string[];
  nodeOutputs: Record<string, Bit[]>;
  nodeInputs: Record<string, (Bit | null)[]>;
  wireValues: Record<string, Bit | null>;
  outputValues: Record<string, Bit | null>;
  floatingInputCount: number;
  nandCount: number;
  nextMemory: CircuitMemory;
}

export function countNandCost(
  circuit: CircuitState,
  customBlueprints: CustomBlueprintMap = {},
  depth = 0
): number {
  if (depth > 10) return 0;
  let total = 0;
  for (const n of circuit.nodes) {
    if (n.kind === 'INPUT' || n.kind === 'OUTPUT') continue;
    if (n.kind === 'NAND' || n.kind === 'DFF') {
      total += CHIP_SPECS[n.kind].defaultNandCost;
      continue;
    }
    const bp = customBlueprints[n.kind];
    total += bp ? countNandCost(bp, customBlueprints, depth + 1) : CHIP_SPECS[n.kind].defaultNandCost;
  }
  return total;
}

const isSequentialKind = (kind: ChipKind, customBlueprints: CustomBlueprintMap): boolean => {
  if (kind === 'DFF') return true;
  if (CHIP_SPECS[kind].sequential) return true;
  const bp = customBlueprints[kind];
  if (!bp) return false;
  return bp.nodes.some((n) => n.kind === 'DFF' || !!CHIP_SPECS[n.kind].sequential);
};

export function evaluateCircuit(
  circuit: CircuitState,
  inputAssignments: Record<string, Bit>,
  customBlueprints: CustomBlueprintMap = {},
  memory: CircuitMemory = emptyMemory(),
  depth = 0
): EvalResult {
  const nodeMap = new Map(circuit.nodes.map((n) => [n.id, n]));
  const incomingByTarget = new Map<string, CircuitWire>();
  for (const w of circuit.wires) {
    incomingByTarget.set(`${w.toNodeId}:${w.toPinIndex}`, w);
  }

  const seqNodeSet = new Set(
    circuit.nodes.filter((n) => isSequentialKind(n.kind, customBlueprints)).map((n) => n.id)
  );

  const adj = new Map<string, string[]>();
  const indeg = new Map<string, number>();
  for (const n of circuit.nodes) {
    if (seqNodeSet.has(n.id)) continue;
    adj.set(n.id, []);
    indeg.set(n.id, 0);
  }
  for (const w of circuit.wires) {
    if (!nodeMap.has(w.fromNodeId) || !nodeMap.has(w.toNodeId)) continue;
    if (seqNodeSet.has(w.toNodeId) || seqNodeSet.has(w.fromNodeId)) continue;
    adj.get(w.fromNodeId)!.push(w.toNodeId);
    indeg.set(w.toNodeId, (indeg.get(w.toNodeId) ?? 0) + 1);
  }

  const queue: string[] = [];
  for (const [id, d] of indeg.entries()) {
    if (d === 0) queue.push(id);
  }
  const order: string[] = [];
  while (queue.length > 0) {
    const cur = queue.shift()!;
    order.push(cur);
    for (const nxt of adj.get(cur) ?? []) {
      const nd = (indeg.get(nxt) ?? 0) - 1;
      indeg.set(nxt, nd);
      if (nd === 0) queue.push(nxt);
    }
  }

  const totalComb = circuit.nodes.length - seqNodeSet.size;
  const hasCycle = order.length < totalComb;
  const orderSet = new Set(order);
  const cycleNodeIds = hasCycle
    ? circuit.nodes.filter((n) => !seqNodeSet.has(n.id) && !orderSet.has(n.id)).map((n) => n.id)
    : [];

  const nodeOutputs: Record<string, Bit[]> = {};
  const nodeInputs: Record<string, (Bit | null)[]> = {};
  const wireValues: Record<string, Bit | null> = {};
  const outputValues: Record<string, Bit | null> = {};
  const nextMemory: CircuitMemory = { bits: { ...memory.bits }, sub: { ...memory.sub } };
  let floatingInputCount = 0;

  for (const id of seqNodeSet) {
    const node = nodeMap.get(id)!;
    const spec = CHIP_SPECS[node.kind];
    if (node.kind === 'DFF') {
      nodeOutputs[id] = [...(memory.bits[id] ?? [0 as Bit])];
    } else if (customBlueprints[node.kind] && depth < 10) {
      const subMem = memory.sub[id] ?? emptyMemory();
      const dummyIns: Record<string, Bit> = {};
      spec.inputs.forEach((p) => { dummyIns[p] = 0; });
      const subEv = evaluateCircuit(customBlueprints[node.kind]!, dummyIns, customBlueprints, subMem, depth + 1);
      nodeOutputs[id] = spec.outputs.map((oname) => (subEv.outputValues[oname] ?? 0) as Bit);
    } else {
      nodeOutputs[id] = [...(memory.bits[id] ?? spec.outputs.map(() => 0 as Bit))];
    }
  }

  for (const id of order) {
    const node = nodeMap.get(id)!;
    const spec = CHIP_SPECS[node.kind];
    if (node.kind === 'INPUT') {
      nodeOutputs[id] = [inputAssignments[node.name ?? node.id] ?? 0];
      nodeInputs[id] = [];
      continue;
    }

    const ins: (Bit | null)[] = spec.inputs.map((_, pinIdx) => {
      const wire = incomingByTarget.get(`${id}:${pinIdx}`);
      if (!wire) {
        floatingInputCount++;
        return null;
      }
      const srcOuts = nodeOutputs[wire.fromNodeId];
      const val = srcOuts ? (srcOuts[wire.fromPinIndex] ?? null) : null;
      wireValues[wire.id] = val;
      return val;
    });
    nodeInputs[id] = ins;

    if (node.kind === 'OUTPUT') {
      const val = ins[0] ?? null;
      nodeOutputs[id] = val === null ? [] : [val];
      outputValues[node.name ?? node.id] = val;
      continue;
    }

    if (ins.some((v) => v === null)) {
      nodeOutputs[id] = [];
      continue;
    }

    const subBp = node.kind !== 'NAND' && depth < 10 ? customBlueprints[node.kind] : undefined;
    if (subBp) {
      const subIns: Record<string, Bit> = {};
      spec.inputs.forEach((pinName, idx) => { subIns[pinName] = ins[idx] as Bit; });
      const subEv = evaluateCircuit(subBp, subIns, customBlueprints, emptyMemory(), depth + 1);
      nodeOutputs[id] = subEv.hasCycle ? [] : spec.outputs.map((oname) => (subEv.outputValues[oname] ?? 0) as Bit);
    } else {
      nodeOutputs[id] = spec.fallbackEval(ins as Bit[]);
    }
  }

  for (const id of seqNodeSet) {
    const node = nodeMap.get(id)!;
    const spec = CHIP_SPECS[node.kind];
    const ins: (Bit | null)[] = spec.inputs.map((_, pinIdx) => {
      const wire = incomingByTarget.get(`${id}:${pinIdx}`);
      if (!wire) {
        floatingInputCount++;
        return null;
      }
      const srcOuts = nodeOutputs[wire.fromNodeId];
      const val = srcOuts ? (srcOuts[wire.fromPinIndex] ?? null) : null;
      wireValues[wire.id] = val;
      return val;
    });
    nodeInputs[id] = ins;

    if (ins.some((v) => v === null)) continue;

    if (node.kind === 'DFF') {
      nextMemory.bits[id] = [ins[0] as Bit];
    } else if (customBlueprints[node.kind] && depth < 10) {
      const subIns: Record<string, Bit> = {};
      spec.inputs.forEach((pinName, idx) => { subIns[pinName] = ins[idx] as Bit; });
      const subEv = evaluateCircuit(customBlueprints[node.kind]!, subIns, customBlueprints, memory.sub[id] ?? emptyMemory(), depth + 1);
      nextMemory.sub[id] = subEv.nextMemory;
    } else if (node.kind === 'BIT_CELL') {
      const prevQ = (memory.bits[id] ?? [0 as Bit])[0];
      const [inVal, load] = ins as Bit[];
      nextMemory.bits[id] = [load === 1 ? inVal : prevQ];
    } else if (node.kind === 'REG2') {
      const prev = memory.bits[id] ?? [0 as Bit, 0 as Bit];
      const [d0, d1, load] = ins as Bit[];
      nextMemory.bits[id] = load === 1 ? [d0, d1] : [...prev];
    } else if (node.kind === 'PC2') {
      const prev = memory.bits[id] ?? [0 as Bit, 0 as Bit];
      const [run] = ins as Bit[];
      if (run === 1) {
        const nxt = ((prev[0] + prev[1] * 2) + 1) & 3;
        nextMemory.bits[id] = [(nxt & 1) as Bit, ((nxt >> 1) & 1) as Bit];
      } else {
        nextMemory.bits[id] = [...prev];
      }
    }
  }

  for (const n of circuit.nodes) {
    if (n.kind === 'OUTPUT') {
      const key = n.name ?? n.id;
      if (!(key in outputValues)) outputValues[key] = null;
    }
  }

  return {
    hasCycle,
    cycleNodeIds,
    nodeOutputs,
    nodeInputs,
    wireValues,
    outputValues,
    floatingInputCount,
    nandCount: countNandCost(circuit, customBlueprints),
    nextMemory,
  };
}

export interface TruthTableRowResult {
  label?: string;
  inputs: Record<string, Bit>;
  expected: Record<string, Bit>;
  actual: Record<string, Bit | null>;
  matched: boolean;
}

export interface VerifyResult {
  passed: boolean;
  hasCycle: boolean;
  rows: TruthTableRowResult[];
  firstFailure?: TruthTableRowResult;
  nandCount: number;
  totalTested: number;
  starRating: 0 | 1 | 2 | 3;
}

export interface SequenceStepSpec {
  inputs: Record<string, Bit>;
  expected: Record<string, Bit>;
  label?: string;
}

export function verifyCircuit(
  circuit: CircuitState,
  inputNames: string[],
  expectedFn: (inputs: Record<string, Bit>) => Record<string, Bit>,
  optimalNandBudget: number,
  customBlueprints: CustomBlueprintMap = {}
): VerifyResult {
  const totalCombos = 1 << inputNames.length;
  const rows: TruthTableRowResult[] = [];
  let hasCycle = false;
  let firstFailure: TruthTableRowResult | undefined;

  for (let mask = 0; mask < totalCombos; mask++) {
    const inputs: Record<string, Bit> = {};
    inputNames.forEach((name, idx) => {
      inputs[name] = ((mask >> (inputNames.length - 1 - idx)) & 1) as Bit;
    });
    const ev = evaluateCircuit(circuit, inputs, customBlueprints);
    if (ev.hasCycle) hasCycle = true;
    const expected = expectedFn(inputs);
    const actual: Record<string, Bit | null> = {};
    let matched = !ev.hasCycle;
    for (const outName of Object.keys(expected)) {
      const val = ev.outputValues[outName] ?? null;
      actual[outName] = val;
      if (val !== expected[outName]) matched = false;
    }
    const row = { inputs, expected, actual, matched };
    if (!matched && !firstFailure) firstFailure = row;
    // Keep display rows concise (max 32 rows in UI, or always include failures!)
    if (rows.length < 32 || !matched) rows.push(row);
  }

  const nandCount = countNandCost(circuit, customBlueprints);
  const passed = !hasCycle && !firstFailure;

  let starRating: 0 | 1 | 2 | 3 = 0;
  if (passed) {
    if (nandCount <= optimalNandBudget) starRating = 3;
    else if (nandCount <= optimalNandBudget + 6) starRating = 2;
    else starRating = 1;
  }

  return { passed, hasCycle, rows: rows.slice(0, 32), firstFailure, nandCount, totalTested: totalCombos, starRating };
}

export function verifySequence(
  circuit: CircuitState,
  sequence: SequenceStepSpec[],
  optimalNandBudget: number,
  customBlueprints: CustomBlueprintMap = {}
): VerifyResult {
  let mem = emptyMemory();
  const rows: TruthTableRowResult[] = [];
  let hasCycle = false;

  for (let t = 0; t < sequence.length; t++) {
    const step = sequence[t];
    const ev = evaluateCircuit(circuit, step.inputs, customBlueprints, mem);
    if (ev.hasCycle) hasCycle = true;
    const actual: Record<string, Bit | null> = {};
    let matched = !ev.hasCycle;
    for (const outName of Object.keys(step.expected)) {
      const val = ev.outputValues[outName] ?? null;
      actual[outName] = val;
      if (val !== step.expected[outName]) matched = false;
    }
    rows.push({
      label: step.label ?? `T${t}`,
      inputs: step.inputs,
      expected: step.expected,
      actual,
      matched,
    });
    mem = ev.nextMemory;
  }

  const firstFailure = rows.find((r) => !r.matched);
  const nandCount = countNandCost(circuit, customBlueprints);
  const passed = !hasCycle && !firstFailure;

  let starRating: 0 | 1 | 2 | 3 = 0;
  if (passed) {
    if (nandCount <= optimalNandBudget) starRating = 3;
    else if (nandCount <= optimalNandBudget + 6) starRating = 2;
    else starRating = 1;
  }

  return { passed, hasCycle, rows, firstFailure, nandCount, totalTested: sequence.length, starRating };
}

/** Exact grid-aligned pin positions (always snaps evenly on 20px major grid!) */
export function getPinPosition(
  node: CircuitNode,
  side: 'in' | 'out',
  pinIndex: number
): WirePoint {
  const spec = CHIP_SPECS[node.kind];
  const list = side === 'in' ? spec.inputs : spec.outputs;
  const count = Math.max(list.length, 1);
  if (spec.height === 40 && count === 1) {
    return { x: side === 'in' ? node.x : node.x + spec.width, y: node.y + 20 };
  }
  if (spec.height === 60 && count === 1) {
    return { x: side === 'in' ? node.x : node.x + spec.width, y: node.y + 30 };
  }
  if (spec.height === 60 && count === 2) {
    return { x: side === 'in' ? node.x : node.x + spec.width, y: node.y + (pinIndex === 0 ? 20 : 40) };
  }
  if (spec.height === 80 && count === 1) {
    return { x: side === 'in' ? node.x : node.x + spec.width, y: node.y + 40 };
  }
  if (spec.height === 80 && count === 2) {
    return { x: side === 'in' ? node.x : node.x + spec.width, y: node.y + (pinIndex === 0 ? 20 : 60) };
  }
  if (spec.height === 80 && count === 3) {
    return { x: side === 'in' ? node.x : node.x + spec.width, y: node.y + 20 + pinIndex * 20 };
  }
  if (spec.height === 100 && count === 1) {
    return { x: side === 'in' ? node.x : node.x + spec.width, y: node.y + 50 };
  }
  if (spec.height === 100 && count === 2) {
    return { x: side === 'in' ? node.x : node.x + spec.width, y: node.y + (pinIndex === 0 ? 30 : 70) };
  }
  if (spec.height === 100 && count === 4) {
    return { x: side === 'in' ? node.x : node.x + spec.width, y: node.y + 20 + pinIndex * 20 };
  }
  if (spec.height === 120 && count === 3) {
    return { x: side === 'in' ? node.x : node.x + spec.width, y: node.y + 20 + pinIndex * 40 };
  }
  if (spec.height === 120 && count === 5) {
    return { x: side === 'in' ? node.x : node.x + spec.width, y: node.y + 20 + pinIndex * 20 };
  }
  const stepY = spec.height / (count + 1);
  return {
    x: side === 'in' ? node.x : node.x + spec.width,
    y: node.y + stepY * (pinIndex + 1),
  };
}
