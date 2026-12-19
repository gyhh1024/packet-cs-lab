import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  Eye,
  Lightbulb,
  Maximize2,
  Play,
  RotateCcw,
  Search,
  Sparkles,
  Star,
  Table2,
  Trash2,
  Undo2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  CHIP_SPECS,
  emptyMemory,
  evaluateCircuit,
  getPinPosition,
  verifyCircuit,
  verifySequence,
  type Bit,
  type ChipKind,
  type CircuitMemory,
  type CircuitNode,
  type CircuitState,
  type CircuitWire,
  type CustomBlueprintMap,
  type VerifyResult,
  type WirePoint,
} from '../../core/gates/engine';
import type { GateLevelSpec } from '../../core/gates/levels';
import {
  assignWireLanes,
  buildOrthogonalPoints,
  computeJunctionDots,
  pointsToRoundedPath,
} from '../../core/gates/routing';
import { GateSymbolBody } from './GateSymbols';

const VIEW_W = 600;
const VIEW_H = 360;
const GRID_SNAP = 10;

const snap = (v: number) => Math.round(v / GRID_SNAP) * GRID_SNAP;

interface CircuitGameProps {
  level: GateLevelSpec;
  customBlueprints: CustomBlueprintMap;
  savedCircuit?: CircuitState;
  bestStars?: number;
  hasNext: boolean;
  onBack: () => void;
  onNext: () => void;
  onWin: (stars: 1 | 2 | 3, circuit: CircuitState) => void;
  onSaveDraft: (circuit: CircuitState) => void;
}

interface ViewState {
  scale: number;
  tx: number;
  ty: number;
}

const DEFAULT_VIEW: ViewState = { scale: 1, tx: 0, ty: 0 };

function SchematicPreview({
  circuit,
  wireValues,
}: {
  circuit: CircuitState;
  wireValues?: Record<string, Bit | null>;
}) {
  const nodeMap = useMemo(() => new Map(circuit.nodes.map((n) => [n.id, n])), [circuit.nodes]);
  const laneMap = useMemo(() => assignWireLanes(circuit.wires), [circuit.wires]);
  const dots = useMemo(
    () => computeJunctionDots(circuit.wires, nodeMap, wireValues ?? {}, laneMap),
    [circuit.wires, nodeMap, wireValues, laneMap]
  );

  return (
    <svg viewBox={`0 0 ${VIEW_W} ${VIEW_H}`} className="game-svg schematic-inspect-svg">
      <defs>
        <pattern id="inspect-grid" width="20" height="20" patternUnits="userSpaceOnUse">
          <circle cx="0" cy="0" r="0.8" fill="rgba(148,163,184,0.22)" />
        </pattern>
      </defs>
      <rect width={VIEW_W} height={VIEW_H} fill="url(#inspect-grid)" />
      {circuit.wires.map((w) => {
        const a = nodeMap.get(w.fromNodeId);
        const b = nodeMap.get(w.toNodeId);
        if (!a || !b) return null;
        const pts = buildOrthogonalPoints(
          getPinPosition(a, 'out', w.fromPinIndex),
          getPinPosition(b, 'in', w.toPinIndex),
          w.waypoints,
          laneMap.get(w.id) ?? 0
        );
        return (
          <path
            key={w.id}
            d={pointsToRoundedPath(pts, 4)}
            stroke="#22d3ee"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
        );
      })}
      {dots.map((dot, idx) => (
        <circle key={idx} cx={dot.x} cy={dot.y} r="3.4" fill="#22d3ee" />
      ))}
      {circuit.nodes.map((n) => (
        <g key={n.id} pointerEvents="none">
          <GateSymbolBody
            node={n}
            selected={false}
            isCycle={false}
            inBit={n.kind === 'INPUT' ? 0 : null}
            outBit={n.kind === 'OUTPUT' ? 0 : null}
            onPointerDown={() => {}}
          />
        </g>
      ))}
    </svg>
  );
}

