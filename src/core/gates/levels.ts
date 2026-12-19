import type { Bit, ChipKind, CircuitState, SequenceStepSpec } from './engine';

export interface GateLevelSpec {
  id: string;
  code: string;
  chapter: '组合逻辑 · 基本门电路' | '组合逻辑 · 选择与译码' | '算术逻辑单元（ALU）' | '时序逻辑与单周期微架构' | '自由工作台';
  title: string;
  objective: string;
  inputNames: string[];
  outputNames: string[];
  toolbox: ChipKind[];
  optimalNandBudget: number;
  unlocksChip?: ChipKind;
  isSequential?: boolean;
  isSandbox?: boolean;
  sequenceTests?: SequenceStepSpec[];
  initialCircuit: CircuitState;
  solutionCircuit: CircuitState;
  hints: [string, string, string];
  expectedFn: (inputs: Record<string, Bit>) => Record<string, Bit>;
}

const SHEET_W = 600;

/** Clean 20px-grid-aligned IO columns */
const makeIO = (ins: string[], outs: string[], startYIn = 60, gapIn = 80, startYOut = 60, gapOut = 80): CircuitState => {
  const nodes: CircuitState['nodes'] = [];
  ins.forEach((name, i) => {
    nodes.push({ id: `in-${name}`, kind: 'INPUT', name, x: 20, y: startYIn + i * gapIn, fixed: true });
  });
  outs.forEach((name, i) => {
    nodes.push({ id: `out-${name}`, kind: 'OUTPUT', name, x: SHEET_W - 100, y: startYOut + i * gapOut, fixed: true });
  });
  return { nodes, wires: [] };
};

