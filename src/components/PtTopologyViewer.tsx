import { useState } from 'react';
import type {
  PacketTracerDeviceRole,
  PtTopologyEdge,
  PtTopologyNode,
} from '../../shared/packetTracerTypes';

interface PtTopologyViewerProps {
  nodes: PtTopologyNode[];
  edges: PtTopologyEdge[];
  vlanSummary: string[];
}

const ROLE_META: Record<PacketTracerDeviceRole, { color: string; tag: string }> = {
  router: { color: '#8BC7D8', tag: 'RTR' },
  switch: { color: '#64B99A', tag: 'SW' },
  server: { color: '#D6A75D', tag: 'SRV' },
  pc: { color: '#C5D1DA', tag: 'PC' },
  firewall: { color: '#D97979', tag: 'EDGE' },
  wireless_ap: { color: '#9BAAD8', tag: 'AP' },
  cloud: { color: '#7E92A2', tag: 'WAN' },
};

const EDGE_COLOR: Record<PtTopologyEdge['linkType'], string> = {
  access: '#477F9B',
  trunk: '#8BC7D8',
  serial: '#D6A75D',
  routed: '#64B99A',
  wireless: '#9BAAD8',
};

export function PtTopologyViewer({ nodes, edges, vlanSummary }: PtTopologyViewerProps) {
  const [selectedId, setSelectedId] = useState<string>(nodes[0]?.id || '');
  const selected = nodes.find((n) => n.id === selectedId) || nodes[0];
  const byId = new Map(nodes.map((n) => [n.id, n]));

  return (
    <div className="border border-[#2A3946] bg-[#080C12] p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#8BC7D8]">
          DRAQENOR Instructional Topology Blueprint
        </span>
        <span className="font-mono text-[10px] text-[#A9B8C5]">
          Visual reference only — NOT Cisco Packet Tracer simulator
        </span>
      </div>

      <svg
        viewBox="0 0 600 250"
        className="w-full h-auto bg-[#0B1119] border border-[#2A3946]/80"
        role="img"
        aria-label="Network topology instructional diagram"
      >
        <defs>
          <pattern id="pt-grid" width="30" height="30" patternUnits="userSpaceOnUse">
            <path d="M 30 0 L 0 0 0 30" fill="none" stroke="#18212B" strokeWidth="1" />
          </pattern>
        </defs>
        <rect width="600" height="250" fill="url(#pt-grid)" />

        {/* Edges */}
        {edges.map((edge, idx) => {
          const from = byId.get(edge.from);
          const to = byId.get(edge.to);
          if (!from || !to) return null;
          const mx = (from.x + to.x) / 2;
          const my = (from.y + to.y) / 2;
          const color = EDGE_COLOR[edge.linkType];
          return (
            <g key={`${edge.from}-${edge.to}-${idx}`}>
              <line
                x1={from.x}
                y1={from.y}
                x2={to.x}
                y2={to.y}
                stroke={color}
                strokeWidth={edge.linkType === 'trunk' ? 2.2 : 1.4}
                strokeDasharray={edge.linkType === 'wireless' ? '4 4' : undefined}
              />
              {(edge.label || edge.fromInterface) && (
                <text
                  x={mx}
                  y={my - 4}
                  textAnchor="middle"
                  fill={color}
                  fontSize="7.5"
                  fontFamily="IBM Plex Mono, monospace"
                >
                  {edge.label || `${edge.fromInterface} ↔ ${edge.toInterface}`}
                </text>
              )}
            </g>
          );
        })}

        {/* Nodes */}
        {nodes.map((node) => {
          const active = selected?.id === node.id;
          const meta = ROLE_META[node.role];
          return (
            <g
              key={node.id}
              onClick={() => setSelectedId(node.id)}
              className="cursor-pointer"
            >
              <rect
                x={node.x - 46}
                y={node.y - 21}
                width={92}
                height={42}
                fill={active ? '#1A2633' : '#121B25'}
                stroke={active ? meta.color : '#2A3946'}
                strokeWidth={active ? 1.8 : 1}
              />
              <rect x={node.x - 46} y={node.y - 21} width={3} height={42} fill={meta.color} />
              <text
                x={node.x - 38}
                y={node.y - 8}
                fill={meta.color}
                fontSize="6.5"
                fontFamily="IBM Plex Mono, monospace"
              >
                {meta.tag}
              </text>
              <text
                x={node.x + 2}
                y={node.y - 1}
                textAnchor="middle"
                fill="#F2F6F9"
                fontSize="9"
                fontWeight="600"
                fontFamily="Inter, sans-serif"
              >
                {node.label}
              </text>
              <text
                x={node.x + 2}
                y={node.y + 12}
                textAnchor="middle"
                fill="#A9B8C5"
                fontSize="7.2"
                fontFamily="IBM Plex Mono, monospace"
              >
                {node.vlan || node.ip?.split(' / ')[0] || node.model}
              </text>
            </g>
          );
        })}
      </svg>

      {/* Selected Device Inspector */}
      {selected && (
        <div className="border border-[#2A3946] bg-[#121B25] p-3 grid grid-cols-2 sm:grid-cols-4 gap-3 text-[11px]">
          <div>
            <p className="font-mono text-[9px] uppercase text-[#A9B8C5]">Device / Model</p>
            <p className="text-[#F2F6F9] font-medium mt-0.5">
              {selected.label} · {selected.model}
            </p>
          </div>
          <div>
            <p className="font-mono text-[9px] uppercase text-[#A9B8C5]">IPv4 / Mask</p>
            <p className="font-mono text-[#8BC7D8] mt-0.5">
              {selected.ip ? `${selected.ip} ${selected.subnet || ''}` : 'Layer 2 / Unassigned'}
            </p>
          </div>
          <div>
            <p className="font-mono text-[9px] uppercase text-[#A9B8C5]">Gateway / VLAN</p>
            <p className="font-mono text-[#C5D1DA] mt-0.5">
              {selected.gateway || selected.vlan || 'Default'}
            </p>
          </div>
          <div>
            <p className="font-mono text-[9px] uppercase text-[#A9B8C5]">Links</p>
            <p className="font-mono text-[#C5D1DA] mt-0.5">
              {edges.filter((e) => e.from === selected.id || e.to === selected.id).length} connected
            </p>
          </div>
        </div>
      )}

      {vlanSummary.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {vlanSummary.map((line) => (
            <span
              key={line}
              className="px-2.5 py-1 border border-[#2A3946] bg-[#121B25] font-mono text-[10px] text-[#C5D1DA]"
            >
              {line}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
