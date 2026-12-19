// REAL runnable Tiny-16 CPU simulator with Assembler, 8x16-bit Regs, Flags, 256W Data RAM & 16x16 Memory-Mapped Framebuffer!

export interface Tiny16Inst {
  pc: number;
  raw: string;
  op: string;
  rd: number;
  rs1: number;
  rs2: number;
  imm: number;
  binary: string;
}

export interface Tiny16ProgramPreset {
  id: string;
  name: string;
  desc: string;
  source: string;
  watchAddr?: number;
}

export const TINY16_PROGRAMS: Tiny16ProgramPreset[] = [
  {
    id: 'sum10',
    name: '程序 1：累加 1+2+…+10 = 55',
    desc: '经典循环 + 条件分支 + 写入内存 0x0010，亲眼看 PC、R1、Flags 逐拍变化！',
    source: `; 累加 1..10 存入 R1 与 RAM[0x0010]
LDI R1, 0
LDI R2, 1
LDI R3, 11
LDI R4, 1
LDI R5, 16
LOOP:
ADD R1, R1, R2
ADD R2, R2, R4
BLT R2, R3, LOOP
ST R1, R5
HALT`,
    watchAddr: 16,
  },
  {
    id: 'vram-draw',
    name: '程序 2：向显存 0x0100 写像素画彩色斜线！',
    desc: '用 LUI R3, 1 把 R3 指向 16×16 显存基址 0x0100，每执行一次 ST 屏幕上立刻亮起一颗彩色像素！',
    source: `; 显存基址 = 0x0100 (16x16 像素)
LUI R3, 1
LDI R1, 17
LDI R2, 1
LDI R4, 1
LDI R5, 16
LDI R6, 0
DRAW:
ST R2, R3
ADD R3, R3, R1
ADD R2, R2, R4
ADD R6, R6, R4
BLT R6, R5, DRAW
HALT`,
  },
  {
    id: 'vmac4',
    name: '程序 3：4 路 VMAC4 向量点积（图形/AI 桥）',
    desc: '提前在 RAM[0..3]=[2,3,4,5]、RAM[4..7]=[1,2,3,4] 放好两向量，1 条 VMAC4 直接算出 40！',
    source: `; 向量点积：2*1 + 3*2 + 4*3 + 5*4 = 40
LDI R1, 0
LDI R2, 4
VMAC4 R3, R1, R2
LDI R5, 16
ST R3, R5
HALT`,
    watchAddr: 16,
  },
];

const OP_CODES: Record<string, number> = {
  HALT: 0x0,
  ADD: 0x1,
  SUB: 0x2,
  AND: 0x3,
  OR: 0x4,
  XOR: 0x5,
  LDI: 0x6,
  LUI: 0x7,
  LD: 0x8,
  ST: 0x9,
  BLT: 0xa,
  BEQ: 0xb,
  JMP: 0xc,
  VMAC4: 0xd,
};

const parseReg = (tok = 'R0'): number => {
  const n = parseInt(tok.replace(/[^0-9]/g, ''), 10);
  return Number.isFinite(n) ? Math.max(0, Math.min(7, n)) : 0;
};

