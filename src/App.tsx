import { useMemo, useState } from 'react';
import {
  Cpu,
  FlaskConical,
  GitBranch,
  Layers,
  Package,
  Plus,
  RotateCcw,
  Sparkles,
  Star,
  Terminal,
  Trophy,
  Zap,
} from 'lucide-react';
import { GATE_LEVELS, SANDBOX_LEVEL, type GateLevelSpec } from './core/gates/levels';
import { CHIP_SPECS, type ChipKind } from './core/gates/engine';
import { CircuitGame } from './components/game/CircuitGame';
import { CPU_LEVELS, CpuPuzzleGame } from './components/game/CpuPuzzleGame';
import { useGameSave } from './components/game/GameStore';

type ActiveStage =
  | { kind: 'gate'; idx: number }
  | { kind: 'sandbox' }
  | { kind: 'cpu'; idx: number }
  | null;

const CHAPTER_META: {
  chapter: GateLevelSpec['chapter'];
  subtitle: string;
  accent: string;
  icon: typeof Zap;
}[] = [
  { chapter: '组合逻辑 · 基本门电路', subtitle: '功能完备集 NAND 推导 · 1-1 ~ 1-6', accent: '#38bdf8', icon: Zap },
  { chapter: '组合逻辑 · 选择与译码', subtitle: '多路选择、解复用与 2-4 译码器 · 1-7 ~ 1-9', accent: '#f472b6', icon: GitBranch },
  { chapter: '算术逻辑单元（ALU）', subtitle: 'HA / FA · 行波进位加法器 · 4 功能 ALU · 1-10 ~ 1-14', accent: '#facc15', icon: Plus },
  { chapter: '时序逻辑与单周期微架构', subtitle: '锁存单元 · 寄存器 · 程序计数器 · 取指与数据通路 · 1-15 ~ 1-20', accent: '#34d399', icon: Cpu },
];

const TOTAL_LEVELS = GATE_LEVELS.length + CPU_LEVELS.length;

