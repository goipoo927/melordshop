import React from 'react';
import type { ToolDefinition, VariantId } from './toolsCatalog';
import cardChess from '../assets/images/card_chess_1797625275282.jpg';
import cardCheckers from '../assets/images/card_checkers_1797625277472.jpg';
import cardVoxel from '../assets/images/card_voxel_1797625277669.jpg';
import cardAnatomy from '../assets/images/card_anatomy_1797625275126.jpg';
import cardLibrary from '../assets/images/card_library_1797625278438.jpg';
import cardWorldMap from '../assets/images/card_world_map_1797625276966.jpg';
import cardSand from '../assets/images/card_sand_1797625276500.jpg';
import cardAiStudio from '../assets/images/card_ai_studio_1797625276993.jpg';
import cardFinder from '../assets/images/card_finder_1797625308277.jpg';
import cardAcademy from '../assets/images/card_academy_1797625310057.jpg';

const ACCENT_PALETTES = [
  ['#f97316', '#fbbf24'],
  ['#fb923c', '#f43f5e'],
  ['#f59e0b', '#fb923c'],
  ['#ea580c', '#f97316'],
  ['#fb7185', '#f59e0b'],
  ['#f97316', '#eab308'],
  ['#fbbf24', '#ef4444'],
];

function getFlagshipCardImage(tool: ToolDefinition): string | null {
  if (tool.enginePreset === 'chess') return cardChess;
  if (tool.enginePreset === 'checkers') return cardCheckers;
  if (tool.engineType === 'voxel-world') return cardVoxel;
  if (tool.engineType === 'medical-3d') return cardAnatomy;
  if (tool.engineType === 'library') return cardLibrary;
  if (tool.engineType === 'world-map') return cardWorldMap;
  if (tool.engineType === 'falling-sand') return cardSand;
  if (tool.engineType === 'ai-assistant') return cardAiStudio;
  if (tool.engineType === 'shopping-finder') return cardFinder;
  if (tool.engineType === 'academy') return cardAcademy;
  return null;
}

function hashToolId(id: string): number {
  let hash = 2166136261;
  for (let i = 0; i < id.length; i++) {
    hash ^= id.charCodeAt(i);
    hash = Math.imul(hash, 16777619) >>> 0;
  }
  return hash;
}

