import { CHIP_SPECS, type Bit, type CircuitNode } from '../../core/gates/engine';

interface SymbolProps {
  node: CircuitNode;
  selected: boolean;
  isCycle: boolean;
  inBit: Bit | null;
  outBit: Bit | null;
  onPointerDown: (e: React.PointerEvent) => void;
}

/** Authentic IEEE/ANSI digital logic symbols & DIP IC chip silhouettes! */
export function GateSymbolBody({
  node,
  selected,
  isCycle,
  inBit,
  outBit,
  onPointerDown,
}: SymbolProps) {
  const spec = CHIP_SPECS[node.kind];
  const { width: w, height: h, color } = spec;
  const stroke = isCycle
    ? '#f87171'
    : selected
      ? '#fbbf24'
      : node.kind === 'INPUT'
        ? inBit
          ? '#22d3ee'
          : '#475569'
        : node.kind === 'OUTPUT'
          ? outBit
            ? '#34d399'
            : '#475569'
          : color;
  const strokeW = selected || isCycle ? 2.6 : 1.9;
  const bodyFill = '#111a2b';
  const cursor = node.fixed && node.kind !== 'INPUT' ? 'default' : 'pointer';

  // INPUT: Authentic schematic toggle switch housing
  if (node.kind === 'INPUT') {
    const on = inBit === 1;
    return (
      <g onPointerDown={onPointerDown} style={{ cursor }}>
        <rect
          x={node.x} y={node.y + 4} width={w - 10} height={h - 8} rx="7"
          fill={on ? 'rgba(34,211,238,0.18)' : '#0f172a'}
          stroke={stroke} strokeWidth={strokeW}
        />
        <line x1={node.x + w - 10} y1={node.y + h / 2} x2={node.x + w} y2={node.y + h / 2} stroke={stroke} strokeWidth="2.2" />
        <rect x={node.x + 8} y={node.y + 11} width="18" height="18" rx="4" fill={on ? '#22d3ee' : '#1e293b'} />
        <text x={node.x + 17} y={node.y + 24} textAnchor="middle" fill={on ? '#04141d' : '#94a3b8'} fontSize="11" fontWeight="900" fontFamily="ui-monospace, Menlo, monospace" pointerEvents="none">
          {inBit ?? 0}
        </text>
        <text x={node.x + 48} y={node.y + 24} textAnchor="middle" fill="#f1f5f9" fontSize="11.5" fontWeight="800" fontFamily="ui-monospace, Menlo, monospace" pointerEvents="none">
          {node.name}
        </text>
      </g>
    );
  }

  // OUTPUT: Authentic LED indicator dome lamp
  if (node.kind === 'OUTPUT') {
    const on = outBit === 1;
    return (
      <g onPointerDown={onPointerDown} style={{ cursor }}>
        <line x1={node.x} y1={node.y + h / 2} x2={node.x + 10} y2={node.y + h / 2} stroke={stroke} strokeWidth="2.2" />
        <rect
          x={node.x + 10} y={node.y + 4} width={w - 10} height={h - 8} rx="7"
          fill={on ? 'rgba(52,211,153,0.18)' : '#0f172a'}
          stroke={stroke} strokeWidth={strokeW}
        />
        {on ? <circle cx={node.x + 27} cy={node.y + h / 2} r="12" fill="rgba(52,211,153,0.28)" pointerEvents="none" /> : null}
        <circle cx={node.x + 27} cy={node.y + h / 2} r="7.5" fill={on ? '#34d399' : '#1e293b'} stroke={on ? '#a7f3d0' : '#475569'} strokeWidth="1.5" pointerEvents="none" />
        <text x={node.x + 54} y={node.y + 24} textAnchor="middle" fill="#f1f5f9" fontSize="11" fontWeight="800" fontFamily="ui-monospace, Menlo, monospace" pointerEvents="none">
          {node.name}
        </text>
      </g>
    );
  }

  // NOT: Classic Triangle + Inversion Bubble
  if (node.kind === 'NOT') {
    const y0 = node.y;
    const x0 = node.x;
    return (
      <g onPointerDown={onPointerDown} style={{ cursor }}>
        <rect x={x0} y={y0} width={w} height={h} fill="transparent" />
        <line x1={x0} y1={y0 + 20} x2={x0 + 14} y2={y0 + 20} stroke={stroke} strokeWidth="2" />
        <path d={`M ${x0 + 14} ${y0 + 5} L ${x0 + 56} ${y0 + 20} L ${x0 + 14} ${y0 + 35} Z`} fill={bodyFill} stroke={stroke} strokeWidth={strokeW} strokeLinejoin="round" />
        <circle cx={x0 + 61.5} cy={y0 + 20} r="5" fill={bodyFill} stroke={stroke} strokeWidth={strokeW} />
        <line x1={x0 + 67} y1={y0 + 20} x2={x0 + w} y2={y0 + 20} stroke={stroke} strokeWidth="2" />
      </g>
    );
  }

  // AND / NAND: Classic D-shape (+ bubble for NAND)
  if (node.kind === 'AND' || node.kind === 'NAND') {
    const x0 = node.x;
    const y0 = node.y;
    const hasBubble = node.kind === 'NAND';
    const bodyEnd = hasBubble ? x0 + 58 : x0 + 66;
    return (
      <g onPointerDown={onPointerDown} style={{ cursor }}>
        <rect x={x0} y={y0} width={w} height={h} fill="transparent" />
        {/* Input stubs */}
        <line x1={x0} y1={y0 + 20} x2={x0 + 14} y2={y0 + 20} stroke={stroke} strokeWidth="2" />
        <line x1={x0} y1={y0 + 40} x2={x0 + 14} y2={y0 + 40} stroke={stroke} strokeWidth="2" />
        {/* D-shape */}
        <path
          d={`M ${x0 + 14} ${y0 + 8} L ${bodyEnd - 22} ${y0 + 8} A 22 22 0 0 1 ${bodyEnd - 22} ${y0 + 52} L ${x0 + 14} ${y0 + 52} Z`}
          fill={bodyFill} stroke={stroke} strokeWidth={strokeW} strokeLinejoin="round"
        />
        {hasBubble ? <circle cx={bodyEnd + 5} cy={y0 + 30} r="5" fill={bodyFill} stroke={stroke} strokeWidth={strokeW} /> : null}
        <line x1={hasBubble ? bodyEnd + 10 : bodyEnd} y1={y0 + 30} x2={x0 + w} y2={y0 + 30} stroke={stroke} strokeWidth="2" />
        <text x={x0 + 34} y={y0 + 34} textAnchor="middle" fill="#cbd5e1" fontSize="9.5" fontWeight="800" fontFamily="ui-monospace, Menlo, monospace" pointerEvents="none">
          {hasBubble ? 'NAND' : 'AND'}
        </text>
      </g>
    );
  }

  // OR / NOR / XOR / XNOR: Classic Curved Shield (+ extra arc for XOR/XNOR, + bubble for NOR/XNOR)
  if (node.kind === 'OR' || node.kind === 'NOR' || node.kind === 'XOR' || node.kind === 'XNOR') {
    const x0 = node.x;
    const y0 = node.y;
    const isXor = node.kind === 'XOR' || node.kind === 'XNOR';
    const hasBubble = node.kind === 'NOR' || node.kind === 'XNOR';
    const tipX = hasBubble ? x0 + 58 : x0 + 66;
    const backX = isXor ? x0 + 18 : x0 + 12;
    return (
      <g onPointerDown={onPointerDown} style={{ cursor }}>
        <rect x={x0} y={y0} width={w} height={h} fill="transparent" />
        <line x1={x0} y1={y0 + 20} x2={backX + 5} y2={y0 + 20} stroke={stroke} strokeWidth="2" />
        <line x1={x0} y1={y0 + 40} x2={backX + 5} y2={y0 + 40} stroke={stroke} strokeWidth="2" />
        {isXor ? (
          <path d={`M ${x0 + 10} ${y0 + 8} Q ${x0 + 21} ${y0 + 30} ${x0 + 10} ${y0 + 52}`} fill="none" stroke={stroke} strokeWidth={strokeW} strokeLinecap="round" />
        ) : null}
        <path
          d={`M ${backX} ${y0 + 8} Q ${backX + 10} ${y0 + 30} ${backX} ${y0 + 52} Q ${tipX - 18} ${y0 + 52} ${tipX} ${y0 + 30} Q ${tipX - 18} ${y0 + 8} ${backX} ${y0 + 8} Z`}
          fill={bodyFill} stroke={stroke} strokeWidth={strokeW} strokeLinejoin="round"
        />
        {hasBubble ? <circle cx={tipX + 5} cy={y0 + 30} r="5" fill={bodyFill} stroke={stroke} strokeWidth={strokeW} /> : null}
        <line x1={hasBubble ? tipX + 10 : tipX} y1={y0 + 30} x2={x0 + w} y2={y0 + 30} stroke={stroke} strokeWidth="2" />
        <text x={backX + 20} y={y0 + 33.5} textAnchor="middle" fill="#cbd5e1" fontSize="8.8" fontWeight="800" fontFamily="ui-monospace, Menlo, monospace" pointerEvents="none">
          {spec.label}
        </text>
      </g>
    );
  }

  // MUX: Classic Trapezoid Selector
  if (node.kind === 'MUX') {
    const x0 = node.x;
    const y0 = node.y;
    return (
      <g onPointerDown={onPointerDown} style={{ cursor }}>
        <rect x={x0} y={y0} width={w} height={h} fill="transparent" />
        <line x1={x0} y1={y0 + 20} x2={x0 + 12} y2={y0 + 20} stroke={stroke} strokeWidth="2" />
        <line x1={x0} y1={y0 + 40} x2={x0 + 12} y2={y0 + 40} stroke={stroke} strokeWidth="2" />
        <line x1={x0} y1={y0 + 60} x2={x0 + 12} y2={y0 + 60} stroke={stroke} strokeWidth="2" />
        <path d={`M ${x0 + 12} ${y0 + 4} L ${x0 + 68} ${y0 + 18} L ${x0 + 68} ${y0 + 62} L ${x0 + 12} ${y0 + 76} Z`} fill={bodyFill} stroke={stroke} strokeWidth={strokeW} strokeLinejoin="round" />
        <line x1={x0 + 68} y1={y0 + 40} x2={x0 + w} y2={y0 + 40} stroke={stroke} strokeWidth="2" />
        <text x={x0 + 40} y={y0 + 44} textAnchor="middle" fill={color} fontSize="11" fontWeight="900" fontFamily="ui-monospace, Menlo, monospace" pointerEvents="none">
          MUX
        </text>
      </g>
    );
  }

  // DMUX: Reverse Trapezoid Distributor
  if (node.kind === 'DMUX') {
    const x0 = node.x;
    const y0 = node.y;
    return (
      <g onPointerDown={onPointerDown} style={{ cursor }}>
        <rect x={x0} y={y0} width={w} height={h} fill="transparent" />
        <line x1={x0} y1={y0 + 20} x2={x0 + 12} y2={y0 + 20} stroke={stroke} strokeWidth="2" />
        <line x1={x0} y1={y0 + 40} x2={x0 + 12} y2={y0 + 40} stroke={stroke} strokeWidth="2" />
        <path d={`M ${x0 + 12} ${y0 + 14} L ${x0 + 68} ${y0 + 4} L ${x0 + 68} ${y0 + 56} L ${x0 + 12} ${y0 + 46} Z`} fill={bodyFill} stroke={stroke} strokeWidth={strokeW} strokeLinejoin="round" />
        <line x1={x0 + 68} y1={y0 + 20} x2={x0 + w} y2={y0 + 20} stroke={stroke} strokeWidth="2" />
        <line x1={x0 + 68} y1={y0 + 40} x2={x0 + w} y2={y0 + 40} stroke={stroke} strokeWidth="2" />
        <text x={x0 + 41} y={y0 + 34} textAnchor="middle" fill={color} fontSize="10" fontWeight="900" fontFamily="ui-monospace, Menlo, monospace" pointerEvents="none">
          DMUX
        </text>
      </g>
    );
  }

  // DIP IC Chip Package (HA, FA, ADD2, ALU4, DFF, BIT_CELL, REG2, INC2, PC2, DEC2, ROM4)
  const x0 = node.x;
  const y0 = node.y;
  return (
    <g onPointerDown={onPointerDown} style={{ cursor }}>
      <rect x={x0} y={y0} width={w} height={h} fill="transparent" />
      <rect x={x0 + 6} y={y0 + 2} width={w - 12} height={h - 4} rx="8" fill={bodyFill} stroke={stroke} strokeWidth={strokeW} />
      {/* Classic IC top orientation notch */}
      <path d={`M ${x0 + w / 2 - 7} ${y0 + 2} A 7 7 0 0 0 ${x0 + w / 2 + 7} ${y0 + 2}`} fill="none" stroke={stroke} strokeWidth="1.4" opacity="0.7" />
      {/* Subtle accent stripe */}
      <line x1={x0 + 14} y1={y0 + 13} x2={x0 + w - 14} y2={y0 + 13} stroke={color} strokeWidth="1.6" opacity="0.45" />
      <text x={x0 + w / 2} y={y0 + h / 2 + 4} textAnchor="middle" fill="#f8fafc" fontSize="12" fontWeight="900" fontFamily="ui-monospace, Menlo, monospace" pointerEvents="none">
        {spec.label}
      </text>
      {/* Classic edge-triggered clock triangle ▷ on sequential chips! */}
      {spec.sequential ? (
        <polygon
          points={`${x0 + w / 2 - 6},${y0 + h - 2} ${x0 + w / 2 + 6},${y0 + h - 2} ${x0 + w / 2},${y0 + h - 11}`}
          fill="none" stroke="#34d399" strokeWidth="1.5" pointerEvents="none"
        />
      ) : null}
    </g>
  );
}
