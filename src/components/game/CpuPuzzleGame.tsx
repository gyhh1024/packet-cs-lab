import { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, Play, RotateCcw, StepForward, AlertCircle } from 'lucide-react';
import { assembleProgram, createInitialTiny16State, stepTiny16, type Tiny16State } from '../../core/co/tiny16';

export interface CpuLevelSpec {
  id: string;
  code: string;
  title: string;
  objective: string;
  starterCode: string;
  solutionCode: string;
  check: (st: Tiny16State) => { passed: boolean; message: string };
}

export const CPU_LEVELS: CpuLevelSpec[] = [
  {
    id: 'c01.add',
    code: '2-1',
    title: '寄存器算术运算 (ADD)',
    objective: '编写指令计算 R1 = 7 + 15 = 22 并执行 HALT 停机',
    starterCode: 'LDI R2, 7\nLDI R3, 15\n; 在此处添加 ADD 指令\nHALT',
    solutionCode: 'LDI R2, 7\nLDI R3, 15\nADD R1, R2, R3\nHALT',
    check: (st) =>
      st.halted && st.regs[1] === 22
        ? { passed: true, message: 'R1 = 22 且已停机，验证通过' }
        : { passed: false, message: `当前 R1=${st.regs[1]}，期望停机时 R1=22` },
  },
  {
    id: 'c02.loop',
    code: '2-2',
    title: '条件分支累加循环 (BLT)',
    objective: '使用 BLT 循环累加 1 至 10，结果 55 写入 RAM[16]',
    starterCode: 'LDI R1, 0\nLDI R2, 1\nLDI R3, 11\nLDI R4, 1\nLDI R5, 16\nLOOP:\nADD R1, R1, R2\nADD R2, R2, R4\n; 在此处添加 BLT 跳转至 LOOP\nST R1, R5\nHALT',
    solutionCode: 'LDI R1, 0\nLDI R2, 1\nLDI R3, 11\nLDI R4, 1\nLDI R5, 16\nLOOP:\nADD R1, R1, R2\nADD R2, R2, R4\nBLT R2, R3, LOOP\nST R1, R5\nHALT',
    check: (st) =>
      st.halted && st.ram[16] === 55
        ? { passed: true, message: `RAM[16] = 55（耗时 ${st.cycles} 周期），验证通过` }
        : { passed: false, message: `当前 RAM[16]=${st.ram[16]}，期望 55` },
  },
  {
    id: 'c03.vram',
    code: '2-3',
    title: '内存映射显存写入 (MMIO)',
    objective: '向显存地址空间 0x0100..0x01FF 写入至少 8 个非零像素',
    starterCode: 'LUI R3, 1\nLDI R1, 17\nLDI R2, 1\nLDI R4, 1\nLDI R5, 8\nLDI R6, 0\nLOOP:\n; 在此处添加 ST R2, R3 写入像素\nADD R3, R3, R1\nADD R2, R2, R4\nADD R6, R6, R4\nBLT R6, R5, LOOP\nHALT',
    solutionCode: 'LUI R3, 1\nLDI R1, 17\nLDI R2, 1\nLDI R4, 1\nLDI R5, 8\nLDI R6, 0\nLOOP:\nST R2, R3\nADD R3, R3, R1\nADD R2, R2, R4\nADD R6, R6, R4\nBLT R6, R5, LOOP\nHALT',
    check: (st) => {
      const lit = st.ram.slice(256, 512).filter((v) => v !== 0).length;
      return st.halted && lit >= 8
        ? { passed: true, message: `显存已写入 ${lit} 个非零像素，验证通过` }
        : { passed: false, message: `当前非零像素为 ${lit}，期望 ≥ 8` };
    },
  },
  {
    id: 'c04.vmac4',
    code: '2-4',
    title: '向量乘累加指令 (VMAC4)',
    objective: '调用 VMAC4 计算 RAM[0..3]·RAM[4..7]，结果存入 R3 并停机',
    starterCode: 'LDI R1, 0\nLDI R2, 4\n; 在此处调用 VMAC4 指令\nHALT',
    solutionCode: 'LDI R1, 0\nLDI R2, 4\nVMAC4 R3, R1, R2\nHALT',
    check: (st) =>
      st.halted && st.regs[3] === 40
        ? { passed: true, message: `R3 = 40（耗时 ${st.cycles} 周期），验证通过` }
        : { passed: false, message: `当前 R3=${st.regs[3]}，期望 40` },
  },
];