export function assembleProgram(source: string): {
  program: Tiny16Inst[];
  symbols: Record<string, number>;
  error?: string;
} {
  const rawLines = source.split('\n').map((s) => s.trim()).filter((s) => s && !s.startsWith(';'));
  const symbols: Record<string, number> = {};
  let pc = 0;

  for (const line of rawLines) {
    if (line.endsWith(':')) {
      symbols[line.slice(0, -1).trim()] = pc;
    } else {
      pc++;
    }
  }

  const program: Tiny16Inst[] = [];
  pc = 0;
  for (const line of rawLines) {
    if (line.endsWith(':')) continue;
    const parts = line.replace(/,/g, ' ').split(/\s+/);
    const op = parts[0].toUpperCase();
    const code = OP_CODES[op];
    if (code === undefined) {
      return { program: [], symbols, error: `第 ${pc + 1} 行未知指令：${op}` };
    }

    let rd = 0;
    let rs1 = 0;
    let rs2 = 0;
    let imm = 0;

    if (op === 'HALT') {
      // keep zeros
    } else if (op === 'LDI' || op === 'LUI') {
      rd = parseReg(parts[1]);
      imm = Math.max(0, Math.min(255, parseInt(parts[2] ?? '0', 10) || 0));
    } else if (op === 'LD' || op === 'ST') {
      rd = parseReg(parts[1]);
      rs1 = parseReg(parts[2]);
    } else if (op === 'JMP') {
      imm = symbols[parts[1]] ?? (parseInt(parts[1] ?? '0', 10) || 0);
    } else if (op === 'BLT' || op === 'BEQ') {
      rs1 = parseReg(parts[1]);
      rs2 = parseReg(parts[2]);
      imm = symbols[parts[3]] ?? (parseInt(parts[3] ?? '0', 10) || 0);
    } else {
      rd = parseReg(parts[1]);
      rs1 = parseReg(parts[2]);
      rs2 = parseReg(parts[3]);
    }

    const opBin = code.toString(2).padStart(4, '0');
    const binary =
      op === 'LDI' || op === 'LUI'
        ? `${opBin}${rd.toString(2).padStart(3, '0')}0${imm.toString(2).padStart(8, '0')}`
        : op === 'JMP'
          ? `${opBin}${imm.toString(2).padStart(12, '0')}`
          : `${opBin}${rd.toString(2).padStart(3, '0')}${rs1.toString(2).padStart(3, '0')}${rs2.toString(2).padStart(3, '0')}000`;

    program.push({ pc, raw: line, op, rd, rs1, rs2, imm, binary });
    pc++;
  }

  return { program, symbols };
}

export interface Tiny16State {
  pc: number;
  cycles: number;
  halted: boolean;
  regs: number[]; // 8 x 16-bit (R0 hardwired 0!)
  ram: number[];  // 512 words: 0x000-0x0FF data, 0x100-0x1FF VRAM (16x16)
  flagZ: boolean;
  flagN: boolean;
  lastInst: Tiny16Inst | null;
  lastWrittenReg: number | null;
  lastWrittenAddr: number | null;
  lastNote: string;
  stage: 'IDLE' | 'IF' | 'EX' | 'MEM' | 'WB' | 'HALT';
}

export function createInitialTiny16State(): Tiny16State {
  const ram = Array(512).fill(0);
  // Seed two sample vectors at 0x0000..0x0007 for VMAC4 demo
  ram[0] = 2; ram[1] = 3; ram[2] = 4; ram[3] = 5;
  ram[4] = 1; ram[5] = 2; ram[6] = 3; ram[7] = 4;
  return {
    pc: 0,
    cycles: 0,
    halted: false,
    regs: Array(8).fill(0),
    ram,
    flagZ: false,
    flagN: false,
    lastInst: null,
    lastWrittenReg: null,
    lastWrittenAddr: null,
    lastNote: '就绪：点击「单步 1 周期」开始取指 → 译码 → 执行！',
    stage: 'IDLE',
  };
}