export const GATE_LEVELS: GateLevelSpec[] = [
  // === 第一篇：布尔门电路 (1-1 ~ 1-6) ===
  {
    id: 'g01.not', code: '1-1', chapter: '组合逻辑 · 基本门电路', title: '反相器 (NOT)',
    objective: '实现单输入逻辑取反 Y = ¬A（仅使用 NAND 门）',
    inputNames: ['A'], outputNames: ['Y'], toolbox: ['NAND'], optimalNandBudget: 1, unlocksChip: 'NOT',
    initialCircuit: makeIO(['A'], ['Y'], 160, 0, 160, 0),
    solutionCircuit: {
      nodes: [...makeIO(['A'], ['Y'], 160, 0, 160, 0).nodes, { id: 'n1', kind: 'NAND', x: 260, y: 150 }],
      wires: [
        { id: 'w1', fromNodeId: 'in-A', fromPinIndex: 0, toNodeId: 'n1', toPinIndex: 0, waypoints: [{ x: 180, y: 180 }, { x: 180, y: 170 }] },
        { id: 'w2', fromNodeId: 'in-A', fromPinIndex: 0, toNodeId: 'n1', toPinIndex: 1, waypoints: [{ x: 180, y: 180 }, { x: 180, y: 190 }] },
        { id: 'w3', fromNodeId: 'n1', fromPinIndex: 0, toNodeId: 'out-Y', toPinIndex: 0 },
      ],
    },
    hints: ['NAND 门仅在输入全为 1 时输出 0。', '将输入信号 A 并联接入 NAND 两个输入端（分叉处形成结节点 ●）。', '将 NAND 输出连接至 Y（门开销：1 NAND）。'],
    expectedFn: ({ A }) => ({ Y: (A === 1 ? 0 : 1) as Bit }),
  },
  {
    id: 'g02.and', code: '1-2', chapter: '组合逻辑 · 基本门电路', title: '二输入与门 (AND)',
    objective: '实现逻辑与 Y = A · B',
    inputNames: ['A', 'B'], outputNames: ['Y'], toolbox: ['NAND', 'NOT'], optimalNandBudget: 2, unlocksChip: 'AND',
    initialCircuit: makeIO(['A', 'B'], ['Y'], 120, 80, 160, 0),
    solutionCircuit: {
      nodes: [...makeIO(['A', 'B'], ['Y'], 120, 80, 160, 0).nodes, { id: 'n1', kind: 'NAND', x: 200, y: 150 }, { id: 'n2', kind: 'NOT', x: 360, y: 160 }],
      wires: [
        { id: 'w1', fromNodeId: 'in-A', fromPinIndex: 0, toNodeId: 'n1', toPinIndex: 0, waypoints: [{ x: 140, y: 140 }, { x: 140, y: 170 }] },
        { id: 'w2', fromNodeId: 'in-B', fromPinIndex: 0, toNodeId: 'n1', toPinIndex: 1, waypoints: [{ x: 140, y: 220 }, { x: 140, y: 190 }] },
        { id: 'w3', fromNodeId: 'n1', fromPinIndex: 0, toNodeId: 'n2', toPinIndex: 0 },
        { id: 'w4', fromNodeId: 'n2', fromPinIndex: 0, toNodeId: 'out-Y', toPinIndex: 0 },
      ],
    },
    hints: ['依据定义，AND = NOT(NAND(A, B))。', '在 NAND 门输出端级联已封装的 NOT 子模块。', '连接链路：A, B → NAND → NOT → Y。'],
    expectedFn: ({ A, B }) => ({ Y: (A === 1 && B === 1 ? 1 : 0) as Bit }),
  },
  {
    id: 'g03.or', code: '1-3', chapter: '组合逻辑 · 基本门电路', title: '二输入或门 (OR)',
    objective: '依据德摩根律实现 Y = A + B = ¬(¬A · ¬B)',
    inputNames: ['A', 'B'], outputNames: ['Y'], toolbox: ['NAND', 'NOT', 'AND'], optimalNandBudget: 3, unlocksChip: 'OR',
    initialCircuit: makeIO(['A', 'B'], ['Y'], 100, 120, 160, 0),
    solutionCircuit: {
      nodes: [
        ...makeIO(['A', 'B'], ['Y'], 100, 120, 160, 0).nodes,
        { id: 'na', kind: 'NOT', x: 180, y: 100 },
        { id: 'nb', kind: 'NOT', x: 180, y: 220 },
        { id: 'm', kind: 'NAND', x: 340, y: 150 },
      ],
      wires: [
        { id: 'w1', fromNodeId: 'in-A', fromPinIndex: 0, toNodeId: 'na', toPinIndex: 0 },
        { id: 'w2', fromNodeId: 'in-B', fromPinIndex: 0, toNodeId: 'nb', toPinIndex: 0 },
        { id: 'w3', fromNodeId: 'na', fromPinIndex: 0, toNodeId: 'm', toPinIndex: 0, waypoints: [{ x: 300, y: 120 }, { x: 300, y: 170 }] },
        { id: 'w4', fromNodeId: 'nb', fromPinIndex: 0, toNodeId: 'm', toPinIndex: 1, waypoints: [{ x: 300, y: 240 }, { x: 300, y: 190 }] },
        { id: 'w5', fromNodeId: 'm', fromPinIndex: 0, toNodeId: 'out-Y', toPinIndex: 0 },
      ],
    },
    hints: ['德摩根律：A + B = ¬(¬A · ¬B)。', '先将输入 A、B 各自接入一个反相器 NOT。', '再将两路反相输出送入 NAND 门并引出至 Y。'],
    expectedFn: ({ A, B }) => ({ Y: (A === 1 || B === 1 ? 1 : 0) as Bit }),
  },
  {
    id: 'g04.nor', code: '1-4', chapter: '组合逻辑 · 基本门电路', title: '二输入或非门 (NOR)',
    objective: '实现逻辑或非 Y = ¬(A + B)',
    inputNames: ['A', 'B'], outputNames: ['Y'], toolbox: ['NAND', 'NOT', 'AND', 'OR'], optimalNandBudget: 4, unlocksChip: 'NOR',
    initialCircuit: makeIO(['A', 'B'], ['Y'], 120, 80, 160, 0),
    solutionCircuit: {
      nodes: [...makeIO(['A', 'B'], ['Y'], 120, 80, 160, 0).nodes, { id: 'o1', kind: 'OR', x: 200, y: 150 }, { id: 'n1', kind: 'NOT', x: 360, y: 160 }],
      wires: [
        { id: 'w1', fromNodeId: 'in-A', fromPinIndex: 0, toNodeId: 'o1', toPinIndex: 0, waypoints: [{ x: 140, y: 140 }, { x: 140, y: 170 }] },
        { id: 'w2', fromNodeId: 'in-B', fromPinIndex: 0, toNodeId: 'o1', toPinIndex: 1, waypoints: [{ x: 140, y: 220 }, { x: 140, y: 190 }] },
        { id: 'w3', fromNodeId: 'o1', fromPinIndex: 0, toNodeId: 'n1', toPinIndex: 0 },
        { id: 'w4', fromNodeId: 'n1', fromPinIndex: 0, toNodeId: 'out-Y', toPinIndex: 0 },
      ],
    },
    hints: ['NOR = NOT(OR(A, B))。', '在 OR 门输出端级联一个 NOT 门。', '连接链路：A, B → OR → NOT → Y（4 NAND）。'],
    expectedFn: ({ A, B }) => ({ Y: (A === 0 && B === 0 ? 1 : 0) as Bit }),
  },
  {
    id: 'g05.xor', code: '1-5', chapter: '组合逻辑 · 基本门电路', title: '二输入异或门 (XOR)',
    objective: '实现模 2 加法 Y = A ⊕ B（4-NAND 最简结构）',
    inputNames: ['A', 'B'], outputNames: ['Y'], toolbox: ['NAND', 'NOT', 'AND', 'OR', 'NOR'], optimalNandBudget: 4, unlocksChip: 'XOR',
    initialCircuit: makeIO(['A', 'B'], ['Y'], 100, 120, 160, 0),
    solutionCircuit: {
      nodes: [
        ...makeIO(['A', 'B'], ['Y'], 100, 120, 160, 0).nodes,
        { id: 'n1', kind: 'NAND', x: 140, y: 150 },
        { id: 'n2', kind: 'NAND', x: 260, y: 70 },
        { id: 'n3', kind: 'NAND', x: 260, y: 230 },
        { id: 'n4', kind: 'NAND', x: 380, y: 150 },
      ],
      wires: [
        { id: 'w1', fromNodeId: 'in-A', fromPinIndex: 0, toNodeId: 'n1', toPinIndex: 0, waypoints: [{ x: 120, y: 120 }, { x: 120, y: 170 }] },
        { id: 'w2', fromNodeId: 'in-B', fromPinIndex: 0, toNodeId: 'n1', toPinIndex: 1, waypoints: [{ x: 120, y: 240 }, { x: 120, y: 190 }] },
        { id: 'w3', fromNodeId: 'in-A', fromPinIndex: 0, toNodeId: 'n2', toPinIndex: 0, waypoints: [{ x: 120, y: 120 }, { x: 120, y: 90 }] },
        { id: 'w4', fromNodeId: 'n1', fromPinIndex: 0, toNodeId: 'n2', toPinIndex: 1, waypoints: [{ x: 240, y: 180 }, { x: 240, y: 110 }] },
        { id: 'w5', fromNodeId: 'n1', fromPinIndex: 0, toNodeId: 'n3', toPinIndex: 0, waypoints: [{ x: 240, y: 180 }, { x: 240, y: 250 }] },
        { id: 'w6', fromNodeId: 'in-B', fromPinIndex: 0, toNodeId: 'n3', toPinIndex: 1, waypoints: [{ x: 120, y: 240 }, { x: 120, y: 270 }] },
        { id: 'w7', fromNodeId: 'n2', fromPinIndex: 0, toNodeId: 'n4', toPinIndex: 0, waypoints: [{ x: 360, y: 100 }, { x: 360, y: 170 }] },
        { id: 'w8', fromNodeId: 'n3', fromPinIndex: 0, toNodeId: 'n4', toPinIndex: 1, waypoints: [{ x: 360, y: 260 }, { x: 360, y: 190 }] },
        { id: 'w9', fromNodeId: 'n4', fromPinIndex: 0, toNodeId: 'out-Y', toPinIndex: 0 },
      ],
    },
    hints: ['标准展开式 OR(AND(A,¬B), AND(¬A,B)) 可验证逻辑等价。', '最简 4-NAND 结构：先计算中间项 t = NAND(A, B)。', '再计算 u = NAND(A, t)、v = NAND(t, B)，输出 Y = NAND(u, v)。'],
    expectedFn: ({ A, B }) => ({ Y: (A !== B ? 1 : 0) as Bit }),
  },
  {
    id: 'g06.xnor', code: '1-6', chapter: '组合逻辑 · 基本门电路', title: '二输入同或门 (XNOR)',
    objective: '实现逻辑等价比较 Y = ¬(A ⊕ B)',
    inputNames: ['A', 'B'], outputNames: ['Y'], toolbox: ['NAND', 'NOT', 'AND', 'OR', 'XOR'], optimalNandBudget: 5, unlocksChip: 'XNOR',
    initialCircuit: makeIO(['A', 'B'], ['Y'], 120, 80, 160, 0),
    solutionCircuit: {
      nodes: [...makeIO(['A', 'B'], ['Y'], 120, 80, 160, 0).nodes, { id: 'x1', kind: 'XOR', x: 200, y: 150 }, { id: 'n1', kind: 'NOT', x: 360, y: 160 }],
      wires: [
        { id: 'w1', fromNodeId: 'in-A', fromPinIndex: 0, toNodeId: 'x1', toPinIndex: 0, waypoints: [{ x: 140, y: 140 }, { x: 140, y: 170 }] },
        { id: 'w2', fromNodeId: 'in-B', fromPinIndex: 0, toNodeId: 'x1', toPinIndex: 1, waypoints: [{ x: 140, y: 220 }, { x: 140, y: 190 }] },
        { id: 'w3', fromNodeId: 'x1', fromPinIndex: 0, toNodeId: 'n1', toPinIndex: 0 },
        { id: 'w4', fromNodeId: 'n1', fromPinIndex: 0, toNodeId: 'out-Y', toPinIndex: 0 },
      ],
    },
    hints: ['XNOR = NOT(XOR(A, B))。', '在 XOR 门输出端级联一个 NOT 门。', '连接链路：A, B → XOR → NOT → Y（5 NAND）。'],
    expectedFn: ({ A, B }) => ({ Y: (A === B ? 1 : 0) as Bit }),
  },

  // === 第二篇：路由与译码 (1-7 ~ 1-9) ===
  {
    id: 'g07.mux', code: '1-7', chapter: '组合逻辑 · 选择与译码', title: '2:1 多路选择器 (MUX)',
    objective: '选择信号 S=0 时输出 A，S=1 时输出 B',
    inputNames: ['A', 'B', 'S'], outputNames: ['Y'], toolbox: ['NOT', 'AND', 'OR', 'NAND'], optimalNandBudget: 8, unlocksChip: 'MUX',
    initialCircuit: makeIO(['A', 'B', 'S'], ['Y'], 60, 100, 150, 0),
    solutionCircuit: {
      nodes: [
        ...makeIO(['A', 'B', 'S'], ['Y'], 60, 100, 150, 0).nodes,
        { id: 'ns', kind: 'NOT', x: 160, y: 120 },
        { id: 'a1', kind: 'AND', x: 280, y: 70 },
        { id: 'a2', kind: 'AND', x: 280, y: 210 },
        { id: 'o1', kind: 'OR', x: 400, y: 140 },
      ],
      wires: [
        { id: 'w1', fromNodeId: 'in-S', fromPinIndex: 0, toNodeId: 'ns', toPinIndex: 0, waypoints: [{ x: 140, y: 280 }, { x: 140, y: 140 }] },
        { id: 'w2', fromNodeId: 'in-A', fromPinIndex: 0, toNodeId: 'a1', toPinIndex: 0, waypoints: [{ x: 220, y: 80 }, { x: 220, y: 90 }] },
        { id: 'w3', fromNodeId: 'ns', fromPinIndex: 0, toNodeId: 'a1', toPinIndex: 1, waypoints: [{ x: 260, y: 140 }, { x: 260, y: 110 }] },
        { id: 'w4', fromNodeId: 'in-B', fromPinIndex: 0, toNodeId: 'a2', toPinIndex: 0, waypoints: [{ x: 220, y: 180 }, { x: 220, y: 230 }] },
        { id: 'w5', fromNodeId: 'in-S', fromPinIndex: 0, toNodeId: 'a2', toPinIndex: 1, waypoints: [{ x: 140, y: 280 }, { x: 260, y: 280 }, { x: 260, y: 250 }] },
        { id: 'w6', fromNodeId: 'a1', fromPinIndex: 0, toNodeId: 'o1', toPinIndex: 0, waypoints: [{ x: 380, y: 100 }, { x: 380, y: 160 }] },
        { id: 'w7', fromNodeId: 'a2', fromPinIndex: 0, toNodeId: 'o1', toPinIndex: 1, waypoints: [{ x: 380, y: 240 }, { x: 380, y: 180 }] },
        { id: 'w8', fromNodeId: 'o1', fromPinIndex: 0, toNodeId: 'out-Y', toPinIndex: 0 },
      ],
    },
    hints: ['逻辑表达式：Y = (A · ¬S) + (B · S)。', '以 ¬S 选通输入 A，以 S 选通输入 B。', '两路 AND 输出汇总至 OR 门并连接 Y。'],
    expectedFn: ({ A, B, S }) => ({ Y: (S === 0 ? A : B) as Bit }),
  },
  {
    id: 'g08.dmux', code: '1-8', chapter: '组合逻辑 · 选择与译码', title: '1:2 解复用器 (DMUX)',
    objective: 'S=0 时路由 In→A（B=0）；S=1 时路由 In→B（A=0）',
    inputNames: ['In', 'S'], outputNames: ['A', 'B'], toolbox: ['NOT', 'AND', 'NAND'], optimalNandBudget: 5, unlocksChip: 'DMUX',
    initialCircuit: makeIO(['In', 'S'], ['A', 'B'], 100, 120, 100, 120),
    solutionCircuit: {
      nodes: [
        ...makeIO(['In', 'S'], ['A', 'B'], 100, 120, 100, 120).nodes,
        { id: 'ns', kind: 'NOT', x: 160, y: 160 },
        { id: 'a1', kind: 'AND', x: 320, y: 90 },
        { id: 'a2', kind: 'AND', x: 320, y: 210 },
      ],
      wires: [
        { id: 'w1', fromNodeId: 'in-S', fromPinIndex: 0, toNodeId: 'ns', toPinIndex: 0, waypoints: [{ x: 140, y: 240 }, { x: 140, y: 180 }] },
        { id: 'w2', fromNodeId: 'in-In', fromPinIndex: 0, toNodeId: 'a1', toPinIndex: 0, waypoints: [{ x: 260, y: 120 }, { x: 260, y: 110 }] },
        { id: 'w3', fromNodeId: 'ns', fromPinIndex: 0, toNodeId: 'a1', toPinIndex: 1, waypoints: [{ x: 280, y: 180 }, { x: 280, y: 130 }] },
        { id: 'w4', fromNodeId: 'in-In', fromPinIndex: 0, toNodeId: 'a2', toPinIndex: 0, waypoints: [{ x: 260, y: 120 }, { x: 260, y: 230 }] },
        { id: 'w5', fromNodeId: 'in-S', fromPinIndex: 0, toNodeId: 'a2', toPinIndex: 1, waypoints: [{ x: 140, y: 240 }, { x: 280, y: 240 }, { x: 280, y: 250 }] },
        { id: 'w6', fromNodeId: 'a1', fromPinIndex: 0, toNodeId: 'out-A', toPinIndex: 0 },
        { id: 'w7', fromNodeId: 'a2', fromPinIndex: 0, toNodeId: 'out-B', toPinIndex: 0 },
      ],
    },
    hints: ['解复用器是存储器写使能地址译码的基础单元。', '通道 A = In · ¬S。', '通道 B = In · S。'],
    expectedFn: ({ In, S }) => (S === 0 ? { A: In, B: 0 as Bit } : { A: 0 as Bit, B: In }),
  },
  {
    id: 'g09.dec2', code: '1-9', chapter: '组合逻辑 · 选择与译码', title: '2-4 线译码器 (DEC2)',
    objective: '2 位地址译码为 4 路高有效独热（One-Hot）输出',
    inputNames: ['I0', 'I1'], outputNames: ['O0', 'O1', 'O2', 'O3'], toolbox: ['NOT', 'AND'], optimalNandBudget: 10, unlocksChip: 'DEC2',
    initialCircuit: makeIO(['I0', 'I1'], ['O0', 'O1', 'O2', 'O3'], 100, 120, 40, 80),
    solutionCircuit: {
      nodes: [
        ...makeIO(['I0', 'I1'], ['O0', 'O1', 'O2', 'O3'], 100, 120, 40, 80).nodes,
        { id: 'n0', kind: 'NOT', x: 160, y: 60 },
        { id: 'n1', kind: 'NOT', x: 160, y: 180 },
        { id: 'a0', kind: 'AND', x: 340, y: 30 },
        { id: 'a1', kind: 'AND', x: 340, y: 110 },
        { id: 'a2', kind: 'AND', x: 340, y: 190 },
        { id: 'a3', kind: 'AND', x: 340, y: 270 },
      ],
      wires: [
        { id: 'w1', fromNodeId: 'in-I0', fromPinIndex: 0, toNodeId: 'n0', toPinIndex: 0, waypoints: [{ x: 130, y: 120 }, { x: 130, y: 80 }] },
        { id: 'w2', fromNodeId: 'in-I1', fromPinIndex: 0, toNodeId: 'n1', toPinIndex: 0, waypoints: [{ x: 130, y: 240 }, { x: 130, y: 200 }] },
        { id: 'w3', fromNodeId: 'n1', fromPinIndex: 0, toNodeId: 'a0', toPinIndex: 0, waypoints: [{ x: 260, y: 200 }, { x: 260, y: 50 }] },
        { id: 'w4', fromNodeId: 'n0', fromPinIndex: 0, toNodeId: 'a0', toPinIndex: 1, waypoints: [{ x: 280, y: 80 }, { x: 280, y: 70 }] },
        { id: 'w5', fromNodeId: 'n1', fromPinIndex: 0, toNodeId: 'a1', toPinIndex: 0, waypoints: [{ x: 260, y: 200 }, { x: 260, y: 130 }] },
        { id: 'w6', fromNodeId: 'in-I0', fromPinIndex: 0, toNodeId: 'a1', toPinIndex: 1, waypoints: [{ x: 300, y: 120 }, { x: 300, y: 150 }] },
        { id: 'w7', fromNodeId: 'in-I1', fromPinIndex: 0, toNodeId: 'a2', toPinIndex: 0, waypoints: [{ x: 320, y: 240 }, { x: 320, y: 210 }] },
        { id: 'w8', fromNodeId: 'n0', fromPinIndex: 0, toNodeId: 'a2', toPinIndex: 1, waypoints: [{ x: 280, y: 80 }, { x: 280, y: 230 }] },
        { id: 'w9', fromNodeId: 'in-I1', fromPinIndex: 0, toNodeId: 'a3', toPinIndex: 0, waypoints: [{ x: 320, y: 240 }, { x: 320, y: 290 }] },
        { id: 'w10', fromNodeId: 'in-I0', fromPinIndex: 0, toNodeId: 'a3', toPinIndex: 1, waypoints: [{ x: 300, y: 120 }, { x: 300, y: 310 }] },
        { id: 'w11', fromNodeId: 'a0', fromPinIndex: 0, toNodeId: 'out-O0', toPinIndex: 0 },
        { id: 'w12', fromNodeId: 'a1', fromPinIndex: 0, toNodeId: 'out-O1', toPinIndex: 0 },
        { id: 'w13', fromNodeId: 'a2', fromPinIndex: 0, toNodeId: 'out-O2', toPinIndex: 0 },
        { id: 'w14', fromNodeId: 'a3', fromPinIndex: 0, toNodeId: 'out-O3', toPinIndex: 0 },
      ],
    },
    hints: ['构建垂直信号总线：引出 I0、¬I0、I1、¬I1 四条列线。', '用 4 个 AND 门分别采样最小项 m0..m3。', '输出依次连接 O0..O3（门开销：10 NAND）。'],
    expectedFn: ({ I0, I1 }) => {
      const idx = I1 * 2 + I0;
      return { O0: (idx === 0 ? 1 : 0) as Bit, O1: (idx === 1 ? 1 : 0) as Bit, O2: (idx === 2 ? 1 : 0) as Bit, O3: (idx === 3 ? 1 : 0) as Bit };
    },
  },

  // === 第三篇：算术与 ALU (1-10 ~ 1-14) ===
  {
    id: 'g10.ha', code: '1-10', chapter: '算术逻辑单元（ALU）', title: '1 位半加器 (HA)',
    objective: '计算无低位进位的 1 位加法：Sum 与 Carry',
    inputNames: ['A', 'B'], outputNames: ['Sum', 'Carry'], toolbox: ['XOR', 'AND', 'OR', 'NOT'], optimalNandBudget: 6, unlocksChip: 'HALF_ADDER',
    initialCircuit: makeIO(['A', 'B'], ['Sum', 'Carry'], 100, 120, 100, 120),
    solutionCircuit: {
      nodes: [...makeIO(['A', 'B'], ['Sum', 'Carry'], 100, 120, 100, 120).nodes, { id: 'x1', kind: 'XOR', x: 260, y: 90 }, { id: 'a1', kind: 'AND', x: 260, y: 210 }],
      wires: [
        { id: 'w1', fromNodeId: 'in-A', fromPinIndex: 0, toNodeId: 'x1', toPinIndex: 0, waypoints: [{ x: 180, y: 120 }, { x: 180, y: 110 }] },
        { id: 'w2', fromNodeId: 'in-B', fromPinIndex: 0, toNodeId: 'x1', toPinIndex: 1, waypoints: [{ x: 210, y: 240 }, { x: 210, y: 130 }] },
        { id: 'w3', fromNodeId: 'in-A', fromPinIndex: 0, toNodeId: 'a1', toPinIndex: 0, waypoints: [{ x: 180, y: 120 }, { x: 180, y: 230 }] },
        { id: 'w4', fromNodeId: 'in-B', fromPinIndex: 0, toNodeId: 'a1', toPinIndex: 1, waypoints: [{ x: 210, y: 240 }, { x: 210, y: 250 }] },
        { id: 'w5', fromNodeId: 'x1', fromPinIndex: 0, toNodeId: 'out-Sum', toPinIndex: 0 },
        { id: 'w6', fromNodeId: 'a1', fromPinIndex: 0, toNodeId: 'out-Carry', toPinIndex: 0 },
      ],
    },
    hints: ['二进制算术规则：1+1 = (10)₂，本位 Sum=0，进位 Carry=1。', '本位和 Sum = A ⊕ B（XOR）。', '进位项 Carry = A · B（AND）。'],
    expectedFn: ({ A, B }) => ({ Sum: ((A + B) & 1) as Bit, Carry: ((A + B) >> 1) as Bit }),
  },
  {
    id: 'g11.fa', code: '1-11', chapter: '算术逻辑单元（ALU）', title: '1 位全加器 (FA)',
    objective: '计算含低位进位 Cin 的 1 位加法：Sum 与 Cout',
    inputNames: ['A', 'B', 'Cin'], outputNames: ['Sum', 'Cout'], toolbox: ['HALF_ADDER', 'OR', 'XOR', 'AND'], optimalNandBudget: 15, unlocksChip: 'FULL_ADDER',
    initialCircuit: makeIO(['A', 'B', 'Cin'], ['Sum', 'Cout'], 60, 80, 100, 120),
    solutionCircuit: {
      nodes: [
        ...makeIO(['A', 'B', 'Cin'], ['Sum', 'Cout'], 60, 80, 100, 120).nodes,
        { id: 'ha1', kind: 'HALF_ADDER', x: 140, y: 80 },
        { id: 'ha2', kind: 'HALF_ADDER', x: 280, y: 100 },
        { id: 'or1', kind: 'OR', x: 380, y: 210 },
      ],
      wires: [
        { id: 'w1', fromNodeId: 'in-A', fromPinIndex: 0, toNodeId: 'ha1', toPinIndex: 0, waypoints: [{ x: 120, y: 80 }, { x: 120, y: 100 }] },
        { id: 'w2', fromNodeId: 'in-B', fromPinIndex: 0, toNodeId: 'ha1', toPinIndex: 1, waypoints: [{ x: 120, y: 160 }, { x: 120, y: 120 }] },
        { id: 'w3', fromNodeId: 'ha1', fromPinIndex: 0, toNodeId: 'ha2', toPinIndex: 0, waypoints: [{ x: 260, y: 100 }, { x: 260, y: 120 }] },
        { id: 'w4', fromNodeId: 'in-Cin', fromPinIndex: 0, toNodeId: 'ha2', toPinIndex: 1, waypoints: [{ x: 250, y: 240 }, { x: 250, y: 140 }] },
        { id: 'w5', fromNodeId: 'ha2', fromPinIndex: 0, toNodeId: 'out-Sum', toPinIndex: 0 },
        { id: 'w6', fromNodeId: 'ha1', fromPinIndex: 1, toNodeId: 'or1', toPinIndex: 0, waypoints: [{ x: 260, y: 120 }, { x: 260, y: 230 }] },
        { id: 'w7', fromNodeId: 'ha2', fromPinIndex: 1, toNodeId: 'or1', toPinIndex: 1, waypoints: [{ x: 360, y: 140 }, { x: 360, y: 250 }] },
        { id: 'w8', fromNodeId: 'or1', fromPinIndex: 0, toNodeId: 'out-Cout', toPinIndex: 0 },
      ],
    },
    hints: ['级联两颗半加器完成 (A + B) + Cin。', '两级半加器的进位输出互斥（不会同时为 1）。', '使用 OR 门合并两路进位输出至 Cout（15 NAND）。'],
    expectedFn: ({ A, B, Cin }) => { const t = A + B + Cin; return { Sum: (t & 1) as Bit, Cout: (t >> 1) as Bit }; },
  },
  {
    id: 'g12.add2', code: '1-12', chapter: '算术逻辑单元（ALU）', title: '2 位行波进位加法器 (RCA2)',
    objective: '级联两级 FA，计算 (A1A0) + (B1B0) + Cin',
    inputNames: ['A0', 'B0', 'A1', 'B1', 'Cin'], outputNames: ['S0', 'S1', 'Cout'], toolbox: ['FULL_ADDER'], optimalNandBudget: 30, unlocksChip: 'ADD2',
    initialCircuit: makeIO(['A0', 'B0', 'A1', 'B1', 'Cin'], ['S0', 'S1', 'Cout'], 20, 60, 60, 100),
    solutionCircuit: {
      nodes: [
        ...makeIO(['A0', 'B0', 'A1', 'B1', 'Cin'], ['S0', 'S1', 'Cout'], 20, 60, 60, 100).nodes,
        { id: 'fa0', kind: 'FULL_ADDER', x: 200, y: 40 },
        { id: 'fa1', kind: 'FULL_ADDER', x: 340, y: 180 },
      ],
      wires: [
        { id: 'w1', fromNodeId: 'in-A0', fromPinIndex: 0, toNodeId: 'fa0', toPinIndex: 0, waypoints: [{ x: 160, y: 40 }, { x: 160, y: 60 }] },
        { id: 'w2', fromNodeId: 'in-B0', fromPinIndex: 0, toNodeId: 'fa0', toPinIndex: 1, waypoints: [{ x: 160, y: 100 }, { x: 160, y: 80 }] },
        { id: 'w3', fromNodeId: 'in-Cin', fromPinIndex: 0, toNodeId: 'fa0', toPinIndex: 2, waypoints: [{ x: 180, y: 280 }, { x: 180, y: 100 }] },
        { id: 'w4', fromNodeId: 'fa0', fromPinIndex: 0, toNodeId: 'out-S0', toPinIndex: 0 },
        { id: 'w5', fromNodeId: 'in-A1', fromPinIndex: 0, toNodeId: 'fa1', toPinIndex: 0, waypoints: [{ x: 150, y: 160 }, { x: 150, y: 200 }] },
        { id: 'w6', fromNodeId: 'in-B1', fromPinIndex: 0, toNodeId: 'fa1', toPinIndex: 1 },
        { id: 'w7', fromNodeId: 'fa0', fromPinIndex: 1, toNodeId: 'fa1', toPinIndex: 2, waypoints: [{ x: 320, y: 100 }, { x: 320, y: 240 }] },
        { id: 'w8', fromNodeId: 'fa1', fromPinIndex: 0, toNodeId: 'out-S1', toPinIndex: 0 },
        { id: 'w9', fromNodeId: 'fa1', fromPinIndex: 1, toNodeId: 'out-Cout', toPinIndex: 0 },
      ],
    },
    hints: ['低位 FA0 计算 A0 + B0 + Cin，输出 S0 与中间进位 c0。', '将 FA0.Cout 级联至高位 FA1.Cin 形成进位链。', '高位 FA1 计算 A1 + B1 + c0，输出 S1 与 Cout。'],
    expectedFn: ({ A0, B0, A1, B1, Cin }) => {
      const t = A0 + A1 * 2 + B0 + B1 * 2 + Cin;
      return { S0: (t & 1) as Bit, S1: ((t >> 1) & 1) as Bit, Cout: ((t >> 2) & 1) as Bit };
    },
  },
  {
    id: 'g13.add4', code: '1-13', chapter: '算术逻辑单元（ALU）', title: '4 位行波进位加法器 (RCA4)',
    objective: '级联两颗 RCA2 实现 4 位无符号加法（256 组全量穷举验证）',
    inputNames: ['A0', 'B0', 'A1', 'B1', 'A2', 'B2', 'A3', 'B3'],
    outputNames: ['S0', 'S1', 'S2', 'S3', 'Cout'],
    toolbox: ['ADD2', 'NOT', 'AND'],
    optimalNandBudget: 63,
    initialCircuit: {
      nodes: [
        { id: 'in-A0', kind: 'INPUT', name: 'A0', x: 20, y: 20, fixed: true },
        { id: 'in-B0', kind: 'INPUT', name: 'B0', x: 20, y: 60, fixed: true },
        { id: 'in-A1', kind: 'INPUT', name: 'A1', x: 20, y: 100, fixed: true },
        { id: 'in-B1', kind: 'INPUT', name: 'B1', x: 20, y: 140, fixed: true },
        { id: 'in-A2', kind: 'INPUT', name: 'A2', x: 20, y: 180, fixed: true },
        { id: 'in-B2', kind: 'INPUT', name: 'B2', x: 20, y: 220, fixed: true },
        { id: 'in-A3', kind: 'INPUT', name: 'A3', x: 20, y: 260, fixed: true },
        { id: 'in-B3', kind: 'INPUT', name: 'B3', x: 20, y: 300, fixed: true },
        { id: 'out-S0', kind: 'OUTPUT', name: 'S0', x: 500, y: 40, fixed: true },
        { id: 'out-S1', kind: 'OUTPUT', name: 'S1', x: 500, y: 100, fixed: true },
        { id: 'out-S2', kind: 'OUTPUT', name: 'S2', x: 500, y: 160, fixed: true },
        { id: 'out-S3', kind: 'OUTPUT', name: 'S3', x: 500, y: 220, fixed: true },
        { id: 'out-Cout', kind: 'OUTPUT', name: 'Cout', x: 500, y: 280, fixed: true },
      ],
      wires: [],
    },
    solutionCircuit: {
      nodes: [
        { id: 'in-A0', kind: 'INPUT', name: 'A0', x: 20, y: 20, fixed: true },
        { id: 'in-B0', kind: 'INPUT', name: 'B0', x: 20, y: 60, fixed: true },
        { id: 'in-A1', kind: 'INPUT', name: 'A1', x: 20, y: 100, fixed: true },
        { id: 'in-B1', kind: 'INPUT', name: 'B1', x: 20, y: 140, fixed: true },
        { id: 'in-A2', kind: 'INPUT', name: 'A2', x: 20, y: 180, fixed: true },
        { id: 'in-B2', kind: 'INPUT', name: 'B2', x: 20, y: 220, fixed: true },
        { id: 'in-A3', kind: 'INPUT', name: 'A3', x: 20, y: 260, fixed: true },
        { id: 'in-B3', kind: 'INPUT', name: 'B3', x: 20, y: 300, fixed: true },
        { id: 'lo', kind: 'ADD2', x: 240, y: 10 },
        { id: 'znot', kind: 'NOT', x: 120, y: 150 },
        { id: 'zand', kind: 'AND', x: 230, y: 150 },
        { id: 'hi', kind: 'ADD2', x: 380, y: 220 },
        { id: 'out-S0', kind: 'OUTPUT', name: 'S0', x: 500, y: 40, fixed: true },
        { id: 'out-S1', kind: 'OUTPUT', name: 'S1', x: 500, y: 100, fixed: true },
        { id: 'out-S2', kind: 'OUTPUT', name: 'S2', x: 500, y: 160, fixed: true },
        { id: 'out-S3', kind: 'OUTPUT', name: 'S3', x: 500, y: 220, fixed: true },
        { id: 'out-Cout', kind: 'OUTPUT', name: 'Cout', x: 500, y: 280, fixed: true },
      ],
      wires: [
        // Constant 0 = A0 AND (NOT A0) fed into low ADD2.Cin without crossing bodies
        { id: 'wz1', fromNodeId: 'in-A0', fromPinIndex: 0, toNodeId: 'znot', toPinIndex: 0, waypoints: [{ x: 110, y: 40 }, { x: 110, y: 170 }] },
        { id: 'wz2', fromNodeId: 'in-A0', fromPinIndex: 0, toNodeId: 'zand', toPinIndex: 0, waypoints: [{ x: 110, y: 40 }, { x: 110, y: 140 }, { x: 215, y: 140 }, { x: 215, y: 170 }] },
        { id: 'wz3', fromNodeId: 'znot', fromPinIndex: 0, toNodeId: 'zand', toPinIndex: 1, waypoints: [{ x: 210, y: 170 }, { x: 210, y: 190 }] },
        { id: 'w1', fromNodeId: 'in-A0', fromPinIndex: 0, toNodeId: 'lo', toPinIndex: 0, waypoints: [{ x: 210, y: 40 }, { x: 210, y: 30 }] },
        { id: 'w2', fromNodeId: 'in-B0', fromPinIndex: 0, toNodeId: 'lo', toPinIndex: 1, waypoints: [{ x: 200, y: 80 }, { x: 200, y: 50 }] },
        { id: 'w3', fromNodeId: 'in-A1', fromPinIndex: 0, toNodeId: 'lo', toPinIndex: 2, waypoints: [{ x: 190, y: 120 }, { x: 190, y: 70 }] },
        { id: 'w4', fromNodeId: 'in-B1', fromPinIndex: 0, toNodeId: 'lo', toPinIndex: 3, waypoints: [{ x: 115, y: 160 }, { x: 115, y: 132 }, { x: 222, y: 132 }, { x: 222, y: 90 }] },
        { id: 'w5', fromNodeId: 'zand', fromPinIndex: 0, toNodeId: 'lo', toPinIndex: 4, waypoints: [{ x: 325, y: 180 }, { x: 325, y: 140 }, { x: 230, y: 140 }, { x: 230, y: 110 }] },
        { id: 'w6', fromNodeId: 'lo', fromPinIndex: 0, toNodeId: 'out-S0', toPinIndex: 0, waypoints: [{ x: 460, y: 30 }, { x: 460, y: 60 }] },
        { id: 'w7', fromNodeId: 'lo', fromPinIndex: 1, toNodeId: 'out-S1', toPinIndex: 0, waypoints: [{ x: 440, y: 70 }, { x: 440, y: 120 }] },
        { id: 'w8', fromNodeId: 'in-A2', fromPinIndex: 0, toNodeId: 'hi', toPinIndex: 0, waypoints: [{ x: 342, y: 200 }, { x: 342, y: 240 }] },
        { id: 'w9', fromNodeId: 'in-B2', fromPinIndex: 0, toNodeId: 'hi', toPinIndex: 1, waypoints: [{ x: 334, y: 240 }, { x: 334, y: 260 }] },
        { id: 'w10', fromNodeId: 'in-A3', fromPinIndex: 0, toNodeId: 'hi', toPinIndex: 2 },
        { id: 'w11', fromNodeId: 'in-B3', fromPinIndex: 0, toNodeId: 'hi', toPinIndex: 3, waypoints: [{ x: 326, y: 320 }, { x: 326, y: 300 }] },
        { id: 'w12', fromNodeId: 'lo', fromPinIndex: 2, toNodeId: 'hi', toPinIndex: 4, waypoints: [{ x: 358, y: 110 }, { x: 358, y: 320 }] },
        { id: 'w13', fromNodeId: 'hi', fromPinIndex: 0, toNodeId: 'out-S2', toPinIndex: 0, waypoints: [{ x: 490, y: 240 }, { x: 490, y: 180 }] },
        { id: 'w14', fromNodeId: 'hi', fromPinIndex: 1, toNodeId: 'out-S3', toPinIndex: 0, waypoints: [{ x: 490, y: 280 }, { x: 490, y: 240 }] },
        { id: 'w15', fromNodeId: 'hi', fromPinIndex: 2, toNodeId: 'out-Cout', toPinIndex: 0, waypoints: [{ x: 490, y: 320 }, { x: 490, y: 300 }] },
      ],
    },
    hints: ['低位 RCA2 接入 A0, B0, A1, B1；高位 RCA2 接入 A2, B2, A3, B3。', '无独立接地端（GND）时，利用恒等式 A0 · ¬A0 = 0 为低位 Cin 生成常量 0。', '将低位 RCA2.Cout 级联至高位 RCA2.Cin 完成 4 位行波进位链。'],
    expectedFn: ({ A0, B0, A1, B1, A2, B2, A3, B3 }) => {
      const a = A0 + A1 * 2 + A2 * 4 + A3 * 8;
      const b = B0 + B1 * 2 + B2 * 4 + B3 * 8;
      const t = a + b;
      return {
        S0: (t & 1) as Bit,
        S1: ((t >> 1) & 1) as Bit,
        S2: ((t >> 2) & 1) as Bit,
        S3: ((t >> 3) & 1) as Bit,
        Cout: ((t >> 4) & 1) as Bit,
      };
    },
  },
  {
    id: 'g14.alu4', code: '1-14', chapter: '算术逻辑单元（ALU）', title: '4 功能算术逻辑单元 (ALU4)',
    objective: '操作码 Op[1:0]：00=AND、01=OR、10=XOR、11=NOT(A)',
    inputNames: ['A', 'B', 'Op0', 'Op1'], outputNames: ['Y'], toolbox: ['AND', 'OR', 'XOR', 'NOT', 'MUX'], optimalNandBudget: 34, unlocksChip: 'ALU4',
    initialCircuit: makeIO(['A', 'B', 'Op0', 'Op1'], ['Y'], 40, 80, 160, 0),
    solutionCircuit: {
      nodes: [
        ...makeIO(['A', 'B', 'Op0', 'Op1'], ['Y'], 40, 80, 160, 0).nodes,
        { id: 'gand', kind: 'AND', x: 160, y: 20 },
        { id: 'gor', kind: 'OR', x: 160, y: 100 },
        { id: 'gxor', kind: 'XOR', x: 160, y: 180 },
        { id: 'gnot', kind: 'NOT', x: 160, y: 260 },
        { id: 'm0', kind: 'MUX', x: 280, y: 60 },
        { id: 'm1', kind: 'MUX', x: 280, y: 200 },
        { id: 'm2', kind: 'MUX', x: 400, y: 140 },
      ],
      wires: [
        { id: 'w1', fromNodeId: 'in-A', fromPinIndex: 0, toNodeId: 'gand', toPinIndex: 0, waypoints: [{ x: 120, y: 60 }, { x: 120, y: 40 }] },
        { id: 'w2', fromNodeId: 'in-B', fromPinIndex: 0, toNodeId: 'gand', toPinIndex: 1, waypoints: [{ x: 140, y: 140 }, { x: 140, y: 60 }] },
        { id: 'w3', fromNodeId: 'in-A', fromPinIndex: 0, toNodeId: 'gor', toPinIndex: 0, waypoints: [{ x: 120, y: 60 }, { x: 120, y: 120 }] },
        { id: 'w4', fromNodeId: 'in-B', fromPinIndex: 0, toNodeId: 'gor', toPinIndex: 1 },
        { id: 'w5', fromNodeId: 'in-A', fromPinIndex: 0, toNodeId: 'gxor', toPinIndex: 0, waypoints: [{ x: 120, y: 60 }, { x: 120, y: 200 }] },
        { id: 'w6', fromNodeId: 'in-B', fromPinIndex: 0, toNodeId: 'gxor', toPinIndex: 1, waypoints: [{ x: 140, y: 140 }, { x: 140, y: 220 }] },
        { id: 'w7', fromNodeId: 'in-A', fromPinIndex: 0, toNodeId: 'gnot', toPinIndex: 0, waypoints: [{ x: 120, y: 60 }, { x: 120, y: 280 }] },
        { id: 'w8', fromNodeId: 'gand', fromPinIndex: 0, toNodeId: 'm0', toPinIndex: 0, waypoints: [{ x: 250, y: 50 }, { x: 250, y: 80 }] },
        { id: 'w9', fromNodeId: 'gor', fromPinIndex: 0, toNodeId: 'm0', toPinIndex: 1, waypoints: [{ x: 250, y: 130 }, { x: 250, y: 100 }] },
        { id: 'w10', fromNodeId: 'in-Op0', fromPinIndex: 0, toNodeId: 'm0', toPinIndex: 2, waypoints: [{ x: 130, y: 220 }, { x: 130, y: 170 }, { x: 260, y: 170 }, { x: 260, y: 120 }] },
        { id: 'w11', fromNodeId: 'gxor', fromPinIndex: 0, toNodeId: 'm1', toPinIndex: 0, waypoints: [{ x: 250, y: 210 }, { x: 250, y: 220 }] },
        { id: 'w12', fromNodeId: 'gnot', fromPinIndex: 0, toNodeId: 'm1', toPinIndex: 1, waypoints: [{ x: 250, y: 280 }, { x: 250, y: 240 }] },
        { id: 'w13', fromNodeId: 'in-Op0', fromPinIndex: 0, toNodeId: 'm1', toPinIndex: 2, waypoints: [{ x: 130, y: 220 }, { x: 130, y: 170 }, { x: 260, y: 170 }, { x: 260, y: 260 }] },
        { id: 'w14', fromNodeId: 'm0', fromPinIndex: 0, toNodeId: 'm2', toPinIndex: 0, waypoints: [{ x: 380, y: 100 }, { x: 380, y: 160 }] },
        { id: 'w15', fromNodeId: 'm1', fromPinIndex: 0, toNodeId: 'm2', toPinIndex: 1, waypoints: [{ x: 380, y: 240 }, { x: 380, y: 180 }] },
        { id: 'w16', fromNodeId: 'in-Op1', fromPinIndex: 0, toNodeId: 'm2', toPinIndex: 2, waypoints: [{ x: 110, y: 300 }, { x: 110, y: 330 }, { x: 380, y: 330 }, { x: 380, y: 200 }] },
        { id: 'w17', fromNodeId: 'm2', fromPinIndex: 0, toNodeId: 'out-Y', toPinIndex: 0 },
      ],
    },
    hints: ['并行实例化四路运算单元：AND、OR、XOR 与 NOT(A)。', '第一级两颗 MUX 受 Op0 控制，分别选择 (AND/OR) 与 (XOR/NOT)。', '第二级 MUX 受 Op1 控制，输出最终运算结果 Y。'],
    expectedFn: ({ A, B, Op0, Op1 }) => {
      const op = Op1 * 2 + Op0;
      return { Y: (op === 0 ? A & B : op === 1 ? A | B : op === 2 ? A ^ B : A === 1 ? 0 : 1) as Bit };
    },
  },

  // === 第四篇：时序记忆与 CPU (1-15 ~ 1-20) ===
  {
    id: 'g15.bit_cell', code: '1-15', chapter: '时序逻辑与单周期微架构', title: '1 位锁存存储单元 (BIT)',
    objective: '写使能 Load=1 时在上升沿采样 In；Load=0 时保持 Q',
    inputNames: ['In', 'Load'], outputNames: ['Q'], toolbox: ['MUX', 'DFF'], optimalNandBudget: 12, unlocksChip: 'BIT_CELL', isSequential: true,
    sequenceTests: [
      { label: 'T0 复位态', inputs: { In: 1, Load: 0 }, expected: { Q: 0 } },
      { label: 'T1 采样 1', inputs: { In: 1, Load: 1 }, expected: { Q: 0 } },
      { label: 'T2 输出 1', inputs: { In: 0, Load: 0 }, expected: { Q: 1 } },
      { label: 'T3 保持 1', inputs: { In: 0, Load: 0 }, expected: { Q: 1 } },
      { label: 'T4 采样 0', inputs: { In: 0, Load: 1 }, expected: { Q: 1 } },
      { label: 'T5 输出 0', inputs: { In: 1, Load: 0 }, expected: { Q: 0 } },
    ],
    initialCircuit: makeIO(['In', 'Load'], ['Q'], 120, 80, 140, 0),
    solutionCircuit: {
      nodes: [...makeIO(['In', 'Load'], ['Q'], 120, 80, 140, 0).nodes, { id: 'm1', kind: 'MUX', x: 200, y: 120 }, { id: 'd1', kind: 'DFF', x: 360, y: 130 }],
      wires: [
        { id: 'w1', fromNodeId: 'd1', fromPinIndex: 0, toNodeId: 'm1', toPinIndex: 0, waypoints: [{ x: 460, y: 160 }, { x: 460, y: 70 }, { x: 180, y: 70 }, { x: 180, y: 140 }] },
        { id: 'w2', fromNodeId: 'in-In', fromPinIndex: 0, toNodeId: 'm1', toPinIndex: 1, waypoints: [{ x: 160, y: 140 }, { x: 160, y: 160 }] },
        { id: 'w3', fromNodeId: 'in-Load', fromPinIndex: 0, toNodeId: 'm1', toPinIndex: 2, waypoints: [{ x: 160, y: 220 }, { x: 160, y: 180 }] },
        { id: 'w4', fromNodeId: 'm1', fromPinIndex: 0, toNodeId: 'd1', toPinIndex: 0 },
        { id: 'w5', fromNodeId: 'd1', fromPinIndex: 0, toNodeId: 'out-Q', toPinIndex: 0 },
      ],
    },
    hints: ['建立同步反馈通路：DFF.Q 反馈至 MUX.A 端口。', 'MUX.B 接数据输入 In，选择端 MUX.S 接写使能 Load。', 'MUX.Y 连接 DFF.D，DFF.Q 引出至输出 Q。'],
    expectedFn: () => ({ Q: 0 }),
  },
  {
    id: 'g16.reg2', code: '1-16', chapter: '时序逻辑与单周期微架构', title: '2 位同步寄存器 (REG2)',
    objective: 'Load=1 时于时钟上升沿同步锁存 (D0, D1)；否则保持',
    inputNames: ['D0', 'D1', 'Load'], outputNames: ['Q0', 'Q1'], toolbox: ['BIT_CELL'], optimalNandBudget: 24, unlocksChip: 'REG2', isSequential: true,
    sequenceTests: [
      { label: 'T0 复位态', inputs: { D0: 1, D1: 1, Load: 0 }, expected: { Q0: 0, Q1: 0 } },
      { label: 'T1 写入 01b', inputs: { D0: 1, D1: 0, Load: 1 }, expected: { Q0: 0, Q1: 0 } },
      { label: 'T2 保持 01b', inputs: { D0: 0, D1: 1, Load: 0 }, expected: { Q0: 1, Q1: 0 } },
      { label: 'T3 写入 10b', inputs: { D0: 0, D1: 1, Load: 1 }, expected: { Q0: 1, Q1: 0 } },
      { label: 'T4 保持 10b', inputs: { D0: 1, D1: 1, Load: 0 }, expected: { Q0: 0, Q1: 1 } },
    ],
    initialCircuit: makeIO(['D0', 'D1', 'Load'], ['Q0', 'Q1'], 60, 100, 100, 120),
    solutionCircuit: {
      nodes: [...makeIO(['D0', 'D1', 'Load'], ['Q0', 'Q1'], 60, 100, 100, 120).nodes, { id: 'b0', kind: 'BIT_CELL', x: 240, y: 80 }, { id: 'b1', kind: 'BIT_CELL', x: 240, y: 200 }],
      wires: [
        { id: 'w1', fromNodeId: 'in-D0', fromPinIndex: 0, toNodeId: 'b0', toPinIndex: 0, waypoints: [{ x: 180, y: 80 }, { x: 180, y: 100 }] },
        { id: 'w2', fromNodeId: 'in-Load', fromPinIndex: 0, toNodeId: 'b0', toPinIndex: 1, waypoints: [{ x: 160, y: 280 }, { x: 160, y: 120 }] },
        { id: 'w3', fromNodeId: 'in-D1', fromPinIndex: 0, toNodeId: 'b1', toPinIndex: 0, waypoints: [{ x: 180, y: 180 }, { x: 180, y: 220 }] },
        { id: 'w4', fromNodeId: 'in-Load', fromPinIndex: 0, toNodeId: 'b1', toPinIndex: 1, waypoints: [{ x: 160, y: 280 }, { x: 160, y: 240 }] },
        { id: 'w5', fromNodeId: 'b0', fromPinIndex: 0, toNodeId: 'out-Q0', toPinIndex: 0 },
        { id: 'w6', fromNodeId: 'b1', fromPinIndex: 0, toNodeId: 'out-Q1', toPinIndex: 0 },
      ],
    },
    hints: ['并联实例化两个 BIT 存储单元。', '分别接入数据位 D0→BIT0.In、D1→BIT1.In。', '将公共写使能信号 Load 并联接入两单元的 Load 端。'],
    expectedFn: () => ({ Q0: 0, Q1: 0 }),
  },
  {
    id: 'g17.inc2', code: '1-17', chapter: '时序逻辑与单周期微架构', title: '2 位模 4 递增器 (INC2)',
    objective: '计算 (A1A0 + 1) mod 4（00→01→10→11→00）',
    inputNames: ['A0', 'A1'], outputNames: ['Y0', 'Y1'], toolbox: ['NOT', 'XOR', 'HALF_ADDER'], optimalNandBudget: 5, unlocksChip: 'INC2',
    initialCircuit: makeIO(['A0', 'A1'], ['Y0', 'Y1'], 100, 120, 100, 120),
    solutionCircuit: {
      nodes: [...makeIO(['A0', 'A1'], ['Y0', 'Y1'], 100, 120, 100, 120).nodes, { id: 'n0', kind: 'NOT', x: 260, y: 100 }, { id: 'x1', kind: 'XOR', x: 260, y: 200 }],
      wires: [
        { id: 'w1', fromNodeId: 'in-A0', fromPinIndex: 0, toNodeId: 'n0', toPinIndex: 0 },
        { id: 'w2', fromNodeId: 'n0', fromPinIndex: 0, toNodeId: 'out-Y0', toPinIndex: 0 },
        { id: 'w3', fromNodeId: 'in-A0', fromPinIndex: 0, toNodeId: 'x1', toPinIndex: 0, waypoints: [{ x: 180, y: 120 }, { x: 180, y: 220 }] },
        { id: 'w4', fromNodeId: 'in-A1', fromPinIndex: 0, toNodeId: 'x1', toPinIndex: 1 },
        { id: 'w5', fromNodeId: 'x1', fromPinIndex: 0, toNodeId: 'out-Y1', toPinIndex: 0 },
      ],
    },
    hints: ['最低位加 1 等价于逻辑取反：Y0 = ¬A0。', '高位仅在低位产生进位（A0=1）时翻转：Y1 = A0 ⊕ A1。', '总门开销：1 NOT + 1 XOR = 5 NAND。'],
    expectedFn: ({ A0, A1 }) => { const n = (A0 + A1 * 2 + 1) & 3; return { Y0: (n & 1) as Bit, Y1: ((n >> 1) & 1) as Bit }; },
  },
  {
    id: 'g18.pc2', code: '1-18', chapter: '时序逻辑与单周期微架构', title: '2 位程序计数器 (PC2)',
    objective: 'Run=1 时每时钟周期自增（模 4）；Run=0 时保持地址',
    inputNames: ['Run'], outputNames: ['Q0', 'Q1'], toolbox: ['REG2', 'INC2'], optimalNandBudget: 29, unlocksChip: 'PC2', isSequential: true,
    sequenceTests: [
      { label: 'T0 地址 0', inputs: { Run: 1 }, expected: { Q0: 0, Q1: 0 } },
      { label: 'T1 地址 1', inputs: { Run: 1 }, expected: { Q0: 1, Q1: 0 } },
      { label: 'T2 暂停于 2', inputs: { Run: 0 }, expected: { Q0: 0, Q1: 1 } },
      { label: 'T3 保持 2', inputs: { Run: 1 }, expected: { Q0: 0, Q1: 1 } },
      { label: 'T4 地址 3', inputs: { Run: 1 }, expected: { Q0: 1, Q1: 1 } },
      { label: 'T5 溢出回 0', inputs: { Run: 1 }, expected: { Q0: 0, Q1: 0 } },
    ],
    initialCircuit: makeIO(['Run'], ['Q0', 'Q1'], 160, 0, 100, 120),
    solutionCircuit: {
      nodes: [...makeIO(['Run'], ['Q0', 'Q1'], 160, 0, 100, 120).nodes, { id: 'r1', kind: 'REG2', x: 180, y: 120 }, { id: 'inc', kind: 'INC2', x: 340, y: 180 }],
      wires: [
        { id: 'w1', fromNodeId: 'in-Run', fromPinIndex: 0, toNodeId: 'r1', toPinIndex: 2 },
        { id: 'w2', fromNodeId: 'r1', fromPinIndex: 0, toNodeId: 'out-Q0', toPinIndex: 0, waypoints: [{ x: 300, y: 140 }, { x: 300, y: 120 }] },
        { id: 'w3', fromNodeId: 'r1', fromPinIndex: 1, toNodeId: 'out-Q1', toPinIndex: 0, waypoints: [{ x: 320, y: 180 }, { x: 320, y: 240 }] },
        { id: 'w4', fromNodeId: 'r1', fromPinIndex: 0, toNodeId: 'inc', toPinIndex: 0, waypoints: [{ x: 300, y: 140 }, { x: 300, y: 200 }] },
        { id: 'w5', fromNodeId: 'r1', fromPinIndex: 1, toNodeId: 'inc', toPinIndex: 1, waypoints: [{ x: 320, y: 180 }, { x: 320, y: 220 }] },
        { id: 'w6', fromNodeId: 'inc', fromPinIndex: 0, toNodeId: 'r1', toPinIndex: 0, waypoints: [{ x: 460, y: 200 }, { x: 460, y: 60 }, { x: 150, y: 60 }, { x: 150, y: 140 }] },
        { id: 'w7', fromNodeId: 'inc', fromPinIndex: 1, toNodeId: 'r1', toPinIndex: 1, waypoints: [{ x: 480, y: 220 }, { x: 480, y: 80 }, { x: 130, y: 80 }, { x: 130, y: 160 }] },
      ],
    },
    hints: ['计数使能 Run 接入 REG2.Load。', 'REG2 输出 (Q0, Q1) 同时连至输出端口与 INC2 输入端。', '将 INC2 输出 (Y0, Y1) 反馈至 REG2(D0, D1) 构成同步自增环路。'],
    expectedFn: () => ({ Q0: 0, Q1: 0 }),
  },
  {
    id: 'g19.fetch', code: '1-19', chapter: '时序逻辑与单周期微架构', title: '指令取指单元 (IFU)',
    objective: '级联 PC2 与 ROM4，按时钟周期顺序输出指令字段 (Op0, Op1, D)',
    inputNames: ['Run'], outputNames: ['Op0', 'Op1', 'D'], toolbox: ['PC2', 'ROM4'], optimalNandBudget: 29, isSequential: true,
    sequenceTests: [
      { label: 'T0 PC=0', inputs: { Run: 1 }, expected: { Op0: 0, Op1: 0, D: 1 } },
      { label: 'T1 PC=1', inputs: { Run: 1 }, expected: { Op0: 1, Op1: 0, D: 1 } },
      { label: 'T2 PC=2', inputs: { Run: 1 }, expected: { Op0: 0, Op1: 1, D: 1 } },
      { label: 'T3 PC=3', inputs: { Run: 1 }, expected: { Op0: 1, Op1: 1, D: 0 } },
      { label: 'T4 PC=0', inputs: { Run: 1 }, expected: { Op0: 0, Op1: 0, D: 1 } },
    ],
    initialCircuit: makeIO(['Run'], ['Op0', 'Op1', 'D'], 160, 0, 80, 80),
    solutionCircuit: {
      nodes: [...makeIO(['Run'], ['Op0', 'Op1', 'D'], 160, 0, 80, 80).nodes, { id: 'pc', kind: 'PC2', x: 160, y: 150 }, { id: 'rom', kind: 'ROM4', x: 320, y: 140 }],
      wires: [
        { id: 'w1', fromNodeId: 'in-Run', fromPinIndex: 0, toNodeId: 'pc', toPinIndex: 0 },
        { id: 'w2', fromNodeId: 'pc', fromPinIndex: 0, toNodeId: 'rom', toPinIndex: 0, waypoints: [{ x: 290, y: 170 }, { x: 290, y: 160 }] },
        { id: 'w3', fromNodeId: 'pc', fromPinIndex: 1, toNodeId: 'rom', toPinIndex: 1, waypoints: [{ x: 290, y: 190 }, { x: 290, y: 200 }] },
        { id: 'w4', fromNodeId: 'rom', fromPinIndex: 0, toNodeId: 'out-Op0', toPinIndex: 0 },
        { id: 'w5', fromNodeId: 'rom', fromPinIndex: 1, toNodeId: 'out-Op1', toPinIndex: 0 },
        { id: 'w6', fromNodeId: 'rom', fromPinIndex: 2, toNodeId: 'out-D', toPinIndex: 0 },
      ],
    },
    hints: ['计数使能 Run 接入 PC2.Run。', 'PC2 地址总线 (Q0, Q1) 接入指令存储器 ROM4(A0, A1)。', '将 ROM4 指令字段输出直接连接至 Op0、Op1 与立即数端 D。'],
    expectedFn: () => ({ Op0: 0, Op1: 0, D: 0 }),
  },
  {
    id: 'g20.cpu_core', code: '1-20', chapter: '时序逻辑与单周期微架构', title: '单周期微处理器核心 (CPU Core)',
    objective: '互连取指、译码、ALU 与累加器，顺序执行 AND → OR → XOR → NOT',
    inputNames: ['Run'], outputNames: ['Acc', 'Op0', 'Op1'], toolbox: ['PC2', 'ROM4', 'ALU4', 'BIT_CELL'], optimalNandBudget: 75, isSequential: true,
    sequenceTests: [
      { label: 'T0 AND 0·1→0', inputs: { Run: 1 }, expected: { Acc: 0, Op0: 0, Op1: 0 } },
      { label: 'T1 OR  0+1→1', inputs: { Run: 1 }, expected: { Acc: 0, Op0: 1, Op1: 0 } },
      { label: 'T2 XOR 1⊕1→0', inputs: { Run: 1 }, expected: { Acc: 1, Op0: 0, Op1: 1 } },
      { label: 'T3 NOT ¬0→1',  inputs: { Run: 1 }, expected: { Acc: 0, Op0: 1, Op1: 1 } },
      { label: 'T4 写回 Acc=1', inputs: { Run: 1 }, expected: { Acc: 1, Op0: 0, Op1: 0 } },
    ],
    initialCircuit: makeIO(['Run'], ['Acc', 'Op0', 'Op1'], 180, 0, 80, 80),
    solutionCircuit: {
      nodes: [
        ...makeIO(['Run'], ['Acc', 'Op0', 'Op1'], 180, 0, 80, 80).nodes,
        { id: 'pc', kind: 'PC2', x: 120, y: 120 },
        { id: 'rom', kind: 'ROM4', x: 240, y: 110 },
        { id: 'alu', kind: 'ALU4', x: 370, y: 80 },
        { id: 'acc', kind: 'BIT_CELL', x: 370, y: 220 },
      ],
      wires: [
        { id: 'w1', fromNodeId: 'in-Run', fromPinIndex: 0, toNodeId: 'pc', toPinIndex: 0, waypoints: [{ x: 110, y: 200 }, { x: 110, y: 150 }] },
        { id: 'w2', fromNodeId: 'in-Run', fromPinIndex: 0, toNodeId: 'acc', toPinIndex: 1, waypoints: [{ x: 110, y: 200 }, { x: 110, y: 260 }] },
        { id: 'w3', fromNodeId: 'pc', fromPinIndex: 0, toNodeId: 'rom', toPinIndex: 0, waypoints: [{ x: 230, y: 140 }, { x: 230, y: 130 }] },
        { id: 'w4', fromNodeId: 'pc', fromPinIndex: 1, toNodeId: 'rom', toPinIndex: 1, waypoints: [{ x: 230, y: 160 }, { x: 230, y: 170 }] },
        { id: 'w5', fromNodeId: 'rom', fromPinIndex: 2, toNodeId: 'alu', toPinIndex: 1, waypoints: [{ x: 350, y: 170 }, { x: 350, y: 120 }] },
        { id: 'w6', fromNodeId: 'rom', fromPinIndex: 0, toNodeId: 'alu', toPinIndex: 2, waypoints: [{ x: 345, y: 130 }, { x: 345, y: 140 }] },
        { id: 'w7', fromNodeId: 'rom', fromPinIndex: 1, toNodeId: 'alu', toPinIndex: 3, waypoints: [{ x: 353, y: 150 }, { x: 353, y: 160 }] },
        { id: 'w8', fromNodeId: 'acc', fromPinIndex: 0, toNodeId: 'alu', toPinIndex: 0, waypoints: [{ x: 480, y: 250 }, { x: 480, y: 50 }, { x: 350, y: 50 }, { x: 350, y: 100 }] },
        { id: 'w9', fromNodeId: 'alu', fromPinIndex: 0, toNodeId: 'acc', toPinIndex: 0, waypoints: [{ x: 490, y: 130 }, { x: 490, y: 200 }, { x: 363, y: 200 }, { x: 363, y: 240 }] },
        { id: 'w10', fromNodeId: 'acc', fromPinIndex: 0, toNodeId: 'out-Acc', toPinIndex: 0, waypoints: [{ x: 480, y: 250 }, { x: 480, y: 100 }] },
        { id: 'w11', fromNodeId: 'rom', fromPinIndex: 0, toNodeId: 'out-Op0', toPinIndex: 0, waypoints: [{ x: 345, y: 130 }, { x: 345, y: 190 }, { x: 495, y: 190 }, { x: 495, y: 180 }] },
        { id: 'w12', fromNodeId: 'rom', fromPinIndex: 1, toNodeId: 'out-Op1', toPinIndex: 0, waypoints: [{ x: 353, y: 150 }, { x: 353, y: 310 }, { x: 490, y: 310 }, { x: 490, y: 260 }] },
      ],
    },
    hints: ['取指通路：Run→PC2.Run，PC2(Q0, Q1)→ROM4(A0, A1)。', '执行通路：ROM4(D, Op0, Op1)→ALU4(B, Op0, Op1)，累加器 BIT.Q→ALU4.A。', '写回通路：ALU4.Y→BIT.In，Run→BIT.Load，BIT.Q→输出端口 Acc。'],
    expectedFn: () => ({ Acc: 0, Op0: 0, Op1: 0 }),
  },
];

export const SANDBOX_LEVEL: GateLevelSpec = {
  id: 'sandbox',
  code: 'EDA',
  chapter: '自由工作台',
  title: '自由原理图工作台',
  objective: '全单元库无限制实例化 · 手动正交布线 · 时钟边沿激励',
  inputNames: ['A', 'B', 'C'],
  outputNames: ['X', 'Y'],
  toolbox: ['NAND', 'NOT', 'AND', 'OR', 'NOR', 'XOR', 'XNOR', 'MUX', 'DMUX', 'DEC2', 'HALF_ADDER', 'FULL_ADDER', 'ADD2', 'ALU4', 'DFF', 'BIT_CELL', 'REG2', 'INC2', 'PC2', 'ROM4'],
  optimalNandBudget: 999,
  isSequential: true,
  isSandbox: true,
  initialCircuit: makeIO(['A', 'B', 'C'], ['X', 'Y'], 60, 100, 100, 120),
  solutionCircuit: makeIO(['A', 'B', 'C'], ['X', 'Y'], 60, 100, 100, 120),
  hints: ['单击输出端口发起正交布线', '布线中单击空白网格可添加 90° 折点', '单击已有导线可删除连线'],
  expectedFn: () => ({ X: 0, Y: 0 }),
};