const PAL = ['#0d1422', '#38bdf8', '#2dd4bf', '#34d399', '#a78bfa', '#f472b6', '#fb923c', '#fbbf24', '#f87171'];

interface Props {
  level: CpuLevelSpec;
  savedCode?: string;
  hasNext: boolean;
  onBack: () => void;
  onNext: () => void;
  onWin: (stars: 1 | 2 | 3) => void;
  onSaveCode: (code: string) => void;
}

export function CpuPuzzleGame({ level, savedCode, hasNext, onBack, onNext, onWin, onSaveCode }: Props) {
  const [code, setCode] = useState(savedCode ?? level.starterCode);
  const [cpu, setCpu] = useState<Tiny16State>(() => createInitialTiny16State());
  const [judge, setJudge] = useState<{ passed: boolean; message: string } | null>(null);

  const assembled = useMemo(() => assembleProgram(code), [code]);

  const runJudge = () => {
    if (assembled.error) {
      setJudge({ passed: false, message: assembled.error });
      return;
    }
    let st = createInitialTiny16State();
    while (!st.halted && st.cycles < 200) {
      st = stepTiny16(st, assembled.program);
    }
    setCpu(st);
    const res = level.check(st);
    setJudge(res);
    if (res.passed) onWin(3);
  };

  return (
    <div className="game-screen">
      <header className="game-topbar">
        <button type="button" className="icon-btn" onClick={onBack}><ArrowLeft size={20} /></button>
        <div className="game-title-block">
          <div className="game-level-name"><span className="game-code">{level.code}</span> {level.title}</div>
          <div className="game-goal-line">{level.objective}</div>
        </div>
        <button type="button" className="chip-link-btn" onClick={() => { setCode(level.solutionCode); onSaveCode(level.solutionCode); }}>
          参考代码
        </button>
      </header>

      <main className="game-scroll-area">
        <div className="cpu-game-grid">
          <div className="control-panel-card">
            <textarea
              className="note-textarea"
              rows={9}
              value={code}
              onChange={(e) => { setCode(e.target.value); onSaveCode(e.target.value); setJudge(null); }}
              style={{ fontFamily: 'ui-monospace, Menlo, monospace', fontSize: 13 }}
            />
            <div className="lab-action-row" style={{ marginTop: 8, marginBottom: 0 }}>
              <button type="button" className="game-run-btn" style={{ flex: 1 }} onClick={runJudge}>
                <Play size={15} fill="currentColor" /> 执行并校验
              </button>
              <button type="button" className="dock-btn" onClick={() => !assembled.error && setCpu((s) => stepTiny16(s, assembled.program))} title="单步执行">
                <StepForward size={16} />
              </button>
              <button type="button" className="dock-btn" onClick={() => { setCpu(createInitialTiny16State()); setJudge(null); }} title="系统复位">
                <RotateCcw size={16} />
              </button>
            </div>
          </div>

          <div className="control-panel-card">
            <div className="metrics-strip">
              <div className="metric-box"><span>PC</span><strong>{cpu.pc}</strong></div>
              <div className="metric-box"><span>Cycle</span><strong>{cpu.cycles}</strong></div>
              <div className="metric-box"><span>R1</span><strong>{cpu.regs[1]}</strong></div>
              <div className="metric-box"><span>R3</span><strong>{cpu.regs[3]}</strong></div>
            </div>
            <div className="pixel-fb" style={{ gridTemplateColumns: 'repeat(16, 1fr)', maxWidth: 196, margin: '8px auto 0' }}>
              {cpu.ram.slice(256, 512).map((c, i) => (
                <div key={i} className="pixel-cell" style={{ background: PAL[Math.abs(c) % PAL.length] }} />
              ))}
            </div>
          </div>
        </div>

        {judge ? (
          <div className={`game-toast ${judge.passed ? 'ok' : 'err'}`}>
            {judge.passed ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
            <span>{judge.message}</span>
            {judge.passed && hasNext ? (
              <button type="button" className="game-run-btn" style={{ marginLeft: 'auto', padding: '5px 10px' }} onClick={onNext}>
                下一实验 <ArrowRight size={14} />
              </button>
            ) : null}
          </div>
        ) : null}
      </main>
    </div>
  );
}