export function stepTiny16(state: Tiny16State, program: Tiny16Inst[]): Tiny16State {
  if (state.halted || state.pc < 0 || state.pc >= program.length) {
    return { ...state, halted: true, stage: 'HALT', lastNote: '已停机（HALT）。' };
  }
  const inst = program[state.pc];
  const regs = [...state.regs];
  const ram = [...state.ram];
  let pc = state.pc + 1;
  let halted = false;
  let flagZ = state.flagZ;
  let flagN = state.flagN;
  let lastWrittenReg: number | null = null;
  let lastWrittenAddr: number | null = null;
  let lastNote = '';
  let stage: Tiny16State['stage'] = 'WB';

  const setReg = (idx: number, val: number) => {
    if (idx === 0) return; // R0 hardwired to 0
    regs[idx] = val & 0xffff;
    lastWrittenReg = idx;
  };
  const signed16 = (v: number) => (v & 0x8000 ? (v & 0xffff) - 0x10000 : v & 0xffff);

  switch (inst.op) {
    case 'HALT':
      halted = true;
      pc = state.pc;
      stage = 'HALT';
      lastNote = '执行 HALT：停机，程序运行完毕！';
      break;
    case 'LDI':
      setReg(inst.rd, inst.imm);
      lastNote = `装载立即数 R${inst.rd} ← ${inst.imm}`;
      break;
    case 'LUI':
      setReg(inst.rd, (inst.imm & 0xff) << 8);
      lastNote = `装载高字节 R${inst.rd} ← 0x${((inst.imm & 0xff) << 8).toString(16).toUpperCase().padStart(4, '0')}`;
      break;
    case 'ADD':
      setReg(inst.rd, regs[inst.rs1] + regs[inst.rs2]);
      flagZ = regs[inst.rd] === 0;
      flagN = (regs[inst.rd] & 0x8000) !== 0;
      stage = 'EX';
      lastNote = `ALU 加法：R${inst.rd} ← ${regs[inst.rs1]} + ${regs[inst.rs2]} = ${regs[inst.rd]}`;
      break;
    case 'SUB':
      setReg(inst.rd, regs[inst.rs1] - regs[inst.rs2]);
      flagZ = regs[inst.rd] === 0;
      flagN = (regs[inst.rd] & 0x8000) !== 0;
      stage = 'EX';
      lastNote = `ALU 减法：R${inst.rd} ← ${regs[inst.rs1]} - ${regs[inst.rs2]} = ${regs[inst.rd]}`;
      break;
    case 'AND':
      setReg(inst.rd, regs[inst.rs1] & regs[inst.rs2]);
      flagZ = regs[inst.rd] === 0;
      lastNote = `按位与：R${inst.rd} ← ${regs[inst.rd]}`;
      break;
    case 'OR':
      setReg(inst.rd, regs[inst.rs1] | regs[inst.rs2]);
      flagZ = regs[inst.rd] === 0;
      lastNote = `按位或：R${inst.rd} ← ${regs[inst.rd]}`;
      break;
    case 'XOR':
      setReg(inst.rd, regs[inst.rs1] ^ regs[inst.rs2]);
      flagZ = regs[inst.rd] === 0;
      lastNote = `按位异或：R${inst.rd} ← ${regs[inst.rd]}`;
      break;
    case 'LD': {
      const addr = regs[inst.rs1] & 0x1ff;
      setReg(inst.rd, ram[addr]);
      stage = 'MEM';
      lastNote = `读内存：R${inst.rd} ← RAM[0x${addr.toString(16).toUpperCase().padStart(4, '0')}] (${ram[addr]})`;
      break;
    }
    case 'ST': {
      const addr = regs[inst.rs1] & 0x1ff;
      ram[addr] = regs[inst.rd];
      lastWrittenAddr = addr;
      stage = 'MEM';
      lastNote = addr >= 0x100
        ? `✨ 写显存 VRAM[0x${addr.toString(16).toUpperCase()}] ← 色号 ${regs[inst.rd]} (坐标 ${addr & 15}, ${(addr - 0x100) >> 4})!`
        : `写内存：RAM[0x${addr.toString(16).toUpperCase().padStart(4, '0')}] ← ${regs[inst.rd]}`;
      break;
    }
    case 'BLT': {
      const a = signed16(regs[inst.rs1]);
      const b = signed16(regs[inst.rs2]);
      flagN = a < b;
      flagZ = a === b;
      if (a < b) {
        pc = inst.imm;
        lastNote = `分支跳转成立：${a} < ${b} → PC 跳回 ${pc}`;
      } else {
        lastNote = `分支未跳转：${a} ≥ ${b} → PC 继续 ${pc}`;
      }
      stage = 'IF';
      break;
    }
    case 'BEQ': {
      const eq = regs[inst.rs1] === regs[inst.rs2];
      flagZ = eq;
      if (eq) {
        pc = inst.imm;
        lastNote = `相等跳转成立 → PC=${pc}`;
      } else {
        lastNote = `不等不跳转 → PC=${pc}`;
      }
      stage = 'IF';
      break;
    }
    case 'JMP':
      pc = inst.imm;
      stage = 'IF';
      lastNote = `无条件跳转 → PC=${pc}`;
      break;
    case 'VMAC4': {
      const baseA = regs[inst.rs1] & 0x1ff;
      const baseB = regs[inst.rs2] & 0x1ff;
      let acc = 0;
      const terms: string[] = [];
      for (let k = 0; k < 4; k++) {
        const va = ram[baseA + k] ?? 0;
        const vb = ram[baseB + k] ?? 0;
        acc += va * vb;
        terms.push(`${va}×${vb}`);
      }
      setReg(inst.rd, acc);
      stage = 'EX';
      lastNote = `🚀 4 路并行 VMAC4：${terms.join(' + ')} = ${acc} → R${inst.rd}`;
      break;
    }
  }

  regs[0] = 0; // enforce R0 invariant
  return {
    pc,
    cycles: state.cycles + 1,
    halted,
    regs,
    ram,
    flagZ,
    flagN,
    lastInst: inst,
    lastWrittenReg,
    lastWrittenAddr,
    lastNote,
    stage,
  };
}