export default function App() {
  const { save, recordWin, saveDraftCircuit, saveCode, resetAll } = useGameSave();
  const [active, setActive] = useState<ActiveStage>(null);

  const clearedCount = useMemo(() => {
    const ids = [...GATE_LEVELS.map((l) => l.id), ...CPU_LEVELS.map((l) => l.id)];
    return ids.filter((id) => (save.stars[id] ?? 0) > 0).length;
  }, [save.stars]);

  const totalStars = useMemo(
    () => Object.values(save.stars).reduce((s, n) => s + n, 0),
    [save.stars]
  );

  const unlockedChips = Object.keys(save.customBlueprints) as ChipKind[];

  if (active?.kind === 'sandbox') {
    return (
      <CircuitGame
        level={SANDBOX_LEVEL}
        customBlueprints={save.customBlueprints}
        hasNext={false}
        onBack={() => setActive(null)}
        onNext={() => setActive(null)}
        onWin={() => {}}
        onSaveDraft={() => {}}
      />
    );
  }

  if (active?.kind === 'gate') {
    const level = GATE_LEVELS[active.idx];
    return (
      <CircuitGame
        level={level}
        customBlueprints={save.customBlueprints}
        savedCircuit={save.savedCircuits[level.id]}
        bestStars={save.stars[level.id]}
        hasNext={active.idx < GATE_LEVELS.length - 1}
        onBack={() => setActive(null)}
        onNext={() => setActive({ kind: 'gate', idx: active.idx + 1 })}
        onWin={(stars, circuit) => recordWin(level.id, stars, level.unlocksChip, circuit)}
        onSaveDraft={(c) => saveDraftCircuit(level.id, c)}
      />
    );
  }

  if (active?.kind === 'cpu') {
    const level = CPU_LEVELS[active.idx];
    return (
      <CpuPuzzleGame
        level={level}
        savedCode={save.savedCode[level.id]}
        hasNext={active.idx < CPU_LEVELS.length - 1}
        onBack={() => setActive(null)}
        onNext={() => setActive({ kind: 'cpu', idx: active.idx + 1 })}
        onWin={(stars) => recordWin(level.id, stars)}
        onSaveCode={(code) => saveCode(level.id, code)}
      />
    );
  }

  const renderNode = (
    id: string,
    code: string,
    title: string,
    accent: string,
    onClick: () => void,
    chipTag?: string,
    isSeq?: boolean
  ) => {
    const st = save.stars[id] ?? 0;
    return (
      <button
        key={id}
        type="button"
        className={`map-node ${st > 0 ? 'cleared' : ''}`}
        style={{ borderColor: st > 0 ? accent : undefined }}
        onClick={onClick}
      >
        <div className="map-node-top">
          <span className="map-code" style={{ color: accent }}>
            {code}
            {isSeq ? ' ⏱' : ''}
          </span>
          <span className="star-mini">
            {[1, 2, 3].map((k) => (
              <Star
                key={k}
                size={11}
                fill={k <= st ? '#fbbf24' : 'none'}
                color={k <= st ? '#fbbf24' : '#334155'}
              />
            ))}
          </span>
        </div>
        <div className="map-node-title">{title}</div>
        {chipTag ? <div className="map-node-chip">封装 [{chipTag}]</div> : null}
      </button>
    );
  };

  return (
    <div className="map-shell">
      <header className="map-header">
        <div className="map-brand">
          <div className="brand-dot">
            <span>CO</span>
          </div>
          <div>
            <h1>数字逻辑与组成原理实验室</h1>
            <span className="meta-muted small">层次化电路综合 · 正交原理图布线 · 同步时序仿真</span>
          </div>
        </div>
        <div className="map-stats">
          <span className="stat-pill">
            <Trophy size={13} color="#fbbf24" /> {clearedCount}/{TOTAL_LEVELS}
          </span>
          <span className="stat-pill">
            <Star size={13} fill="#fbbf24" color="#fbbf24" /> {totalStars}
          </span>
          <button
            type="button"
            className="dock-btn"
            title="重置本地进度"
            onClick={() => window.confirm('确认清空全部实验星级与已封装子模块？') && resetAll()}
          >
            <RotateCcw size={15} />
          </button>
        </div>
      </header>

      <main className="map-body">
        {/* Unlocked Component Inventory Strip */}
        <div className="inventory-strip">
          <span className="inv-label">
            <Package size={14} /> 已综合元件库：
          </span>
          <span className="inv-chip base">NAND</span>
          {unlockedChips.length === 0 ? (
            <span className="meta-muted small">完成 1-1 可综合封装 NOT 单元，后续实验将直接调用其内部网表</span>
          ) : (
            unlockedChips.map((k) => (
              <span
                key={k}
                className="inv-chip"
                style={{ borderColor: CHIP_SPECS[k].color, color: CHIP_SPECS[k].color }}
              >
                {CHIP_SPECS[k].label}
              </span>
            ))
          )}
        </div>

        {/* Sandbox Launch Card */}
        <button
          type="button"
          className="sandbox-banner"
          onClick={() => setActive({ kind: 'sandbox' })}
        >
          <div className="sandbox-banner-icon">
            <FlaskConical size={22} />
          </div>
          <div className="sandbox-banner-text">
            <strong>自由原理图工作台 (Sandbox)</strong>
            <span>开放全部 20 类标准单元与时序器件 · 正交折点布线 · 单步时钟激励 (CLK ↑)</span>
          </div>
          <span className="sandbox-enter">打开 →</span>
        </button>

        {/* Stage 1: 4 Circuit Chapters (1-1 ~ 1-20) */}
        {CHAPTER_META.map(({ chapter, subtitle, accent, icon: Icon }) => {
          const items = GATE_LEVELS.map((lvl, idx) => ({ lvl, idx })).filter(
            ({ lvl }) => lvl.chapter === chapter
          );
          return (
            <section key={chapter} className="world-block">
              <div className="world-head" style={{ color: accent }}>
                <Icon size={17} />
                <h2>{chapter}</h2>
                <span className="chapter-sub">{subtitle}</span>
              </div>
              <div className="map-grid">
                {items.map(({ lvl, idx }) =>
                  renderNode(
                    lvl.id,
                    lvl.code,
                    lvl.title,
                    accent,
                    () => setActive({ kind: 'gate', idx }),
                    lvl.unlocksChip ? CHIP_SPECS[lvl.unlocksChip].label : undefined,
                    lvl.isSequential
                  )
                )}
              </div>
            </section>
          );
        })}

        {/* Stage 2: Tiny-16 Assembly Programming */}
        <section className="world-block">
          <div className="world-head" style={{ color: '#a78bfa' }}>
            <Terminal size={17} />
            <h2>指令集架构 · Tiny-16 汇编实验</h2>
            <span className="chapter-sub">16 位加载/存储指令集程序验证 · 2-1 ~ 2-4</span>
          </div>
          <div className="map-grid">
            {CPU_LEVELS.map((lvl, idx) =>
              renderNode(lvl.id, lvl.code, lvl.title, '#a78bfa', () => setActive({ kind: 'cpu', idx }))
            )}
          </div>
        </section>

        <div className="map-legend">
          <span>
            <Layers size={13} /> IEEE/ANSI 逻辑符号与正交布线
          </span>
          <span>
            <Sparkles size={13} /> 工具栏支持查看子模块内部网表
          </span>
          <span>
            <Cpu size={13} /> 本地离线仿真 · 进度自动持久化
          </span>
        </div>
      </main>
    </div>
  );
}