export function CircuitGame({
  level,
  customBlueprints,
  savedCircuit,
  bestStars = 0,
  hasNext,
  onBack,
  onNext,
  onWin,
  onSaveDraft,
}: CircuitGameProps) {
  const [circuit, setCircuit] = useState<CircuitState>(() =>
    structuredClone(savedCircuit ?? level.initialCircuit)
  );
  const [history, setHistory] = useState<CircuitState[]>([]);
  const [inputs, setInputs] = useState<Record<string, Bit>>(() =>
    Object.fromEntries(level.inputNames.map((n) => [n, 0 as Bit]))
  );
  const [memory, setMemory] = useState<CircuitMemory>(() => emptyMemory());
  const [clockTick, setClockTick] = useState(0);
  const [pendingFrom, setPendingFrom] = useState<{ nodeId: string; pinIndex: number } | null>(null);
  const [pendingWaypoints, setPendingWaypoints] = useState<WirePoint[]>([]);
  const [cursorPt, setCursorPt] = useState<WirePoint | null>(null);
  const [hoveredWireId, setHoveredWireId] = useState<string | null>(null);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [showGhost, setShowGhost] = useState(false);
  const [showTable, setShowTable] = useState(false);
  const [hintIdx, setHintIdx] = useState(-1);
  const [verifyRes, setVerifyRes] = useState<VerifyResult | null>(null);
  const [winOpen, setWinOpen] = useState(false);
  const [inspectChip, setInspectChip] = useState<ChipKind | null>(null);
  const [view, setView] = useState<ViewState>(DEFAULT_VIEW);

  const svgRef = useRef<SVGSVGElement | null>(null);
  const circuitRef = useRef(circuit);
  circuitRef.current = circuit;

  const dragRef = useRef<{
    nodeId: string;
    ox: number;
    oy: number;
    snapshot: CircuitState;
    moved: boolean;
  } | null>(null);

  const panRef = useRef<{
    startClientX: number;
    startClientY: number;
    origTx: number;
    origTy: number;
    moved: boolean;
  } | null>(null);

  useEffect(() => {
    setCircuit(structuredClone(savedCircuit ?? level.initialCircuit));
    setHistory([]);
    setInputs(Object.fromEntries(level.inputNames.map((n) => [n, 0 as Bit])));
    setMemory(emptyMemory());
    setClockTick(0);
    setPendingFrom(null);
    setPendingWaypoints([]);
    setCursorPt(null);
    setHoveredWireId(null);
    setSelectedNodeId(null);
    setShowGhost(false);
    setShowTable(false);
    setHintIdx(-1);
    setVerifyRes(null);
    setWinOpen(false);
    setInspectChip(null);
    setView(DEFAULT_VIEW);
  }, [level.id]);

  const commit = (updater: (prev: CircuitState) => CircuitState) => {
    const prev = circuitRef.current;
    const next = updater(prev);
    setHistory((h) => [...h.slice(-29), structuredClone(prev)]);
    setCircuit(next);
    if (!level.isSandbox) onSaveDraft(next);
    setVerifyRes(null);
  };

  const undo = () => {
    if (pendingFrom) {
      if (pendingWaypoints.length > 0) {
        setPendingWaypoints((wps) => wps.slice(0, -1));
      } else {
        setPendingFrom(null);
        setCursorPt(null);
      }
      return;
    }
    if (history.length === 0) return;
    const last = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    setCircuit(last);
    if (!level.isSandbox) onSaveDraft(last);
    setVerifyRes(null);
  };

  const deleteSelected = () => {
    if (!selectedNodeId) return;
    const node = circuitRef.current.nodes.find((n) => n.id === selectedNodeId);
    if (!node || node.fixed) return;
    commit((c) => ({
      nodes: c.nodes.filter((n) => n.id !== selectedNodeId),
      wires: c.wires.filter((w) => w.fromNodeId !== selectedNodeId && w.toNodeId !== selectedNodeId),
    }));
    setSelectedNodeId(null);
    setPendingFrom(null);
    setPendingWaypoints([]);
  };

  // Keyboard shortcuts (Escape / Delete / Ctrl+Z)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.key === 'Escape') {
        if (pendingFrom) {
          setPendingFrom(null);
          setPendingWaypoints([]);
          setCursorPt(null);
        } else {
          setSelectedNodeId(null);
          setInspectChip(null);
          setWinOpen(false);
        }
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        if (selectedNodeId) {
          e.preventDefault();
          deleteSelected();
        }
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        undo();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const evalRes = useMemo(
    () => evaluateCircuit(circuit, inputs, customBlueprints, memory),
    [circuit, inputs, customBlueprints, memory]
  );

  const nodeMap = useMemo(() => new Map(circuit.nodes.map((n) => [n.id, n])), [circuit.nodes]);
  const laneMap = useMemo(() => assignWireLanes(circuit.wires), [circuit.wires]);
  const junctionDots = useMemo(
    () => computeJunctionDots(circuit.wires, nodeMap, evalRes.wireValues, laneMap),
    [circuit.wires, nodeMap, evalRes.wireValues, laneMap]
  );

  const connectedInputs = useMemo(() => {
    const set = new Set<string>();
    for (const w of circuit.wires) set.add(`${w.toNodeId}:${w.toPinIndex}`);
    return set;
  }, [circuit.wires]);

  const ghostNodeMap = useMemo(
    () => new Map(level.solutionCircuit.nodes.map((n) => [n.id, n])),
    [level.solutionCircuit.nodes]
  );
  const ghostLaneMap = useMemo(
    () => assignWireLanes(level.solutionCircuit.wires),
    [level.solutionCircuit.wires]
  );
  const ghostDots = useMemo(
    () => computeJunctionDots(level.solutionCircuit.wires, ghostNodeMap, {}, ghostLaneMap),
    [level.solutionCircuit.wires, ghostNodeMap, ghostLaneMap]
  );

  // Live truth table preview for combinational levels with <= 5 inputs
  const liveTableRows = useMemo(() => {
    if (level.isSandbox) return null;
    if (level.isSequential && level.sequenceTests) {
      return verifyRes ? verifyRes.rows : null;
    }
    if (verifyRes) return verifyRes.rows;
    if (level.inputNames.length <= 5) {
      return verifyCircuit(circuit, level.inputNames, level.expectedFn, level.optimalNandBudget, customBlueprints).rows;
    }
    return null;
  }, [level, verifyRes, circuit, customBlueprints]);

  const tickClock = () => {
    setMemory(evalRes.nextMemory);
    setClockTick((t) => t + 1);
  };

  const clientToView = (clientX: number, clientY: number): WirePoint => {
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0 || rect.height === 0) return { x: 0, y: 0 };
    return {
      x: ((clientX - rect.left) / rect.width) * VIEW_W,
      y: ((clientY - rect.top) / rect.height) * VIEW_H,
    };
  };

  const svgCoords = (e: React.PointerEvent): WirePoint => {
    const vp = clientToView(e.clientX, e.clientY);
    return {
      x: (vp.x - view.tx) / view.scale,
      y: (vp.y - view.ty) / view.scale,
    };
  };

  const applyZoom = (factor: number, centerView?: WirePoint) => {
    setView((prev) => {
      const nextScale = Math.max(0.7, Math.min(2.6, Number((prev.scale * factor).toFixed(2))));
      const cx = centerView?.x ?? VIEW_W / 2;
      const cy = centerView?.y ?? VIEW_H / 2;
      const worldX = (cx - prev.tx) / prev.scale;
      const worldY = (cy - prev.ty) / prev.scale;
      return {
        scale: nextScale,
        tx: cx - worldX * nextScale,
        ty: cy - worldY * nextScale,
      };
    });
  };

  const handleWheel = (e: React.WheelEvent<SVGSVGElement>) => {
    e.preventDefault();
    const center = clientToView(e.clientX, e.clientY);
    applyZoom(e.deltaY < 0 ? 1.15 : 1 / 1.15, center);
  };

  const addChip = (kind: ChipKind) => {
    const spec = CHIP_SPECS[kind];
    const id = `${kind.toLowerCase()}-${Date.now().toString(36).slice(-4)}-${Math.floor(Math.random() * 99)}`;
    const count = circuitRef.current.nodes.filter((n) => !n.fixed).length;
    const newNode: CircuitNode = {
      id,
      kind,
      x: snap(Math.min(130 + ((count * 40) % 240), VIEW_W - spec.width - 110)),
      y: snap(Math.min(40 + ((count * 50) % 220), VIEW_H - spec.height - 20)),
    };
    commit((c) => ({ ...c, nodes: [...c.nodes, newNode] }));
    setSelectedNodeId(id);
  };

  const handleOutputPinTap = (nodeId: string, pinIndex: number) => {
    if (pendingFrom?.nodeId === nodeId && pendingFrom.pinIndex === pinIndex) {
      setPendingFrom(null);
      setPendingWaypoints([]);
      setCursorPt(null);
      return;
    }
    setPendingFrom({ nodeId, pinIndex });
    setPendingWaypoints([]);
    setSelectedNodeId(null);
  };

  const handleInputPinTap = (nodeId: string, pinIndex: number) => {
    if (!pendingFrom) {
      // Quick-disconnect wire on tapping occupied input pin
      if (connectedInputs.has(`${nodeId}:${pinIndex}`)) {
        commit((c) => ({
          ...c,
          wires: c.wires.filter((w) => !(w.toNodeId === nodeId && w.toPinIndex === pinIndex)),
        }));
      }
      return;
    }
    if (pendingFrom.nodeId === nodeId && !level.isSequential) {
      setPendingFrom(null);
      setPendingWaypoints([]);
      setCursorPt(null);
      return;
    }
    const wireId = `w-${pendingFrom.nodeId}-${pendingFrom.pinIndex}-${nodeId}-${pinIndex}`;
    const newWire: CircuitWire = {
      id: wireId,
      fromNodeId: pendingFrom.nodeId,
      fromPinIndex: pendingFrom.pinIndex,
      toNodeId: nodeId,
      toPinIndex: pinIndex,
      ...(pendingWaypoints.length > 0 ? { waypoints: [...pendingWaypoints] } : {}),
    };
    commit((c) => ({
      ...c,
      wires: [
        ...c.wires.filter((w) => !(w.toNodeId === nodeId && w.toPinIndex === pinIndex)),
        newWire,
      ],
    }));
    setPendingFrom(null);
    setPendingWaypoints([]);
    setCursorPt(null);
  };

  const handleNodePointerDown = (e: React.PointerEvent, node: CircuitNode) => {
    e.stopPropagation();
    if (e.button === 2) return;
    if (node.kind === 'INPUT' && node.name) {
      setInputs((prev) => ({ ...prev, [node.name!]: (prev[node.name!] === 1 ? 0 : 1) as Bit }));
      return;
    }
    setSelectedNodeId(node.id);
    if (node.fixed) return;
    const pt = svgCoords(e);
    dragRef.current = {
      nodeId: node.id,
      ox: pt.x - node.x,
      oy: pt.y - node.y,
      snapshot: structuredClone(circuitRef.current),
      moved: false,
    };
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
  };

  const handleCanvasPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (e.button === 2) return;
    panRef.current = {
      startClientX: e.clientX,
      startClientY: e.clientY,
      origTx: view.tx,
      origTy: view.ty,
      moved: false,
    };
  };

  const handleSvgMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const pt = svgCoords(e);
    if (pendingFrom) {
      setCursorPt({ x: snap(pt.x), y: snap(pt.y) });
    }
    if (dragRef.current) {
      const { nodeId, ox, oy } = dragRef.current;
      const node = circuitRef.current.nodes.find((n) => n.id === nodeId);
      if (!node) return;
      const spec = CHIP_SPECS[node.kind];
      const nx = snap(Math.max(10, Math.min(VIEW_W - spec.width - 10, pt.x - ox)));
      const ny = snap(Math.max(10, Math.min(VIEW_H - spec.height - 10, pt.y - oy)));
      if (nx !== node.x || ny !== node.y) {
        dragRef.current.moved = true;
        setCircuit((c) => ({
          nodes: c.nodes.map((n) => (n.id === nodeId ? { ...n, x: nx, y: ny } : n)),
          wires: c.wires.map((w) =>
            w.fromNodeId === nodeId || w.toNodeId === nodeId
              ? { id: w.id, fromNodeId: w.fromNodeId, fromPinIndex: w.fromPinIndex, toNodeId: w.toNodeId, toPinIndex: w.toPinIndex }
              : w
          ),
        }));
      }
      return;
    }
    if (panRef.current) {
      const dxPx = e.clientX - panRef.current.startClientX;
      const dyPx = e.clientY - panRef.current.startClientY;
      if (Math.hypot(dxPx, dyPx) > 4) {
        panRef.current.moved = true;
        const rect = svgRef.current?.getBoundingClientRect();
        if (rect && rect.width > 0 && rect.height > 0) {
          const dxView = (dxPx / rect.width) * VIEW_W;
          const dyView = (dyPx / rect.height) * VIEW_H;
          setView((v) => ({
            ...v,
            tx: panRef.current ? panRef.current.origTx + dxView : v.tx,
            ty: panRef.current ? panRef.current.origTy + dyView : v.ty,
          }));
        }
      }
    }
  };

  const handleSvgUp = (e: React.PointerEvent<SVGSVGElement>) => {
    if (dragRef.current) {
      const { snapshot, moved } = dragRef.current;
      dragRef.current = null;
      if (moved) {
        setHistory((h) => [...h.slice(-29), snapshot]);
        if (!level.isSandbox) onSaveDraft(circuitRef.current);
        setVerifyRes(null);
      }
      return;
    }
    if (panRef.current) {
      const wasClick = !panRef.current.moved;
      panRef.current = null;
      if (wasClick) {
        if (pendingFrom) {
          const pt = svgCoords(e);
          const wp = {
            x: snap(Math.max(10, Math.min(VIEW_W - 10, pt.x))),
            y: snap(Math.max(10, Math.min(VIEW_H - 10, pt.y))),
          };
          setPendingWaypoints((wps) => {
            const last = wps[wps.length - 1];
            if (last && last.x === wp.x && last.y === wp.y) return wps;
            return [...wps, wp];
          });
        } else {
          setSelectedNodeId(null);
        }
      }
    }
  };

  const handleContextMenu = (e: React.MouseEvent) => {
    if (!pendingFrom) return;
    e.preventDefault();
    if (pendingWaypoints.length > 0) {
      setPendingWaypoints((wps) => wps.slice(0, -1));
    } else {
      setPendingFrom(null);
      setCursorPt(null);
    }
  };

  const runTest = () => {
    if (level.isSandbox) return;
    const res =
      level.isSequential && level.sequenceTests
        ? verifySequence(circuit, level.sequenceTests, level.optimalNandBudget, customBlueprints)
        : verifyCircuit(circuit, level.inputNames, level.expectedFn, level.optimalNandBudget, customBlueprints);
    setVerifyRes(res);
    if (res.firstFailure && !level.isSequential) setInputs({ ...res.firstFailure.inputs });
    if (res.passed) {
      onWin(res.starRating as 1 | 2 | 3, circuit);
      setWinOpen(true);
    } else {
      setShowTable(true);
    }
  };

  const selectedNode = selectedNodeId ? nodeMap.get(selectedNodeId) : null;
  const inspectedBp = inspectChip ? customBlueprints[inspectChip] : undefined;
  const pendingNode = pendingFrom ? nodeMap.get(pendingFrom.nodeId) : null;
  const pendingStartPt =
    pendingNode && pendingFrom ? getPinPosition(pendingNode, 'out', pendingFrom.pinIndex) : null;

  const previewPts =
    pendingStartPt && cursorPt
      ? buildOrthogonalPoints(pendingStartPt, cursorPt, pendingWaypoints, 0)
      : null;

  const isGateShape = (kind: ChipKind) =>
    kind === 'NAND' ||
    kind === 'NOT' ||
    kind === 'AND' ||
    kind === 'OR' ||
    kind === 'NOR' ||
    kind === 'XOR' ||
    kind === 'XNOR' ||
    kind === 'MUX' ||
    kind === 'DMUX';

  const freeChipCount = circuit.nodes.filter((n) => !n.fixed).length;

  return (
    <div className="game-screen">
      <header className="game-topbar">
        <button type="button" className="icon-btn" onClick={onBack} aria-label="返回实验目录">
          <ArrowLeft size={20} />
        </button>
        <div className="game-title-block">
          <div className="game-level-name">
            <span className={`game-code ${level.isSandbox ? 'sandbox' : ''}`}>{level.code}</span>{' '}
            {level.title}
          </div>
          <div className="game-goal-line">{level.objective}</div>
        </div>
        <div className="game-topbar-stats">
          {evalRes.floatingInputCount > 0 ? (
            <span className="erc-badge" title="电气规则检查（ERC）：存在未连接的浮空输入端口">
              ERC 浮空 {evalRes.floatingInputCount}
            </span>
          ) : null}
          {level.isSequential ? <span className="nand-badge ok">T={clockTick}</span> : null}
          {level.isSandbox ? (
            <span className="nand-badge ok">
              {freeChipCount}单元 · {circuit.wires.length}网络 · {evalRes.nandCount}N
            </span>
          ) : (
            <span className={`nand-badge ${evalRes.nandCount <= level.optimalNandBudget ? 'ok' : ''}`}>
              NAND {evalRes.nandCount}/{level.optimalNandBudget}
            </span>
          )}
          {!level.isSandbox && bestStars > 0 ? (
            <span className="star-mini">
              {[1, 2, 3].map((s) => (
                <Star
                  key={s}
                  size={12}
                  fill={s <= bestStars ? '#fbbf24' : 'none'}
                  color={s <= bestStars ? '#fbbf24' : '#475569'}
                />
              ))}
            </span>
          ) : null}
        </div>
      </header>

      <main className="game-canvas-area">
        <div className="canvas-frame">
          {/* Pan/Zoom floating controls */}
          <div className="zoom-hud" aria-label="画布缩放控制">
            <button type="button" className="zoom-btn" onClick={() => applyZoom(1 / 1.2)} title="缩小">
              <ZoomOut size={14} />
            </button>
            <span className="zoom-readout">{Math.round(view.scale * 100)}%</span>
            <button type="button" className="zoom-btn" onClick={() => applyZoom(1.2)} title="放大">
              <ZoomIn size={14} />
            </button>
            <button type="button" className="zoom-btn" onClick={() => setView(DEFAULT_VIEW)} title="复位视图">
              <Maximize2 size={13} />
            </button>
          </div>

          <svg
            ref={svgRef}
            viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
            className="game-svg schematic-svg"
            onPointerDown={handleCanvasPointerDown}
            onPointerMove={handleSvgMove}
            onPointerUp={handleSvgUp}
            onPointerCancel={() => {
              dragRef.current = null;
              panRef.current = null;
            }}
            onWheel={handleWheel}
            onContextMenu={handleContextMenu}
          >
            <defs>
              <pattern id="pcb-minor" width="10" height="10" patternUnits="userSpaceOnUse">
                <circle cx="0" cy="0" r="0.55" fill="rgba(148,163,184,0.14)" />
              </pattern>
              <pattern id="pcb-major" width="20" height="20" patternUnits="userSpaceOnUse">
                <rect width="20" height="20" fill="url(#pcb-minor)" />
                <path d="M 20 0 L 0 0 0 20" fill="none" stroke="rgba(148,163,184,0.06)" strokeWidth="0.7" />
                <circle cx="0" cy="0" r="0.9" fill="rgba(148,163,184,0.28)" />
              </pattern>
            </defs>

            <g transform={`translate(${view.tx}, ${view.ty}) scale(${view.scale})`}>
              {/* PCB Schematic Dot Grid */}
              <rect x={-600} y={-400} width={VIEW_W + 1200} height={VIEW_H + 800} fill="url(#pcb-major)" />

              {/* Ghost Reference Blueprint (orthogonal + IEEE symbols) */}
              {showGhost && !level.isSandbox ? (
                <g opacity="0.34" pointerEvents="none">
                  {level.solutionCircuit.wires.map((w) => {
                    const a = ghostNodeMap.get(w.fromNodeId);
                    const b = ghostNodeMap.get(w.toNodeId);
                    if (!a || !b) return null;
                    const pts = buildOrthogonalPoints(
                      getPinPosition(a, 'out', w.fromPinIndex),
                      getPinPosition(b, 'in', w.toPinIndex),
                      w.waypoints,
                      ghostLaneMap.get(w.id) ?? 0
                    );
                    return (
                      <path
                        key={`g-${w.id}`}
                        d={pointsToRoundedPath(pts, 4)}
                        stroke="#38bdf8"
                        strokeWidth="2.1"
                        strokeDasharray="5 3"
                        strokeLinejoin="round"
                        fill="none"
                      />
                    );
                  })}
                  {ghostDots.map((d, i) => (
                    <circle key={`gd-${i}`} cx={d.x} cy={d.y} r="3" fill="#38bdf8" />
                  ))}
                  {level.solutionCircuit.nodes
                    .filter((n) => !n.fixed)
                    .map((n) => (
                      <g key={`gn-${n.id}`} style={{ filter: 'saturate(0.3)' }}>
                        <GateSymbolBody
                          node={n}
                          selected={false}
                          isCycle={false}
                          inBit={null}
                          outBit={null}
                          onPointerDown={() => {}}
                        />
                      </g>
                    ))}
                </g>
              ) : null}

              {/* Real Orthogonal PCB Traces */}
              {circuit.wires.map((w) => {
                const fn = nodeMap.get(w.fromNodeId);
                const tn = nodeMap.get(w.toNodeId);
                if (!fn || !tn) return null;
                const pts = buildOrthogonalPoints(
                  getPinPosition(fn, 'out', w.fromPinIndex),
                  getPinPosition(tn, 'in', w.toPinIndex),
                  w.waypoints,
                  laneMap.get(w.id) ?? 0
                );
                const d = pointsToRoundedPath(pts, 4);
                const val = evalRes.wireValues[w.id];
                const isHover = hoveredWireId === w.id;
                const strokeColor = isHover
                  ? '#f87171'
                  : val === 1
                    ? '#22d3ee'
                    : val === 0
                      ? '#556c8a'
                      : '#36465f';
                return (
                  <g
                    key={w.id}
                    style={{ cursor: 'pointer' }}
                    onPointerEnter={() => setHoveredWireId(w.id)}
                    onPointerLeave={() => setHoveredWireId((h) => (h === w.id ? null : h))}
                    onClick={(e) => {
                      e.stopPropagation();
                      commit((c) => ({ ...c, wires: c.wires.filter((x) => x.id !== w.id) }));
                      setHoveredWireId(null);
                    }}
                  >
                    <path d={d} stroke="transparent" strokeWidth="14" fill="none" />
                    {val === 1 && !isHover ? (
                      <path d={d} stroke="rgba(34,211,238,0.22)" strokeWidth="6.2" strokeLinejoin="round" fill="none" />
                    ) : null}
                    <path
                      d={d}
                      stroke={strokeColor}
                      strokeWidth={isHover ? 3 : val === 1 ? 2.6 : 2.1}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      fill="none"
                      className={val === 1 && !isHover ? 'wire-live' : ''}
                    />
                  </g>
                );
              })}

              {/* Solder Junction Dots (●) at Fan-outs */}
              {junctionDots.map((dot, idx) => (
                <g key={`j-${idx}`} pointerEvents="none">
                  {dot.val === 1 ? (
                    <circle cx={dot.x} cy={dot.y} r="6.2" fill="rgba(34,211,238,0.26)" />
                  ) : null}
                  <circle
                    cx={dot.x}
                    cy={dot.y}
                    r="3.4"
                    fill={dot.val === 1 ? '#22d3ee' : dot.val === 0 ? '#64748b' : '#475569'}
                    stroke="#0a101d"
                    strokeWidth="0.9"
                  />
                </g>
              ))}

              {/* Live Orthogonal Waypoint Preview Wire */}
              {previewPts ? (
                <g pointerEvents="none">
                  <path
                    d={pointsToRoundedPath(previewPts, 4)}
                    stroke="#fbbf24"
                    strokeWidth="2.3"
                    strokeDasharray="6 4"
                    strokeLinejoin="round"
                    fill="none"
                  />
                  {pendingWaypoints.map((wp, i) => (
                    <rect
                      key={`wp-${i}`}
                      x={wp.x - 3.5}
                      y={wp.y - 3.5}
                      width="7"
                      height="7"
                      transform={`rotate(45 ${wp.x} ${wp.y})`}
                      fill="#fbbf24"
                      stroke="#0a101d"
                      strokeWidth="1"
                    />
                  ))}
                </g>
              ) : null}

              {/* IEEE/ANSI Gates & DIP IC Packages */}
              {circuit.nodes.map((n) => {
                const spec = CHIP_SPECS[n.kind];
                const isSel = selectedNodeId === n.id;
                const isCycle = evalRes.cycleNodeIds.includes(n.id);
                const outs = evalRes.nodeOutputs[n.id] ?? [];
                const ins = evalRes.nodeInputs[n.id] ?? [];
                const inBit = n.kind === 'INPUT' ? (inputs[n.name ?? n.id] ?? 0) : null;
                const outBit = n.kind === 'OUTPUT' ? (evalRes.outputValues[n.name ?? n.id] ?? null) : null;
                const gateStyle = isGateShape(n.kind);

                return (
                  <g key={n.id}>
                    <GateSymbolBody
                      node={n}
                      selected={isSel}
                      isCycle={isCycle}
                      inBit={inBit}
                      outBit={outBit}
                      onPointerDown={(e) => handleNodePointerDown(e, n)}
                    />

                    {/* Input Pins */}
                    {spec.inputs.map((pl, idx) => {
                      const pt = getPinPosition(n, 'in', idx);
                      const val = ins[idx];
                      const floating = !connectedInputs.has(`${n.id}:${idx}`);
                      return (
                        <g
                          key={`i-${idx}`}
                          style={{ cursor: 'pointer' }}
                          onPointerDown={(e) => {
                            e.stopPropagation();
                            handleInputPinTap(n.id, idx);
                          }}
                        >
                          <circle cx={pt.x} cy={pt.y} r="13" fill="transparent" />
                          {floating && !pendingFrom ? (
                            <circle
                              cx={pt.x}
                              cy={pt.y}
                              r="7.4"
                              fill="none"
                              stroke="rgba(251,191,36,0.55)"
                              strokeWidth="1.2"
                              strokeDasharray="2.5 2"
                            />
                          ) : null}
                          <circle
                            cx={pt.x}
                            cy={pt.y}
                            r="4.5"
                            fill={
                              val === 1
                                ? '#22d3ee'
                                : pendingFrom
                                  ? '#fbbf24'
                                  : floating
                                    ? '#1a1506'
                                    : '#0f172a'
                            }
                            stroke={pendingFrom ? '#fff' : floating ? '#fbbf24' : '#94a3b8'}
                            strokeWidth="1.5"
                          />
                          {n.kind !== 'OUTPUT' && n.kind !== 'NOT' ? (
                            <text
                              x={gateStyle ? pt.x + 2 : pt.x + 11}
                              y={gateStyle ? pt.y - 6 : pt.y + 3}
                              fontSize={gateStyle ? '7.5' : '8'}
                              fill="#94a3b8"
                              fontFamily="ui-monospace, Menlo, monospace"
                              pointerEvents="none"
                            >
                              {pl}
                            </text>
                          ) : null}
                        </g>
                      );
                    })}

                    {/* Output Pins */}
                    {spec.outputs.map((pl, idx) => {
                      const pt = getPinPosition(n, 'out', idx);
                      const val = outs[idx];
                      const isPend = pendingFrom?.nodeId === n.id && pendingFrom.pinIndex === idx;
                      return (
                        <g
                          key={`o-${idx}`}
                          style={{ cursor: 'pointer' }}
                          onPointerDown={(e) => {
                            e.stopPropagation();
                            handleOutputPinTap(n.id, idx);
                          }}
                        >
                          <circle cx={pt.x} cy={pt.y} r="13" fill="transparent" />
                          <circle
                            cx={pt.x}
                            cy={pt.y}
                            r={isPend ? 6.4 : 4.5}
                            fill={isPend ? '#fbbf24' : val === 1 ? '#22d3ee' : '#0f172a'}
                            stroke={isPend ? '#fff' : val === 1 ? '#a5f3fc' : '#cbd5e1'}
                            strokeWidth="1.5"
                          />
                          {n.kind !== 'INPUT' && !gateStyle ? (
                            <text
                              x={pt.x - 11}
                              y={pt.y + 3}
                              textAnchor="end"
                              fontSize="8"
                              fill="#94a3b8"
                              fontFamily="ui-monospace, Menlo, monospace"
                              pointerEvents="none"
                            >
                              {pl}
                            </text>
                          ) : n.kind === 'DMUX' ? (
                            <text
                              x={pt.x - 2}
                              y={pt.y - 6}
                              textAnchor="end"
                              fontSize="7.5"
                              fill="#94a3b8"
                              fontFamily="ui-monospace, Menlo, monospace"
                              pointerEvents="none"
                            >
                              {pl}
                            </text>
                          ) : null}
                        </g>
                      );
                    })}
                  </g>
                );
              })}
            </g>
          </svg>
        </div>

        {/* Status Toasts */}
        {evalRes.hasCycle ? (
          <div className="game-toast err">
            <AlertCircle size={15} /> 检测到组合逻辑环路（Combinational Loop），请移除多余连线或经时序单元断开反馈
          </div>
        ) : pendingFrom ? (
          <div className="game-toast info">
            正交布线中 · 单击网格添加折点（{pendingWaypoints.length}）→ 单击目标输入端口完成连接 · 右键 / Esc 回退
          </div>
        ) : hintIdx >= 0 ? (
          <div className="game-toast hint">
            <Lightbulb size={15} />
            <span>{level.hints[hintIdx]}</span>
            {!level.isSandbox && hintIdx === level.hints.length - 1 ? (
              <button
                type="button"
                className="chip-link-btn"
                onClick={() => commit(() => structuredClone(level.solutionCircuit))}
              >
                加载参考网表
              </button>
            ) : null}
          </div>
        ) : null}

        {/* Toggleable Live Truth Table / Clock Sequence Drawer */}
        {showTable && !level.isSandbox ? (
          <div className="truth-drawer">
            <div className="truth-drawer-head">
              <strong>
                {level.isSequential ? '时序状态转移表' : '组合逻辑真值表'}
                {verifyRes && verifyRes.totalTested > 32
                  ? `（已穷举 ${verifyRes.totalTested} 组激励，显示前 ${verifyRes.rows.length} 行）`
                  : verifyRes
                    ? `（共 ${verifyRes.totalTested} 组）`
                    : ''}
              </strong>
              <span className="meta-muted small">
                {level.isSequential ? '单击「验证仿真」执行完整时序激励' : '单击任意行以注入对应激励向量'}
              </span>
              <button type="button" className="icon-btn" onClick={() => setShowTable(false)} aria-label="关闭表格">
                <X size={16} />
              </button>
            </div>
            {liveTableRows && liveTableRows.length > 0 ? (
              <div className="truth-table-scroll">
                <table className="truth-table">
                  <thead>
                    <tr>
                      {level.isSequential ? <th>周期</th> : null}
                      {level.inputNames.map((n) => (
                        <th key={`in-${n}`}>{n}</th>
                      ))}
                      {level.outputNames.map((n) => (
                        <th key={`ex-${n}`} className="col-out">
                          {n} 实测/期望
                        </th>
                      ))}
                      <th>状态</th>
                    </tr>
                  </thead>
                  <tbody>
                    {liveTableRows.map((row, idx) => (
                      <tr
                        key={idx}
                        className={`${row.matched ? 'ok' : 'fail'} ${!level.isSequential ? 'clickable' : ''}`}
                        onClick={() => !level.isSequential && setInputs({ ...row.inputs })}
                      >
                        {level.isSequential ? <td className="mono">{row.label ?? `T${idx}`}</td> : null}
                        {level.inputNames.map((n) => (
                          <td key={n} className="mono">
                            {row.inputs[n]}
                          </td>
                        ))}
                        {level.outputNames.map((n) => {
                          const act = row.actual[n];
                          const exp = row.expected[n];
                          const ok = act === exp;
                          return (
                            <td key={n} className={`mono ${ok ? '' : 'cell-bad'}`}>
                              {act === null ? '?' : act}/{exp}
                            </td>
                          );
                        })}
                        <td>{row.matched ? '✅' : '❌'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="meta-muted small" style={{ padding: '10px 4px' }}>
                单击右下角「验证仿真」生成完整激励表并定位首条违例。
              </div>
            )}
          </div>
        ) : null}
      </main>

      <footer className="game-dock">
        <div className="dock-tray">
          {level.toolbox.map((kind) => {
            const spec = CHIP_SPECS[kind];
            const isCustom = !!customBlueprints[kind];
            return (
              <div key={kind} className="dock-chip-group">
                <button
                  type="button"
                  className="dock-chip"
                  style={{ borderColor: spec.color }}
                  onClick={() => addChip(kind)}
                >
                  <strong style={{ color: spec.color }}>+ {spec.label}</strong>
                  <small>{isCustom ? '子模块' : `${spec.defaultNandCost}N`}</small>
                </button>
                {isCustom ? (
                  <button
                    type="button"
                    className="dock-inspect-btn"
                    title={`查看子模块网表：${spec.label}`}
                    onClick={() => setInspectChip(kind)}
                  >
                    <Search size={12} />
                  </button>
                ) : null}
              </div>
            );
          })}
        </div>

        <div className="dock-actions">
          <div className="dock-tools">
            <button
              type="button"
              className="dock-btn"
              onClick={undo}
              disabled={!pendingFrom && history.length === 0}
              title="撤销 (Ctrl+Z)"
            >
              <Undo2 size={16} />
            </button>
            <button
              type="button"
              className="dock-btn"
              onClick={deleteSelected}
              disabled={!selectedNode || selectedNode.fixed}
              title="删除选中 (Del)"
            >
              <Trash2 size={16} />
            </button>
            {!level.isSandbox ? (
              <>
                <button
                  type="button"
                  className={`dock-btn ${showGhost ? 'on' : ''}`}
                  onClick={() => setShowGhost((v) => !v)}
                  title="参考网表叠层"
                >
                  <Eye size={16} />
                </button>
                <button
                  type="button"
                  className={`dock-btn ${showTable ? 'on' : ''}`}
                  onClick={() => setShowTable((v) => !v)}
                  title="真值表 / 状态表"
                >
                  <Table2 size={16} />
                </button>
              </>
            ) : null}
            <button
              type="button"
              className="dock-btn"
              onClick={() => setHintIdx((i) => (i + 1) % level.hints.length)}
              title="设计提示"
            >
              <Lightbulb size={16} />
            </button>
            <button
              type="button"
              className="dock-btn"
              onClick={() => {
                commit(() => structuredClone(level.initialCircuit));
                setMemory(emptyMemory());
                setClockTick(0);
              }}
              title="重置原理图"
            >
              <RotateCcw size={16} />
            </button>
            {level.isSequential ? (
              <button type="button" className="clock-btn" onClick={tickClock} title="触发时钟上升沿 (CLK ↑)">
                <Clock size={14} /> CLK ↑
              </button>
            ) : null}
          </div>

          {!level.isSandbox ? (
            <button type="button" className="game-run-btn" onClick={runTest}>
              <Play size={16} fill="currentColor" /> 验证仿真
            </button>
          ) : (
            <span className="sandbox-pill">自由仿真模式</span>
          )}
        </div>
      </footer>

      {/* Win Modal */}
      {winOpen && verifyRes?.passed ? (
        <div className="game-overlay" onClick={() => setWinOpen(false)}>
          <div className="game-win-card" onClick={(e) => e.stopPropagation()}>
            <div className="win-stars">
              {[1, 2, 3].map((s) => (
                <Star
                  key={s}
                  size={30}
                  fill={s <= verifyRes.starRating ? '#fbbf24' : 'none'}
                  color={s <= verifyRes.starRating ? '#fbbf24' : '#475569'}
                />
              ))}
            </div>
            <h2>
              <CheckCircle2 size={22} color="#34d399" /> {level.code} 验证通过
            </h2>
            <p className="win-meta">
              通过 {verifyRes.totalTested} 组测试激励 · 等效门开销：<strong>{verifyRes.nandCount} NAND</strong>
              （最优基准 ≤ {level.optimalNandBudget}）
            </p>
            {level.unlocksChip ? (
              <div className="win-unlock-box">
                <Sparkles size={16} />
                <span>
                  已将该电路综合封装为子模块 <strong>[{CHIP_SPECS[level.unlocksChip].label}]</strong> 并加入元件库
                </span>
              </div>
            ) : null}
            <div className="win-btns">
              <button type="button" className="btn-secondary" onClick={() => setWinOpen(false)}>
                继续优化
              </button>
              {hasNext ? (
                <button type="button" className="game-run-btn" onClick={onNext}>
                  下一实验 <ArrowRight size={16} />
                </button>
              ) : (
                <button type="button" className="game-run-btn" onClick={onBack}>
                  返回实验目录
                </button>
              )}
            </div>
          </div>
        </div>
      ) : null}

      {/* Recursive Blueprint Inspector Modal */}
      {inspectChip && inspectedBp ? (
        <div className="game-overlay" onClick={() => setInspectChip(null)}>
          <div className="game-inspect-card" onClick={(e) => e.stopPropagation()}>
            <div className="lab-brief-top">
              <strong>子模块内部网表：{CHIP_SPECS[inspectChip].label}</strong>
              <button type="button" className="icon-btn" onClick={() => setInspectChip(null)}>
                <X size={18} />
              </button>
            </div>
            <SchematicPreview circuit={inspectedBp} />
          </div>
        </div>
      ) : null}
    </div>
  );
}