export const ToolCardArtwork: React.FC<{
  tool: ToolDefinition;
  variant: VariantId;
  className?: string;
}> = ({ tool, variant, className = 'w-full h-36' }) => {
  const isDark = variant === 'midnight';
  const seed = hashToolId(tool.id);
  const [c1, c2] = ACCENT_PALETTES[seed % ACCENT_PALETTES.length];
  const bg = isDark ? '#07070A' : '#F4F2EC';
  const panel = isDark ? '#111117' : '#FFFFFF';
  const strokeMuted = isDark ? '#242430' : '#D6D3CD';
  const textMuted = isDark ? '#A1A1AA' : '#78716C';
  const gradId = `g-${tool.id}-${seed % 997}`;

  const flagshipPhoto = getFlagshipCardImage(tool);
  if (flagshipPhoto) {
    return (
      <div className={`relative overflow-hidden bg-[#050507] ${className}`} aria-hidden="true">
        <img
          src={flagshipPhoto}
          alt=""
          loading="lazy"
          decoding="async"
          className="w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-105"
        />
        <div
          className={`pointer-events-none absolute inset-0 ${
            isDark
              ? 'bg-gradient-to-t from-[#09090D]/80 via-transparent to-black/15'
              : 'bg-gradient-to-t from-black/35 via-transparent to-transparent'
          }`}
        />
      </div>
    );
  }

  // Bespoke artwork for MS Paint Studio
  if (tool.engineType === 'ms-paint') {
    const swatches = ['#000000', '#7F7F7F', '#880015', '#ED1C24', '#FF7F27', '#FFF200', '#22B14C', '#00A2E8', '#3F48CC', '#A349A4'];
    return (
      <svg viewBox="0 0 320 140" className={className} aria-hidden="true">
        <rect width="320" height="140" fill="#C0C7D1" />
        <rect x="28" y="12" width="264" height="116" rx="4" fill="#E9ECF2" stroke="#64748B" strokeWidth="1.5" />
        <rect x="28" y="12" width="264" height="18" fill="#1D4ED8" />
        <rect x="34" y="34" width="252" height="14" fill="#F1F5F9" stroke="#CBD5E1" strokeWidth="0.8" />
        {swatches.map((col, idx) => (
          <rect key={col} x={40 + idx * 14} y="37" width="11" height="8" fill={col} stroke="#475569" strokeWidth="0.5" />
        ))}
        <rect x="44" y="54" width="232" height="66" fill="#FFFFFF" stroke="#94A3B8" strokeWidth="1" />
        <path d="M68 106 Q116 62 162 88 T242 68" fill="none" stroke="#ED1C24" strokeWidth="5" strokeLinecap="round" />
        <rect x="92" y="68" width="38" height="28" fill="#FFF200" stroke="#000000" strokeWidth="1.6" />
        <circle cx="212" cy="92" r="15" fill="#00A2E8" fillOpacity="0.82" stroke="#0F172A" strokeWidth="1.5" />
      </svg>
    );
  }

  // Bespoke artwork for Product & Price Finder
  if (tool.engineType === 'shopping-finder') {
    return (
      <svg viewBox="0 0 320 140" className={className} aria-hidden="true">
        <rect width="320" height="140" fill={bg} />
        <rect x="28" y="18" width="134" height="104" rx="10" fill={panel} stroke={strokeMuted} />
        {/* Stylized sneaker silhouette */}
        <path d="M46 84 C54 68, 72 62, 88 54 L108 66 C122 68, 138 72, 144 82 L144 92 L46 92 Z" fill={c1} fillOpacity="0.85" />
        <rect x="44" y="92" width="102" height="7" rx="3" fill="#FFFFFF" />
        <rect x="44" y="30" width="70" height="10" rx="3" fill={strokeMuted} />
        {/* Store price comparison cards */}
        {[
          { y: 20, label: 'Amazon', price: '$98', bar: c1 },
          { y: 54, label: 'Uzum', price: '$104', bar: '#8B5CF6' },
          { y: 88, label: 'Brand', price: '$115', bar: '#10B981' },
        ].map((row) => (
          <g key={row.label}>
            <rect x="174" y={row.y} width="118" height="28" rx="7" fill={panel} stroke={strokeMuted} />
            <circle cx="190" cy={row.y + 14} r="5" fill={row.bar} />
            <text x="202" y={row.y + 18} fill={textMuted} fontSize="10" fontWeight="600" fontFamily="sans-serif">{row.label}</text>
            <text x="280" y={row.y + 18} textAnchor="end" fill={c1} fontSize="11" fontWeight="800" fontFamily="monospace">{row.price}</text>
          </g>
        ))}
      </svg>
    );
  }

  // Bespoke artwork for Math & Graphing Studio
  if (tool.engineType === 'math-studio') {
    return (
      <svg viewBox="0 0 320 140" className={className} aria-hidden="true">
        <rect width="320" height="140" fill={bg} />
        <g stroke={strokeMuted} strokeWidth="0.8" strokeOpacity="0.55">
          <line x1="160" y1="12" x2="160" y2="128" strokeWidth="1.4" />
          <line x1="24" y1="70" x2="296" y2="70" strokeWidth="1.4" />
          <line x1="92" y1="12" x2="92" y2="128" />
          <line x1="228" y1="12" x2="228" y2="128" />
          <line x1="24" y1="38" x2="296" y2="38" />
          <line x1="24" y1="102" x2="296" y2="102" />
        </g>
        <path d="M32 108 Q96 18 160 70 T288 32" fill="none" stroke="#22d3ee" strokeWidth="2.5" />
        <path d="M64 20 Q160 140 256 20" fill="none" stroke="#f59e0b" strokeWidth="2.2" />
        <circle cx="160" cy="70" r="4" fill="#fb7185" />
        <circle cx="222" cy="54" r="4" fill="#22d3ee" />
        <text x="40" y="30" fill="#22d3ee" fontSize="11" fontWeight="700" fontFamily="monospace">y = sin(x) + 0.2x</text>
      </svg>
    );
  }

  // Bespoke artwork for 3D Human Body
  if (tool.engineType === 'medical-3d') {
    return (
      <svg viewBox="0 0 320 140" className={className} aria-hidden="true">
        <rect width="320" height="140" fill={bg} />
        <defs>
          <radialGradient id={gradId} cx="50%" cy="45%" r="50%">
            <stop offset="0%" stopColor="#ef4444" stopOpacity="0.28" />
            <stop offset="100%" stopColor={bg} stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="320" height="140" fill={`url(#${gradId})`} />
        {/* Clean anatomical silhouette + organs */}
        <circle cx="160" cy="30" r="13" fill="#E8B89A" />
        <path d="M132 48 C132 44, 188 44, 188 48 L194 98 L178 100 L176 128 L164 128 L162 98 L158 98 L156 128 L144 128 L142 100 L126 98 Z" fill="#D99B7E" fillOpacity="0.45" stroke="#38BDF8" strokeWidth="1.2" />
        {/* Lungs & Heart */}
        <ellipse cx="149" cy="68" rx="9" ry="13" fill="#fb7185" fillOpacity="0.6" />
        <ellipse cx="171" cy="68" rx="9" ry="13" fill="#fb7185" fillOpacity="0.6" />
        <circle cx="163" cy="70" r="5" fill="#ef4444" />
        {/* ECG line */}
        <path d="M32 76 H74 L84 58 L94 94 L104 68 L112 76 H124" fill="none" stroke="#10b981" strokeWidth="2" />
        <path d="M198 76 H224 L234 58 L244 94 L254 68 L264 76 H288" fill="none" stroke="#10b981" strokeWidth="2" />
      </svg>
    );
  }

  // Bespoke artwork for Voxel Craft 3D
  if (tool.engineType === 'voxel-world') {
    return (
      <svg viewBox="0 0 320 140" className={className} aria-hidden="true">
        <rect width="320" height="140" fill={isDark ? '#0B1628' : '#CFE9FF'} />
        {/* Isometric stacked voxel cubes */}
        {[
          { x: 132, y: 58, top: '#4ADE80', left: '#16A34A', right: '#78350F' },
          { x: 164, y: 74, top: '#4ADE80', left: '#16A34A', right: '#78350F' },
          { x: 100, y: 74, top: '#94A3B8', left: '#64748B', right: '#475569' },
          { x: 132, y: 26, top: '#38BDF8', left: '#0284C7', right: '#0369A1' },
        ].map((cube, i) => (
          <g key={i} transform={`translate(${cube.x}, ${cube.y})`}>
            <polygon points="28,0 56,14 28,28 0,14" fill={cube.top} />
            <polygon points="0,14 28,28 28,56 0,42" fill={cube.left} />
            <polygon points="28,28 56,14 56,42 28,56" fill={cube.right} />
          </g>
        ))}
        {/* Minecraft HUD strip */}
        <rect x="86" y="114" width="148" height="16" rx="3" fill="#0F172A" fillOpacity="0.82" stroke="#475569" />
        {[0, 1, 2, 3, 4, 5].map((slot) => (
          <rect key={slot} x={92 + slot * 23} y="117" width="18" height="10" rx="1.5" fill={slot === 0 ? '#22d3ee' : '#334155'} />
        ))}
      </svg>
    );
  }

  // Bespoke artwork for Time Travel Earth
  if (tool.engineType === 'time-travel-earth') {
    return (
      <svg viewBox="0 0 320 140" className={className} aria-hidden="true">
        <rect width="320" height="140" fill={bg} />
        <ellipse cx="160" cy="70" rx="96" ry="30" fill="none" stroke="#f59e0b" strokeOpacity="0.45" strokeWidth="1.5" strokeDasharray="5 4" />
        <circle cx="160" cy="70" r="42" fill="#0284C7" stroke="#38BDF8" strokeWidth="1.5" />
        <path d="M136 52 Q154 44 166 58 T148 82 Q132 76 136 52 Z" fill="#22C55E" fillOpacity="0.85" />
        <path d="M174 62 Q192 58 194 78 Q180 92 168 82 Z" fill="#16A34A" fillOpacity="0.85" />
        <text x="160" y="128" textAnchor="middle" fill={c1} fontSize="10" fontWeight="700" fontFamily="monospace">250M BC ↔ 2100 AD</text>
      </svg>
    );
  }

  // Bespoke artwork for World Map
  if (tool.engineType === 'world-map') {
    return (
      <svg viewBox="0 0 320 140" className={className} aria-hidden="true">
        <rect width="320" height="140" fill={isDark ? '#101C2B' : '#E7E5DC'} />
        <path d="M20 40 L140 80 L300 32" fill="none" stroke="#38BDF8" strokeWidth="6" strokeOpacity="0.35" />
        <path d="M40 120 Q160 65 280 110" fill="none" stroke="#F59E0B" strokeWidth="3.5" />
        <rect x="64" y="34" width="44" height="28" rx="4" fill={isDark ? '#1E293B' : '#CBD5E1'} />
        <rect x="196" y="54" width="52" height="32" rx="4" fill={isDark ? '#1E293B' : '#CBD5E1'} />
        {/* Map pin */}
        <path d="M160 32 C148 32 140 41 140 52 C140 66 160 84 160 84 C160 84 180 66 180 52 C180 41 172 32 160 32 Z" fill="#EF4444" stroke="#FFFFFF" strokeWidth="2" />
        <circle cx="160" cy="51" r="6" fill="#FFFFFF" />
      </svg>
    );
  }

  // Bespoke artwork for Academy exams & labs
  if (tool.engineType === 'academy') {
    const p = tool.enginePreset;
    const badge =
      p === 'ielts' ? 'IELTS 9.0' : p === 'cefr' ? 'CEFR C2' : p === 'dtm-sat' ? 'DTM · SAT' : p === 'certificates' ? 'HONOR' : p === 'grant' ? 'GRANT' : 'A ↔ 文';
    const sub =
      p === 'ielts' ? '40Q Reading + 40Q Audio' : p === 'cefr' ? '35Q Listening & Grammar' : p === 'dtm-sat' ? '30Q Timed Simulator' : p === 'certificates' ? 'Custom Diploma PDF' : p === 'grant' ? 'Presidential Prep' : '8 Languages';
    return (
      <svg viewBox="0 0 320 140" className={className} aria-hidden="true">
        <rect width="320" height="140" fill={bg} />
        <rect x="44" y="20" width="232" height="100" rx="12" fill={panel} stroke={c1} strokeOpacity="0.45" strokeWidth="1.5" />
        <rect x="60" y="34" width="94" height="24" rx="6" fill={c1} fillOpacity="0.18" stroke={c1} />
        <text x="107" y="50" textAnchor="middle" fill={c1} fontSize="11" fontWeight="800" fontFamily="monospace">{badge}</text>
        <text x="60" y="78" fill={isDark ? '#E2E8F0' : '#1C1917'} fontSize="13" fontWeight="700" fontFamily="sans-serif">{sub}</text>
        <rect x="60" y="92" width="120" height="6" rx="3" fill={strokeMuted} />
        <rect x="60" y="92" width="88" height="6" rx="3" fill={c2} />
        <circle cx="238" cy="68" r="22" fill={c2} fillOpacity="0.16" stroke={c2} strokeWidth="1.5" />
        <text x="238" y="73" textAnchor="middle" fill={c2} fontSize="12" fontWeight="800" fontFamily="monospace">⏱</text>
      </svg>
    );
  }

  // Bespoke artwork for Chess
  if (tool.enginePreset === 'chess') {
    return (
      <svg viewBox="0 0 320 140" className={className} aria-hidden="true">
        <defs>
          <radialGradient id={gradId} cx="50%" cy="45%" r="55%">
            <stop offset="0%" stopColor={c1} stopOpacity="0.34" />
            <stop offset="100%" stopColor={bg} stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="320" height="140" fill={bg} />
        <rect width="320" height="140" fill={`url(#${gradId})`} />
        <g transform="translate(88, 16) skewX(-10)">
          {Array.from({ length: 16 }, (_, idx) => {
            const r = Math.floor(idx / 4);
            const c = idx % 4;
            const light = (r + c) % 2 === 0;
            return (
              <rect
                key={idx}
                x={c * 38}
                y={r * 27}
                width="38"
                height="27"
                fill={light ? (isDark ? '#1E293B' : '#E7E5E4') : isDark ? '#0B1220' : '#A8A29E'}
                stroke={c1}
                strokeOpacity="0.16"
                strokeWidth="0.6"
              />
            );
          })}
        </g>
        <path d="M138 78 Q174 34 214 66" fill="none" stroke="#22d3ee" strokeWidth="1.8" strokeDasharray="4 3" strokeOpacity="0.7" />
        <circle cx="214" cy="66" r="4" fill="#22d3ee" fillOpacity="0.85" />
        <g transform="translate(114, 28) scale(1.65)">
          <path d="M20 4 V11 M16 7.5 H24" stroke="#38BDF8" strokeWidth="1.9" strokeLinecap="round" />
          <path d="M14 14 C14 11, 26 11, 26 14 L24 30 H16 Z" fill="#F8FAFC" stroke="#0F172A" strokeWidth="1.6" strokeLinejoin="round" />
          <rect x="11" y="30" width="18" height="4.5" rx="1.5" fill="#F8FAFC" stroke="#0F172A" strokeWidth="1.4" />
        </g>
        <g transform="translate(184, 42) scale(1.5)">
          <path d="M12 31 L14 21 L10 17 L15 9 L21 7 L25 11 L29 14 L26 20 L21 19 L25 31 Z" fill="#0F172A" stroke="#38BDF8" strokeWidth="1.6" strokeLinejoin="round" />
          <circle cx="17" cy="13" r="1.4" fill="#67E8F9" />
          <rect x="9" y="31" width="22" height="4.2" rx="1.4" fill="#0F172A" stroke="#38BDF8" strokeWidth="1.5" />
        </g>
      </svg>
    );
  }

  // Bespoke artwork for Checkers
  if (tool.enginePreset === 'checkers') {
    return (
      <svg viewBox="0 0 320 140" className={className} aria-hidden="true">
        <rect width="320" height="140" fill={bg} />
        <g transform="translate(60, 14)">
          {Array.from({ length: 20 }, (_, idx) => {
            const r = Math.floor(idx / 5);
            const c = idx % 5;
            return (
              <rect
                key={idx}
                x={c * 40}
                y={r * 28}
                width="40"
                height="28"
                fill={(r + c) % 2 === 0 ? (isDark ? '#172033' : '#EAE6DF') : isDark ? '#0F1624' : '#B8B2A8'}
              />
            );
          })}
          <circle cx="60" cy="42" r="11" fill="#22d3ee" stroke="#083344" strokeWidth="2" />
          <circle cx="100" cy="70" r="11" fill="#f43f5e" stroke="#4c0519" strokeWidth="2" />
          <circle cx="140" cy="98" r="11" fill="#22d3ee" stroke="#67e8f9" strokeWidth="2" />
          <path d="M68 38 Q125 18 140 82" fill="none" stroke="#fbbf24" strokeWidth="2" strokeDasharray="4 3" />
        </g>
      </svg>
    );
  }

  // Bespoke artwork for UNO Card Arena
  if (tool.enginePreset === 'uno') {
    const cards = [
      { x: 76, y: 24, rot: -14, fill: '#EF4444', val: '+2' },
      { x: 118, y: 18, rot: -4, fill: '#3B82F6', val: '7' },
      { x: 160, y: 18, rot: 5, fill: '#F59E0B', val: '⇄' },
      { x: 200, y: 24, rot: 14, fill: '#10B981', val: '+4' },
    ];
    return (
      <svg viewBox="0 0 320 140" className={className} aria-hidden="true">
        <rect width="320" height="140" fill={bg} />
        {cards.map((card, idx) => (
          <g key={idx} transform={`translate(${card.x}, ${card.y}) rotate(${card.rot} 26 42)`}>
            <rect width="52" height="84" rx="9" fill={card.fill} stroke="#FFFFFF" strokeWidth="2.5" />
            <ellipse cx="26" cy="42" rx="18" ry="26" transform="rotate(-24 26 42)" fill="#FFFFFF" fillOpacity="0.22" />
            <text x="26" y="49" textAnchor="middle" fill="#FFFFFF" fontSize="18" fontWeight="800" fontFamily="sans-serif">
              {card.val}
            </text>
          </g>
        ))}
      </svg>
    );
  }

  // Bespoke artwork for Apple-inspired Calculator
  if (tool.enginePreset === 'calculator') {
    const btns = [
      { x: 114, y: 54, c: '#A5A5A7' },
      { x: 138, y: 54, c: '#A5A5A7' },
      { x: 162, y: 54, c: '#A5A5A7' },
      { x: 186, y: 54, c: '#FF9F0A' },
      { x: 114, y: 74, c: '#333336' },
      { x: 138, y: 74, c: '#333336' },
      { x: 162, y: 74, c: '#333336' },
      { x: 186, y: 74, c: '#FF9F0A' },
      { x: 114, y: 94, c: '#333336' },
      { x: 138, y: 94, c: '#333336' },
      { x: 162, y: 94, c: '#333336' },
      { x: 186, y: 94, c: '#FF9F0A' },
    ];
    return (
      <svg viewBox="0 0 320 140" className={className} aria-hidden="true">
        <rect width="320" height="140" fill={bg} />
        <rect x="102" y="14" width="116" height="112" rx="16" fill="#1C1C1E" stroke={strokeMuted} strokeWidth="1.5" />
        <text x="202" y="42" textAnchor="end" fill="#FFFFFF" fontSize="18" fontWeight="600" fontFamily="monospace">
          4,096
        </text>
        {btns.map((b, i) => (
          <circle key={i} cx={b.x + 8} cy={b.y + 8} r="8.5" fill={b.c} />
        ))}
      </svg>
    );
  }

  // Bespoke artwork for Word Document Studio
  if (tool.engineType === 'document-studio') {
    return (
      <svg viewBox="0 0 320 140" className={className} aria-hidden="true">
        <rect width="320" height="140" fill={bg} />
        <rect x="58" y="16" width="204" height="108" rx="8" fill="#FFFFFF" stroke={strokeMuted} />
        <rect x="58" y="16" width="204" height="22" rx="8" fill="#2563EB" />
        <rect x="74" y="48" width="96" height="8" rx="3" fill="#1E293B" />
        <rect x="74" y="64" width="166" height="5" rx="2.5" fill="#94A3B8" />
        <rect x="74" y="76" width="152" height="5" rx="2.5" fill="#94A3B8" />
        <rect x="74" y="88" width="124" height="5" rx="2.5" fill="#CBD5E1" />
        <rect x="74" y="100" width="68" height="10" rx="3" fill="#FEF08A" />
      </svg>
    );
  }

  // Bespoke artwork for Whiteboard
  if (tool.engineType === 'whiteboard') {
    return (
      <svg viewBox="0 0 320 140" className={className} aria-hidden="true">
        <rect width="320" height="140" fill={isDark ? '#0F172A' : '#FAFAF9'} />
        <rect x="44" y="28" width="64" height="44" rx="6" fill="#FEF08A" stroke="#CA8A04" strokeWidth="1.5" />
        <rect x="196" y="68" width="76" height="44" rx="8" fill="#BAE6FD" stroke="#0284C7" strokeWidth="1.5" />
        <path d="M110 50 Q154 50 192 88" fill="none" stroke={c1} strokeWidth="2.5" markerEnd="" />
        <circle cx="192" cy="88" r="4" fill={c1} />
        <path d="M44 108 Q86 88 128 106" fill="none" stroke="#F43F5E" strokeWidth="3" strokeLinecap="round" />
      </svg>
    );
  }

  // Bespoke artwork for Global Library
  if (tool.engineType === 'library') {
    return (
      <svg viewBox="0 0 320 140" className={className} aria-hidden="true">
        <rect width="320" height="140" fill={bg} />
        <rect x="64" y="22" width="94" height="96" rx="6" fill="#FBF5E9" stroke="#D6C7B2" strokeWidth="1.5" />
        <rect x="162" y="22" width="94" height="96" rx="6" fill="#FBF5E9" stroke="#D6C7B2" strokeWidth="1.5" />
        <line x1="160" y1="24" x2="160" y2="116" stroke="#B45309" strokeWidth="2" />
        <rect x="78" y="40" width="64" height="6" rx="2" fill="#78350F" fillOpacity="0.65" />
        <rect x="78" y="54" width="66" height="4" rx="2" fill="#92400E" fillOpacity="0.35" />
        <rect x="78" y="64" width="58" height="4" rx="2" fill="#92400E" fillOpacity="0.35" />
        <rect x="176" y="40" width="66" height="6" rx="2" fill="#FDE047" />
        <rect x="176" y="54" width="64" height="4" rx="2" fill="#92400E" fillOpacity="0.35" />
        <polygon points="236,22 246,22 246,50 241,44 236,50" fill="#B45309" />
      </svg>
    );
  }

  // Bespoke artwork for Utility Pro suites (Currency, News, Translator, QR, Fact Checker, ZIP)
  if (tool.engineType === 'utility-pro') {
    const p = tool.enginePreset;
    if (p === 'currency') {
      return (
        <svg viewBox="0 0 320 140" className={className} aria-hidden="true">
          <rect width="320" height="140" fill={bg} />
          <path d="M36 96 L88 76 L136 86 L190 48 L244 58 L286 30" fill="none" stroke="#10B981" strokeWidth="3" />
          <circle cx="190" cy="48" r="5" fill="#10B981" />
          <text x="42" y="38" fill={c1} fontSize="14" fontWeight="800" fontFamily="monospace">$1 = 12,850 UZS</text>
        </svg>
      );
    }
    if (p === 'news') {
      return (
        <svg viewBox="0 0 320 140" className={className} aria-hidden="true">
          <rect width="320" height="140" fill="#0E1621" />
          <rect x="44" y="18" width="232" height="104" rx="12" fill="#17212B" stroke="#2B5278" />
          <rect x="44" y="18" width="232" height="22" rx="12" fill="#2B5278" />
          <text x="60" y="33" fill="#FFFFFF" fontSize="10" fontWeight="700" fontFamily="sans-serif">@WorldNewsWire</text>
          <rect x="58" y="50" width="166" height="24" rx="8" fill="#182533" />
          <rect x="58" y="82" width="194" height="28" rx="8" fill="#182533" />
        </svg>
      );
    }
    if (p === 'translator') {
      return (
        <svg viewBox="0 0 320 140" className={className} aria-hidden="true">
          <rect width="320" height="140" fill={bg} />
          <rect x="34" y="28" width="110" height="84" rx="10" fill={panel} stroke={c1} strokeWidth="1.5" />
          <rect x="176" y="28" width="110" height="84" rx="10" fill={panel} stroke={c2} strokeWidth="1.5" />
          <text x="89" y="76" textAnchor="middle" fill={c1} fontSize="22" fontWeight="800" fontFamily="sans-serif">EN</text>
          <text x="160" y="74" textAnchor="middle" fill={textMuted} fontSize="16" fontWeight="700">⇄</text>
          <text x="231" y="76" textAnchor="middle" fill={c2} fontSize="22" fontWeight="800" fontFamily="sans-serif">UZ</text>
        </svg>
      );
    }
    if (p === 'qr') {
      return (
        <svg viewBox="0 0 320 140" className={className} aria-hidden="true">
          <rect width="320" height="140" fill={bg} />
          <rect x="114" y="24" width="92" height="92" rx="8" fill="#FFFFFF" stroke={strokeMuted} />
          <rect x="124" y="34" width="22" height="22" fill="#0F172A" />
          <rect x="174" y="34" width="22" height="22" fill="#0F172A" />
          <rect x="124" y="84" width="22" height="22" fill="#0F172A" />
          <rect x="154" y="62" width="14" height="14" fill="#0F172A" />
          <rect x="174" y="74" width="20" height="28" fill="#0F172A" />
        </svg>
      );
    }
  }

  // Bespoke artwork for Pro Workspace Tools Suite
  if (tool.engineType === 'pro-suite') {
    const p = tool.enginePreset;
    if (p === 'transcript-chapters' || p === 'voice-audio') {
      return (
        <svg viewBox="0 0 320 140" className={className} aria-hidden="true">
          <rect width="320" height="140" fill={bg} />
          <rect x="34" y="22" width="252" height="96" rx="10" fill={panel} stroke={strokeMuted} />
          {Array.from({ length: 14 }).map((_, i) => {
            const h = 14 + ((seed + i * 19) % 44);
            return <rect key={i} x={52 + i * 16} y={62 - h / 2} width="8" height={h} rx="4" fill={i % 2 === 0 ? c1 : c2} />;
          })}
          <rect x="52" y="96" width="84" height="8" rx="3" fill={c1} fillOpacity="0.65" />
          <rect x="144" y="96" width="120" height="8" rx="3" fill={strokeMuted} />
        </svg>
      );
    }
  }

  // Bespoke Tic-Tac-Toe neon grid with win-line
  if (tool.enginePreset === 'tictactoe') {
    return (
      <svg viewBox="0 0 320 140" className={className} aria-hidden="true">
        <rect width="320" height="140" fill={bg} />
        <g stroke={strokeMuted} strokeWidth="2">
          <line x1="132" y1="22" x2="132" y2="118" />
          <line x1="188" y1="22" x2="188" y2="118" />
          <line x1="88" y1="54" x2="232" y2="54" />
          <line x1="88" y1="86" x2="232" y2="86" />
        </g>
        <path d="M98 30 L120 46 M120 30 L98 46" stroke="#22d3ee" strokeWidth="3" strokeLinecap="round" />
        <path d="M149 62 L171 78 M171 62 L149 78" stroke="#22d3ee" strokeWidth="3" strokeLinecap="round" />
        <path d="M200 94 L222 110 M222 94 L200 110" stroke="#22d3ee" strokeWidth="3" strokeLinecap="round" />
        <circle cx="211" cy="38" r="10" fill="none" stroke="#fb7185" strokeWidth="3" />
        <circle cx="109" cy="102" r="10" fill="none" stroke="#fb7185" strokeWidth="3" />
        <line x1="94" y1="26" x2="226" y2="114" stroke="#22d3ee" strokeOpacity="0.45" strokeWidth="4" strokeLinecap="round" />
      </svg>
    );
  }

  // Bespoke 2048 tile stack
  if (tool.enginePreset === '2048') {
    const tiles = [
      { x: 56, y: 26, val: '2048', fill: '#06b6d4', ink: '#090A0E' },
      { x: 128, y: 26, val: '512', fill: '#f59e0b', ink: '#090A0E' },
      { x: 200, y: 26, val: '128', fill: '#818cf8', ink: '#FFFFFF' },
      { x: 92, y: 76, val: '64', fill: '#ec4899', ink: '#FFFFFF' },
      { x: 164, y: 76, val: '1024', fill: '#10b981', ink: '#090A0E' },
    ];
    return (
      <svg viewBox="0 0 320 140" className={className} aria-hidden="true">
        <rect width="320" height="140" fill={bg} />
        {tiles.map((t) => (
          <g key={t.val}>
            <rect x={t.x} y={t.y} width="60" height="42" rx="8" fill={t.fill} fillOpacity="0.9" />
            <text x={t.x + 30} y={t.y + 26} textAnchor="middle" fill={t.ink} fontSize="13" fontWeight="700" fontFamily="monospace">
              {t.val}
            </text>
          </g>
        ))}
      </svg>
    );
  }

  if (tool.enginePreset === 'snake') {
    return (
      <svg viewBox="0 0 320 140" className={className} aria-hidden="true">
        <rect width="320" height="140" fill={bg} />
        <path d="M52 96 H124 V50 H196 V86 H238" fill="none" stroke="#22d3ee" strokeWidth="12" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="238" cy="86" r="8" fill="#67e8f9" />
        <circle cx="268" cy="52" r="8" fill="#f43f5e" />
        <circle cx="268" cy="52" r="14" fill="#f43f5e" fillOpacity="0.22" />
      </svg>
    );
  }

  if (tool.enginePreset === 'minesweeper') {
    return (
      <svg viewBox="0 0 320 140" className={className} aria-hidden="true">
        <rect width="320" height="140" fill={bg} />
        {Array.from({ length: 18 }, (_, i) => {
          const r = Math.floor(i / 6);
          const c = i % 6;
          const x = 66 + c * 32;
          const y = 24 + r * 32;
          const flag = i === 4 || i === 14;
          const num = i === 7 ? '2' : i === 8 ? '1' : i === 13 ? '3' : '';
          return (
            <g key={i}>
              <rect x={x} y={y} width="28" height="28" rx="5" fill={num ? panel : strokeMuted} stroke={c1} strokeOpacity="0.25" />
              {flag && <polygon points={`${x + 11},${y + 7} ${x + 21},${y + 12} ${x + 11},${y + 17}`} fill="#f43f5e" />}
              {num && (
                <text x={x + 14} y={y + 19} textAnchor="middle" fill={c1} fontSize="13" fontWeight="700" fontFamily="monospace">
                  {num}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    );
  }

  if (tool.enginePreset === 'wordle') {
    const letters = ['P', 'R', 'I', 'S', 'M'];
    const colors = ['#10b981', '#10b981', '#f59e0b', '#10b981', '#10b981'];
    return (
      <svg viewBox="0 0 320 140" className={className} aria-hidden="true">
        <rect width="320" height="140" fill={bg} />
        {letters.map((ch, idx) => (
          <g key={ch}>
            <rect x={44 + idx * 48} y="48" width="42" height="44" rx="8" fill={colors[idx]} fillOpacity="0.88" />
            <text x={65 + idx * 48} y="76" textAnchor="middle" fill="#090A0E" fontSize="18" fontWeight="700" fontFamily="monospace">
              {ch}
            </text>
          </g>
        ))}
      </svg>
    );
  }

  if (tool.enginePreset === 'simon') {
    return (
      <svg viewBox="0 0 320 140" className={className} aria-hidden="true">
        <rect width="320" height="140" fill={bg} />
        <rect x="94" y="20" width="60" height="46" rx="10" fill="#10b981" fillOpacity="0.82" />
        <rect x="166" y="20" width="60" height="46" rx="10" fill="#f43f5e" fillOpacity="0.82" />
        <rect x="94" y="74" width="60" height="46" rx="10" fill="#fbbf24" fillOpacity="0.82" />
        <rect x="166" y="74" width="60" height="46" rx="10" fill="#22d3ee" fillOpacity="0.82" />
      </svg>
    );
  }

  if (tool.enginePreset === 'binary-hunter') {
    const bits = ['1', '0', '1', '0', '1', '0'];
    return (
      <svg viewBox="0 0 320 140" className={className} aria-hidden="true">
        <rect width="320" height="140" fill={bg} />
        {bits.map((b, i) => (
          <g key={i}>
            <rect x={36 + i * 42} y="42" width="34" height="52" rx="7" fill={b === '1' ? c1 : panel} stroke={strokeMuted} />
            <text x={53 + i * 42} y="74" textAnchor="middle" fill={b === '1' ? '#090A0E' : textMuted} fontSize="16" fontWeight="700" fontFamily="monospace">
              {b}
            </text>
          </g>
        ))}
      </svg>
    );
  }

  if (tool.enginePreset === 'reaction') {
    return (
      <svg viewBox="0 0 320 140" className={className} aria-hidden="true">
        <rect width="320" height="140" fill={bg} />
        <circle cx="160" cy="70" r="46" fill="none" stroke="#10b981" strokeOpacity="0.35" strokeWidth="2" />
        <circle cx="160" cy="70" r="30" fill="#10b981" fillOpacity="0.2" stroke="#10b981" strokeWidth="2" />
        <text x="160" y="75" textAnchor="middle" fill="#34d399" fontSize="14" fontWeight="700" fontFamily="monospace">
          184 ms
        </text>
      </svg>
    );
  }

  if (tool.enginePreset === 'memory' || tool.enginePreset === 'anagram' || tool.enginePreset === 'sudoku') {
    return (
      <svg viewBox="0 0 320 140" className={className} aria-hidden="true">
        <rect width="320" height="140" fill={bg} />
        <rect x="64" y="28" width="54" height="84" rx="10" transform="rotate(-8 91 70)" fill={panel} stroke={c1} strokeWidth="2" />
        <rect x="133" y="24" width="54" height="84" rx="10" fill={panel} stroke={c2} strokeWidth="2" />
        <rect x="202" y="28" width="54" height="84" rx="10" transform="rotate(8 229 70)" fill={panel} stroke={c1} strokeWidth="2" />
        <text x="160" y="73" textAnchor="middle" fill={c2} fontSize="22" fontWeight="700">
          {tool.enginePreset === 'sudoku' ? '6×6' : tool.enginePreset === 'anagram' ? 'ABC' : '◈'}
        </text>
      </svg>
    );
  }

  if (tool.engineType === 'falling-sand') {
    return (
      <svg viewBox="0 0 320 140" className={className} aria-hidden="true">
        <rect width="320" height="140" fill={bg} />
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#f59e0b" />
            <stop offset="55%" stopColor="#06b6d4" />
            <stop offset="100%" stopColor="#a855f7" />
          </linearGradient>
        </defs>
        <path d="M0 108 Q80 80 155 104 T320 92 L320 140 L0 140 Z" fill="#f59e0b" fillOpacity="0.32" />
        <path d="M0 120 Q100 96 205 120 T320 108 L320 140 L0 140 Z" fill="#06b6d4" fillOpacity="0.36" />
        <circle cx="95" cy="48" r="24" fill={`url(#${gradId})`} fillOpacity="0.3" />
        <circle cx="220" cy="40" r="3" fill="#22d3ee" />
        <circle cx="236" cy="54" r="2.5" fill="#fbbf24" />
        <circle cx="195" cy="60" r="2" fill="#e879f9" />
      </svg>
    );
  }

  if (tool.enginePreset === 'gravity-orbits') {
    return (
      <svg viewBox="0 0 320 140" className={className} aria-hidden="true">
        <rect width="320" height="140" fill={bg} />
        <ellipse cx="160" cy="70" rx="112" ry="38" fill="none" stroke={c1} strokeOpacity="0.4" strokeWidth="1.5" />
        <ellipse cx="160" cy="70" rx="70" ry="24" transform="rotate(-18 160 70)" fill="none" stroke={c2} strokeOpacity="0.55" strokeWidth="1.5" />
        <circle cx="160" cy="70" r="14" fill="#fbbf24" />
        <circle cx="268" cy="62" r="7" fill="#22d3ee" />
        <circle cx="104" cy="54" r="5" fill="#a855f7" />
      </svg>
    );
  }

  if (tool.enginePreset === 'boids-swarm') {
    return (
      <svg viewBox="0 0 320 140" className={className} aria-hidden="true">
        <rect width="320" height="140" fill={bg} />
        {[
          [66, 78, 12],
          [104, 62, 18],
          [148, 52, 8],
          [192, 66, -10],
          [238, 76, -14],
          [124, 92, 10],
          [176, 88, 2],
        ].map(([x, y, rot], idx) => (
          <polygon
            key={idx}
            points="0,-6 14,0 0,6 3,0"
            transform={`translate(${x},${y}) rotate(${rot})`}
            fill={idx % 2 === 0 ? c1 : c2}
          />
        ))}
      </svg>
    );
  }

  if (tool.enginePreset === 'wave-tank') {
    return (
      <svg viewBox="0 0 320 140" className={className} aria-hidden="true">
        <rect width="320" height="140" fill={bg} />
        {[20, 36, 52, 68].map((r) => (
          <g key={r} fill="none">
            <circle cx="115" cy="70" r={r} stroke={c1} strokeOpacity={0.6 - r * 0.006} strokeWidth="1.5" />
            <circle cx="205" cy="70" r={r} stroke={c2} strokeOpacity={0.6 - r * 0.006} strokeWidth="1.5" />
          </g>
        ))}
      </svg>
    );
  }

  if (tool.enginePreset === 'game-of-life') {
    const alive = new Set([7, 14, 18, 19, 20, 29, 35, 36, 42]);
    return (
      <svg viewBox="0 0 320 140" className={className} aria-hidden="true">
        <rect width="320" height="140" fill={bg} />
        {Array.from({ length: 48 }, (_, i) => {
          const r = Math.floor(i / 8);
          const c = i % 8;
          return (
            <rect
              key={i}
              x={84 + c * 19}
              y={16 + r * 19}
              width="15"
              height="15"
              rx="3"
              fill={alive.has(i) ? c1 : strokeMuted}
              fillOpacity={alive.has(i) ? 0.9 : 0.45}
            />
          );
        })}
      </svg>
    );
  }

  if (tool.engineType === 'picture-studio') {
    return (
      <svg viewBox="0 0 320 140" className={className} aria-hidden="true">
        <rect width="320" height="140" fill={bg} />
        <rect x="28" y="20" width="128" height="100" rx="10" fill={panel} stroke={strokeMuted} />
        <circle cx="66" cy="54" r="14" fill={c1} fillOpacity="0.85" />
        <path d="M38 106 L76 68 L108 94 L126 78 L146 106 Z" fill={c2} fillOpacity="0.75" />
        <rect x="172" y="22" width="120" height="20" rx="6" fill={c1} fillOpacity="0.22" />
        <rect x="172" y="52" width="90" height="12" rx="4" fill={strokeMuted} />
        <rect x="172" y="72" width="110" height="12" rx="4" fill={strokeMuted} />
        <rect x="172" y="96" width="76" height="22" rx="6" fill={c2} fillOpacity="0.45" />
      </svg>
    );
  }

  if (tool.engineType === 'youtube') {
    return (
      <svg viewBox="0 0 320 140" className={className} aria-hidden="true">
        <rect width="320" height="140" fill={bg} />
        <rect x="44" y="20" width="232" height="100" rx="12" fill={panel} stroke={strokeMuted} />
        <circle cx="160" cy="64" r="22" fill="#ef4444" fillOpacity="0.24" stroke="#ef4444" strokeWidth="1.5" />
        <polygon points="154,53 175,64 154,75" fill="#ef4444" />
        <rect x="64" y="100" width="192" height="4" rx="2" fill={strokeMuted} />
        <rect x="64" y="100" width="108" height="4" rx="2" fill="#f97316" />
      </svg>
    );
  }

  if (tool.engineType === 'audio') {
    return (
      <svg viewBox="0 0 320 140" className={className} aria-hidden="true">
        <rect width="320" height="140" fill={bg} />
        {Array.from({ length: 18 }).map((_, idx) => {
          const h = 16 + ((seed + idx * 17) % 68);
          return (
            <rect
              key={idx}
              x={34 + idx * 14}
              y={70 - h / 2}
              width="7"
              height={h}
              rx="3.5"
              fill={idx % 2 === 0 ? c1 : c2}
              fillOpacity="0.78"
            />
          );
        })}
      </svg>
    );
  }

  const cat = tool.category;
  const hay = `${tool.id} ${tool.title} ${tool.kindLabel} ${tool.tags.join(' ')}`.toLowerCase();
  const shift = (seed % 28) - 14;
  const rot = (seed % 36) - 18;
  const subMode = (seed >>> 3) % 4;
  const badgeCode = tool.title
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() || '')
    .join('');

  // Standalone Melord AI Assistant & Vision Studio card
  if (tool.engineType === 'ai-assistant') {
    return (
      <svg viewBox="0 0 320 140" className={className} aria-hidden="true">
        <rect width="320" height="140" fill={isDark ? '#050507' : bg} />
        <defs>
          <radialGradient id={gradId} cx="50%" cy="50%" r="55%">
            <stop offset="0%" stopColor="#fb923c" stopOpacity="0.65" />
            <stop offset="45%" stopColor="#f97316" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#050507" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="320" height="140" fill={`url(#${gradId})`} />
        <ellipse cx="106" cy="70" rx="54" ry="18" transform="rotate(-14 106 70)" fill="none" stroke="#fb923c" strokeWidth="2.5" />
        <circle cx="106" cy="70" r="18" fill="#000000" stroke="#f97316" strokeWidth="2" />
        <rect x="174" y="24" width="114" height="32" rx="9" fill={panel} stroke="#f97316" strokeWidth="1.4" />
        <rect x="188" y="37" width="78" height="6" rx="3" fill="#fb923c" />
        <rect x="164" y="70" width="124" height="42" rx="9" fill="#f97316" fillOpacity="0.18" stroke="#fbbf24" strokeWidth="1.3" />
        <rect x="178" y="84" width="94" height="6" rx="3" fill="#fde68a" />
        <rect x="178" y="96" width="66" height="5" rx="2.5" fill="#fb923c" />
      </svg>
    );
  }

  // Keyword-specific rich illustrations so adjacent cards look distinct
  if (/(travel|trip|vacation|flight|hotel|route|city)/.test(hay)) {
    return (
      <svg viewBox="0 0 320 140" className={className} aria-hidden="true">
        <rect width="320" height="140" fill={bg} />
        <circle cx={155 + shift} cy="70" r="46" fill={panel} stroke={c1} strokeWidth="1.6" />
        <ellipse cx={155 + shift} cy="70" rx="24" ry="46" fill="none" stroke={strokeMuted} strokeWidth="1" />
        <line x1={109 + shift} y1="70" x2={201 + shift} y2="70" stroke={strokeMuted} strokeWidth="1" />
        <path d={`M58 ${94 + shift / 2} Q160 20 262 ${46 - shift / 2}`} fill="none" stroke="#f97316" strokeWidth="2.2" strokeDasharray="4 4" />
        <circle cx="58" cy={94 + shift / 2} r="5" fill={c1} />
        <polygon points={`258,${42 - shift / 2} 272,${46 - shift / 2} 260,${52 - shift / 2}`} fill="#f97316" />
      </svg>
    );
  }

  if (/(film|movie|cinema|video|trailer|director|storyboard|script)/.test(hay)) {
    return (
      <svg viewBox="0 0 320 140" className={className} aria-hidden="true">
        <rect width="320" height="140" fill={bg} />
        <rect x="44" y="20" width="232" height="68" rx="8" fill={panel} stroke={strokeMuted} />
        <polygon points="150,40 176,54 150,68" fill={c1} />
        <rect x="44" y="96" width={70 + (seed % 32)} height="22" rx="4" fill={c1} fillOpacity="0.72" />
        <rect x="132" y="96" width="64" height="22" rx="4" fill={c2} fillOpacity="0.72" />
        <rect x="202" y="96" width="74" height="22" rx="4" fill={strokeMuted} />
        <line x1={92 + (seed % 120)} y1="88" x2={92 + (seed % 120)} y2="124" stroke="#f97316" strokeWidth="2" />
      </svg>
    );
  }

  if (/(music|chord|guitar|piano|drum|beat|song|lyric|audio|synth|sound)/.test(hay)) {
    return (
      <svg viewBox="0 0 320 140" className={className} aria-hidden="true">
        <rect width="320" height="140" fill={bg} />
        <rect x="38" y="22" width="244" height="96" rx="10" fill={panel} stroke={strokeMuted} />
        {Array.from({ length: 12 }).map((_, i) => {
          const h = 16 + ((seed + i * 31) % 58);
          return <rect key={i} x={56 + i * 18} y={76 - h / 2} width="10" height={h} rx="4" fill={i % 2 === 0 ? c1 : c2} fillOpacity="0.88" />;
        })}
      </svg>
    );
  }

  if (/(paradox|timeline|time|history|era|century|future)/.test(hay)) {
    return (
      <svg viewBox="0 0 320 140" className={className} aria-hidden="true">
        <rect width="320" height="140" fill={bg} />
        <circle cx="160" cy="70" r="44" fill={panel} stroke={c1} strokeWidth="2" />
        <circle cx="160" cy="70" r="34" fill="none" stroke={c2} strokeWidth="1.2" strokeDasharray="3 5" />
        <line x1="160" y1="70" x2="160" y2="38" stroke="#f97316" strokeWidth="2.5" strokeLinecap="round" />
        <line x1="160" y1="70" x2={182 + shift / 2} y2={78 - shift / 3} stroke={c1} strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }

  if (/(roast|joke|comedy|meme|pun|insult|funny|laugh)/.test(hay)) {
    return (
      <svg viewBox="0 0 320 140" className={className} aria-hidden="true">
        <rect width="320" height="140" fill={bg} />
        <rect x="64" y="24" width="192" height="74" rx="16" fill={panel} stroke={c1} strokeWidth="2" />
        <polygon points="120,98 136,118 152,98" fill={panel} stroke={c1} strokeWidth="1.5" />
        <circle cx="136" cy="54" r="6" fill={c1} />
        <circle cx="184" cy="54" r="6" fill={c2} />
        <path d={`M132 72 Q160 ${86 + shift / 2} 188 72`} fill="none" stroke="#f97316" strokeWidth="3" strokeLinecap="round" />
      </svg>
    );
  }

  if (/(gift|present|party|celebrate|wish)/.test(hay)) {
    return (
      <svg viewBox="0 0 320 140" className={className} aria-hidden="true">
        <rect width="320" height="140" fill={bg} />
        <rect x="112" y="54" width="96" height="62" rx="8" fill={panel} stroke={c1} strokeWidth="2" />
        <rect x="106" y="42" width="108" height="16" rx="4" fill={c1} fillOpacity="0.25" stroke={c1} strokeWidth="1.8" />
        <rect x="153" y="42" width="14" height="74" fill="#f97316" fillOpacity="0.85" />
        <path d="M160 42 C136 22, 132 42, 160 42 C188 42, 184 22, 160 42" fill="none" stroke="#fbbf24" strokeWidth="2.5" />
      </svg>
    );
  }

  if (/(patent|invent|startup|pitch|business|idea|name)/.test(hay)) {
    return (
      <svg viewBox="0 0 320 140" className={className} aria-hidden="true">
        <rect width="320" height="140" fill={bg} />
        <circle cx="160" cy="56" r="28" fill={c1} fillOpacity="0.2" stroke={c1} strokeWidth="2" />
        <rect x="148" y="86" width="24" height="18" rx="4" fill={panel} stroke={c2} strokeWidth="1.5" />
        <path d="M148 56 L156 68 M172 56 L164 68 M152 46 Q160 36 168 46" fill="none" stroke="#fbbf24" strokeWidth="2" strokeLinecap="round" />
        {[0, 45, 90, 135, 180].map((a) => {
          const rad = ((a - 180) * Math.PI) / 180;
          return <line key={a} x1={160 + Math.cos(rad) * 36} y1={56 + Math.sin(rad) * 36} x2={160 + Math.cos(rad) * 46} y2={56 + Math.sin(rad) * 46} stroke={c1} strokeWidth="2" strokeLinecap="round" />;
        })}
      </svg>
    );
  }

  if (/(board|chess|dice|card|quiz|trivia|riddle|puzzle)/.test(hay)) {
    return (
      <svg viewBox="0 0 320 140" className={className} aria-hidden="true">
        <rect width="320" height="140" fill={bg} />
        <g transform={`rotate(${rot / 2} 160 70)`}>
          <rect x="92" y="28" width="60" height="76" rx="8" fill={panel} stroke={c1} strokeWidth="1.8" transform="rotate(-10 122 66)" />
          <rect x="158" y="34" width="68" height="68" rx="10" fill={c2} fillOpacity="0.2" stroke={c2} strokeWidth="2" transform="rotate(8 192 68)" />
          <circle cx="178" cy="54" r="5" fill={c2} />
          <circle cx="206" cy="54" r="5" fill={c2} />
          <circle cx="192" cy="68" r="5" fill="#f97316" />
          <circle cx="178" cy="82" r="5" fill={c2} />
          <circle cx="206" cy="82" r="5" fill={c2} />
        </g>
      </svg>
    );
  }

  // Distinct seeded variations within AI Writing (4 unique layouts)
  if (cat === 'AI Writing') {
    if (subMode === 0) {
      return (
        <svg viewBox="0 0 320 140" className={className} aria-hidden="true">
          <rect width="320" height="140" fill={bg} />
          <rect x="46" y="18" width="166" height="104" rx="8" fill={panel} stroke={strokeMuted} />
          <rect x="64" y="34" width={72 + (seed % 50)} height="7" rx="3" fill={c1} />
          <rect x="64" y="50" width="126" height="5" rx="2" fill={strokeMuted} />
          <rect x="64" y="62" width="108" height="5" rx="2" fill={strokeMuted} />
          <rect x="64" y="74" width="90" height="5" rx="2" fill={strokeMuted} />
          <rect x="64" y="92" width="64" height="12" rx="4" fill={c2} fillOpacity="0.55" />
          <path d={`M234 94 L276 ${26 + shift / 2} L288 ${36 + shift / 2} L246 102 L226 108 Z`} fill={c1} />
        </svg>
      );
    }
    if (subMode === 1) {
      return (
        <svg viewBox="0 0 320 140" className={className} aria-hidden="true">
          <rect width="320" height="140" fill={bg} />
          {[0, 1, 2].map((i) => (
            <g key={i} transform={`translate(${54 + i * 68}, ${26 + ((seed + i * 7) % 14)})`}>
              <rect width="60" height="84" rx="8" fill={panel} stroke={i === 1 ? c1 : strokeMuted} strokeWidth="1.4" />
              <rect x="10" y="14" width="40" height="6" rx="3" fill={i === 1 ? c1 : c2} />
              <rect x="10" y="28" width="34" height="4" rx="2" fill={strokeMuted} />
              <rect x="10" y="38" width="42" height="4" rx="2" fill={strokeMuted} />
              <rect x="10" y="56" width="28" height="14" rx="4" fill={c1} fillOpacity="0.22" />
            </g>
          ))}
        </svg>
      );
    }
    if (subMode === 2) {
      return (
        <svg viewBox="0 0 320 140" className={className} aria-hidden="true">
          <rect width="320" height="140" fill={bg} />
          <path d="M56 104 C98 44, 152 108, 198 44 T272 52" fill="none" stroke={c1} strokeWidth="3" strokeLinecap="round" />
          <circle cx="56" cy="104" r="7" fill={c2} />
          <circle cx="198" cy="44" r="7" fill={c1} />
          <circle cx="272" cy="52" r="7" fill="#fbbf24" />
          <rect x="44" y="20" width="96" height="24" rx="6" fill={panel} stroke={strokeMuted} />
          <text x="92" y="36" textAnchor="middle" fill={c1} fontSize="11" fontWeight="700" fontFamily="monospace">{badgeCode || 'TX'}</text>
        </svg>
      );
    }
    return (
      <svg viewBox="0 0 320 140" className={className} aria-hidden="true">
        <rect width="320" height="140" fill={bg} />
        <rect x="52" y="24" width="216" height="92" rx="12" fill={panel} stroke={c1} strokeWidth="1.4" />
        <text x="72" y="64" fill={c1} fontSize="28" fontWeight="800" fontFamily="serif">“</text>
        <rect x="98" y="46" width="140" height="7" rx="3" fill={c2} />
        <rect x="98" y="62" width="118" height="5" rx="2.5" fill={strokeMuted} />
        <rect x="98" y="74" width="88" height="5" rx="2.5" fill={strokeMuted} />
        <rect x="192" y="90" width="54" height="14" rx="4" fill={c1} fillOpacity="0.3" />
      </svg>
    );
  }

  // Distinct seeded variations within AI Education (4 unique academic motifs)
  if (cat === 'AI Education') {
    if (subMode === 0) {
      return (
        <svg viewBox="0 0 320 140" className={className} aria-hidden="true">
          <rect width="320" height="140" fill={bg} />
          <polygon points="160,24 244,52 160,80 76,52" fill={c1} fillOpacity="0.24" stroke={c1} strokeWidth="2" />
          <path d="M108 64 V92 C108 102, 212 102, 212 92 V64" fill="none" stroke={c2} strokeWidth="2" />
          <text x="160" y="122" textAnchor="middle" fill={c1} fontSize="11" fontWeight="700" fontFamily="monospace">
            IELTS · CEFR · SAT
          </text>
        </svg>
      );
    }
    if (subMode === 1) {
      return (
        <svg viewBox="0 0 320 140" className={className} aria-hidden="true">
          <rect width="320" height="140" fill={bg} />
          <rect x="48" y="22" width="224" height="96" rx="10" fill={panel} stroke={strokeMuted} />
          <path d={`M66 ${94 - shift / 2} Q118 32 166 72 T254 ${42 + shift / 2}`} fill="none" stroke={c1} strokeWidth="2.8" />
          <circle cx="166" cy="72" r="5" fill={c2} />
          <text x="68" y="42" fill={c2} fontSize="11" fontWeight="700" fontFamily="monospace">∫ f(x) dx = {seed % 99}</text>
        </svg>
      );
    }
    if (subMode === 2) {
      return (
        <svg viewBox="0 0 320 140" className={className} aria-hidden="true">
          <rect width="320" height="140" fill={bg} />
          <circle cx="104" cy="70" r="34" fill="none" stroke={c1} strokeWidth="5" strokeDasharray="150 64" />
          <text x="104" y="75" textAnchor="middle" fill={c1} fontSize="13" fontWeight="800" fontFamily="monospace">{80 + (seed % 19)}%</text>
          <rect x="162" y="34" width="112" height="20" rx="5" fill={panel} stroke={strokeMuted} />
          <rect x="172" y="41" width="70" height="6" rx="3" fill={c1} />
          <rect x="162" y="62" width="112" height="20" rx="5" fill={panel} stroke={c2} />
          <rect x="172" y="69" width="84" height="6" rx="3" fill={c2} />
          <rect x="162" y="90" width="112" height="20" rx="5" fill={panel} stroke={strokeMuted} />
          <rect x="172" y="97" width="54" height="6" rx="3" fill="#fbbf24" />
        </svg>
      );
    }
    return (
      <svg viewBox="0 0 320 140" className={className} aria-hidden="true">
        <rect width="320" height="140" fill={bg} />
        <rect x="52" y="24" width="96" height="92" rx="8" fill={panel} stroke={c1} strokeWidth="1.5" />
        <rect x="172" y="24" width="96" height="92" rx="8" fill={panel} stroke={c2} strokeWidth="1.5" />
        <line x1="68" y1="48" x2="132" y2="48" stroke={c1} strokeWidth="4" strokeLinecap="round" />
        <line x1="68" y1="66" x2="122" y2="66" stroke={strokeMuted} strokeWidth="4" strokeLinecap="round" />
        <line x1="188" y1="48" x2="252" y2="48" stroke={c2} strokeWidth="4" strokeLinecap="round" />
        <line x1="188" y1="66" x2="242" y2="66" stroke={strokeMuted} strokeWidth="4" strokeLinecap="round" />
        <path d="M148 70 L172 70" stroke="#f97316" strokeWidth="2.5" strokeDasharray="3 3" />
      </svg>
    );
  }

  if (cat === 'AI Video Tools') {
    return (
      <svg viewBox="0 0 320 140" className={className} aria-hidden="true">
        <rect width="320" height="140" fill={bg} />
        <rect x="44" y="20" width="232" height="68" rx="8" fill={panel} stroke={strokeMuted} />
        <polygon points="150,40 176,54 150,68" fill={c1} />
        <rect x="44" y="96" width={68 + (seed % 32)} height="22" rx="4" fill={c1} fillOpacity="0.78" />
        <rect x="132" y="96" width="64" height="22" rx="4" fill={c2} fillOpacity="0.78" />
        <rect x="200" y="96" width="76" height="22" rx="4" fill={strokeMuted} />
        <line x1={88 + (seed % 110)} y1="88" x2={88 + (seed % 110)} y2="124" stroke="#f97316" strokeWidth="2.5" />
      </svg>
    );
  }

  if (cat === 'AI Image Studio') {
    return (
      <svg viewBox="0 0 320 140" className={className} aria-hidden="true">
        <rect width="320" height="140" fill={bg} />
        <rect x="48" y="20" width="144" height="100" rx="10" fill={panel} stroke={strokeMuted} />
        <circle cx={96 + shift / 2} cy={48 + (seed % 14)} r="16" fill={c1} fillOpacity="0.88" />
        <path d="M58 108 L104 66 L136 92 L156 76 L182 108 Z" fill={c2} fillOpacity="0.82" />
        {[c1, c2, '#f97316', '#10b981'].map((col, idx) => (
          <rect key={col} x="210" y={26 + idx * 24} width={44 + ((seed + idx * 9) % 24)} height="16" rx="4" fill={col} fillOpacity="0.84" />
        ))}
      </svg>
    );
  }

  if (cat === 'Developer Tools') {
    return (
      <svg viewBox="0 0 320 140" className={className} aria-hidden="true">
        <rect width="320" height="140" fill={bg} />
        <rect x="44" y="20" width="232" height="100" rx="10" fill="#0B0B10" stroke={strokeMuted} />
        <circle cx="62" cy="36" r="3.5" fill="#f43f5e" />
        <circle cx="74" cy="36" r="3.5" fill="#fbbf24" />
        <circle cx="86" cy="36" r="3.5" fill="#10b981" />
        <text x="60" y="64" fill={c1} fontSize="12" fontWeight="700" fontFamily="monospace">&gt; fn {badgeCode.toLowerCase()}(input) {'{'}</text>
        <text x="74" y="84" fill={c2} fontSize="11" fontFamily="monospace">return graph.eval();</text>
        <text x="60" y="102" fill="#A1A1AA" fontSize="12" fontFamily="monospace">{'}'}</text>
      </svg>
    );
  }

  if (cat === 'AI Chat and Characters') {
    return (
      <svg viewBox="0 0 320 140" className={className} aria-hidden="true">
        <rect width="320" height="140" fill={bg} />
        <rect x={40 + (subMode * 6)} y="22" width="152" height="38" rx="10" fill={panel} stroke={c1} strokeWidth="1.5" />
        <rect x={124 - (subMode * 4)} y="76" width="152" height="38" rx="10" fill={c1} fillOpacity="0.2" stroke={c2} strokeWidth="1.5" />
        <circle cx={62 + (subMode * 6)} cy="41" r="8" fill={c1} />
        <rect x={80 + (subMode * 6)} y="37" width="84" height="7" rx="3" fill={strokeMuted} />
        <rect x={142 - (subMode * 4)} y="92" width="108" height="7" rx="3" fill={c2} />
      </svg>
    );
  }

  if (cat === 'Random Generators' || cat === 'Fun and Entertainment' || cat === 'Creative Generators') {
    return (
      <svg viewBox="0 0 320 140" className={className} aria-hidden="true">
        <rect width="320" height="140" fill={bg} />
        {subMode === 0 ? (
          <>
            <circle cx="160" cy="70" r="46" fill={panel} stroke={c1} strokeWidth="2" />
            <path d="M160 24 L160 116 M114 70 L206 70" stroke={strokeMuted} strokeWidth="1.2" />
            <polygon points="160,18 168,32 152,32" fill="#f97316" />
            <circle cx="160" cy="70" r="10" fill={c2} />
          </>
        ) : subMode === 1 ? (
          <>
            <rect x="74" y="30" width="76" height="80" rx="10" fill={panel} stroke={c1} strokeWidth="1.8" transform={`rotate(${-8 + shift / 3} 112 70)`} />
            <rect x="170" y="30" width="76" height="80" rx="10" fill={panel} stroke="#f97316" strokeWidth="1.8" transform={`rotate(${8 - shift / 3} 208 70)`} />
            <circle cx="112" cy="70" r="12" fill={c1} fillOpacity="0.85" />
            <polygon points="208,54 224,84 192,84" fill="#f97316" fillOpacity="0.85" />
          </>
        ) : subMode === 2 ? (
          <>
            {Array.from({ length: 5 }).map((_, i) => (
              <rect
                key={i}
                x={54 + i * 44}
                y={34 + ((seed + i * 17) % 30)}
                width="32"
                height={52 - ((seed + i * 11) % 20)}
                rx="6"
                fill={i % 2 === 0 ? c1 : '#f97316'}
                fillOpacity="0.78"
              />
            ))}
          </>
        ) : (
          <>
            <polygon points={`160,24 ${210 + shift},104 ${110 - shift},104`} fill={c1} fillOpacity="0.22" stroke={c1} strokeWidth="2" />
            <circle cx="160" cy="74" r="18" fill={panel} stroke={c2} strokeWidth="2" />
          </>
        )}
      </svg>
    );
  }

  if (cat === 'AI Productivity') {
    return (
      <svg viewBox="0 0 320 140" className={className} aria-hidden="true">
        <rect width="320" height="140" fill={bg} />
        <rect x="44" y="22" width="72" height="96" rx="8" fill={panel} stroke={strokeMuted} />
        <rect x="124" y="22" width="72" height="96" rx="8" fill={panel} stroke={strokeMuted} />
        <rect x="204" y="22" width="72" height="96" rx="8" fill={panel} stroke={strokeMuted} />
        <rect x="54" y={32 + (seed % 18)} width="52" height="18" rx="4" fill={c1} fillOpacity="0.78" />
        <rect x="134" y={40 + (seed % 22)} width="52" height="24" rx="4" fill={c2} fillOpacity="0.78" />
        <rect x="214" y={30 + (seed % 16)} width="52" height="16" rx="4" fill="#10b981" fillOpacity="0.82" />
      </svg>
    );
  }

  // Physics / AI Experiments cards — 4 seeded distinct patterns
  if (subMode === 0) {
    return (
      <svg viewBox="0 0 320 140" className={className} aria-hidden="true">
        <rect width="320" height="140" fill={bg} />
        <ellipse cx="160" cy="70" rx="88" ry="26" transform={`rotate(${24 + shift} 160 70)`} fill="none" stroke={c1} strokeWidth="1.8" />
        <ellipse cx="160" cy="70" rx="88" ry="26" transform={`rotate(${-24 - shift} 160 70)`} fill="none" stroke={c2} strokeWidth="1.8" />
        <circle cx="160" cy="70" r="10" fill="#f97316" />
        <circle cx="222" cy="52" r="5" fill={c2} />
      </svg>
    );
  }
  if (subMode === 1) {
    return (
      <svg viewBox="0 0 320 140" className={className} aria-hidden="true">
        <rect width="320" height="140" fill={bg} />
        {Array.from({ length: 6 }).map((_, i) => (
          <circle
            key={i}
            cx={64 + i * 38}
            cy={70 + Math.sin(i + seed) * 24}
            r={8 + ((seed + i * 3) % 8)}
            fill={i % 2 === 0 ? c1 : c2}
            fillOpacity="0.75"
          />
        ))}
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 320 140" className={className} aria-hidden="true">
      <rect width="320" height="140" fill={bg} />
      <rect x="44" y="24" width="232" height="92" rx="12" fill={panel} stroke={c1} strokeWidth="1.4" />
      <path d={`M64 88 L112 ${46 + shift / 2} L164 ${76 - shift / 2} L216 42 L256 72`} fill="none" stroke={c1} strokeWidth="2.6" strokeLinejoin="round" />
      <circle cx="164" cy={76 - shift / 2} r="5" fill={c2} />
    </svg>
  );
};

