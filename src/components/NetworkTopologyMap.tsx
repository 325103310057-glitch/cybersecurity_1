import { useState } from 'react';
import type { LabTopologyEdge, LabTopologyNode } from '../../shared/cyberLabTypes';

interface NetworkTopologyMapProps {
  nodes: LabTopologyNode[];
  edges: LabTopologyEdge[];
}

const ROLE_COLOR: Record<LabTopologyNode['role'], string> = {
  attacker: '#D97979',
  firewall: '#D6A75D',
  web: '#8BC7D8',
  dns: '#8BC7D8',
  db: '#64B99A',
  siem: '#8BC7D8',
  workstation: '#C5D1DA',
};

export function NetworkTopologyMap({ nodes, edges }: NetworkTopologyMapProps) {
  const [selectedId, setSelectedId] = useState<string>(nodes[0]?.id || '');
  const selected = nodes.find((n) => n.id === selectedId);
  const byId = new Map(nodes.map((n) => [n.id, n]));

  return (
    <div className="border border-[#2A3946] bg-[#080C12] p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#8BC7D8]">
          Interactive Topology Map
        </span>
        <span className="font-mono text-[10px] text-[#A9B8C5]">
          Click any host to inspect
        </span>
      </div>

      <svg
        viewBox="0 0 600 240"
        className="w-full h-auto bg-[#0B1119] border border-[#2A3946]/80"
        role="img"
        aria-label="Network topology diagram"
      >
        {/* Subtle architectural grid */}
        <defs>
          <pattern id="topo-grid" width="30" height="30" patternUnits="userSpaceOnUse">
            <path d="M 30 0 L 0 0 0 30" fill="none" stroke="#18212B" strokeWidth="1" />
          </pattern>
        </defs>
        <rect width="600" height="240" fill="url(#topo-grid)" />

        {/* Edges */}
        {edges.map((edge, idx) => {
          const from = byId.get(edge.from);
          const to = byId.get(edge.to);
          if (!from || !to) return null;
          const mx = (from.x + to.x) / 2;
          const my = (from.y + to.y) / 2;
          return (
            <g key={`${edge.from}-${edge.to}-${idx}`}>
              <line
                x1={from.x}
                y1={from.y}
                x2={to.x}
                y2={to.y}
                stroke={edge.suspicious ? '#D97979' : '#2A3946'}
                strokeWidth={edge.suspicious ? 1.8 : 1.2}
                strokeDasharray={edge.suspicious ? '5 4' : undefined}
              />
              <text
                x={mx}
                y={my - 5}
                textAnchor="middle"
                fill={edge.suspicious ? '#D97979' : '#A9B8C5'}
                fontSize="8.5"
                fontFamily="IBM Plex Mono, monospace"
              >
                {edge.protocol}
              </text>
            </g>
          );
        })}

        {/* Nodes */}
        {nodes.map((node) => {
          const active = node.id === selectedId;
          const accent = ROLE_COLOR[node.role];
          return (
            <g
              key={node.id}
              onClick={() => setSelectedId(node.id)}
              className="cursor-pointer"
            >
              <rect
                x={node.x - 46}
                y={node.y - 22}
                width={92}
                height={44}
                fill={active ? '#18212B' : '#121B25'}
                stroke={active ? accent : '#2A3946'}
                strokeWidth={active ? 1.8 : 1}
              />
              <rect x={node.x - 46} y={node.y - 22} width={3} height={44} fill={accent} />
              <text
                x={node.x + 2}
                y={node.y - 4}
                textAnchor="middle"
                fill="#F2F6F9"
                fontSize="9.5"
                fontWeight="600"
                fontFamily="Inter, sans-serif"
              >
                {node.label}
              </text>
              <text
                x={node.x + 2}
                y={node.y + 11}
                textAnchor="middle"
                fill="#A9B8C5"
                fontSize="8.5"
                fontFamily="IBM Plex Mono, monospace"
              >
                {node.ip}
              </text>
            </g>
          );
        })}
      </svg>

      {selected && (
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs border-t border-[#2A3946] pt-2.5">
          <div className="space-y-0.5">
            <span className="font-medium text-[#F2F6F9]">{selected.label}</span>{' '}
            <span className="font-mono text-[#8BC7D8]">{selected.ip}</span>
          </div>
          <span className="text-[#A9B8C5]">{selected.note}</span>
        </div>
      )}
    </div>
  );
}
