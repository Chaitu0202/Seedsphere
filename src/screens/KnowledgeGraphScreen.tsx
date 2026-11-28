import React, { useMemo, useState } from 'react';
import { ArrowRight, RotateCcw, Search, ZoomIn, ZoomOut } from 'lucide-react';
import { useAppState } from '../context/AppStateContext';
import { KNOWLEDGE_EDGES, KNOWLEDGE_NODES } from '../data/seedSphereData';
import { KnowledgeEdge, KnowledgeNode } from '../types/seedsphere';

const NODE_COLORS: Record<KnowledgeNode['type'], string> = {
  seed: '#173B2B',
  crop: '#488D2B',
  soil: '#8C5B3C',
  climate: '#263C91',
  region: '#2E7D8C',
  stress: '#D97706',
  research: '#5B4B8A',
};

export const KnowledgeGraphScreen: React.FC = () => {
  const { openSeedProfile, openRegionProfile, navigate } = useAppState();
  const [selectedNodeId, setSelectedNodeId] = useState<string>('n-swarna');
  const [relationFilter, setRelationFilter] = useState<string>('All');
  const [query, setQuery] = useState('');
  const [zoom, setZoom] = useState(1);

  const positionedNodes = useMemo(() => {
    const cx = 420;
    const cy = 260;
    return KNOWLEDGE_NODES.map((node, i) => {
      const ring = i < 7 ? 1 : i < 14 ? 2 : 3;
      const angle = ((i % 7) / 7) * Math.PI * 2 + ring * 0.4;
      const radius = ring === 1 ? 95 : ring === 2 ? 175 : 235;
      return {
        ...node,
        x: cx + Math.cos(angle) * radius * 1.25,
        y: cy + Math.sin(angle) * radius * 0.85,
      };
    });
  }, []);

  const visibleEdges = useMemo(() => {
    return KNOWLEDGE_EDGES.filter(
      (e) => relationFilter === 'All' || e.relation === relationFilter
    );
  }, [relationFilter]);

  const connectedIds = useMemo(() => {
    const set = new Set<string>([selectedNodeId]);
    visibleEdges.forEach((e) => {
      if (e.source === selectedNodeId) set.add(e.target);
      if (e.target === selectedNodeId) set.add(e.source);
    });
    return set;
  }, [selectedNodeId, visibleEdges]);

  const selectedNode = positionedNodes.find((n) => n.id === selectedNodeId) ?? positionedNodes[0];

  const matchingNodes = useMemo(() => {
    if (!query.trim()) return [];
    const q = query.toLowerCase();
    return positionedNodes.filter((n) => n.label.toLowerCase().includes(q));
  }, [query, positionedNodes]);

  const handleOpenEntity = (node: KnowledgeNode) => {
    if (node.type === 'seed' && node.refId) openSeedProfile(node.refId);
    else if (node.type === 'region' && node.refId) openRegionProfile(node.refId);
    else if (node.type === 'soil') navigate('soil');
    else if (node.type === 'research') navigate('research');
    else navigate('varieties');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-5 pb-28 space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#152A21]">
            Agricultural Knowledge Graph
          </h1>
          <p className="text-xs sm:text-sm text-[#66746B]">
            Explore verified links connecting traditional seeds, crop categories, soil types, environmental stress tolerances, regions, and citations.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(1.5, Number((z + 0.15).toFixed(2))))}
            className="p-2 rounded-xl bg-white border border-[#DCE6D8] cursor-pointer"
            aria-label="Zoom in graph"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.7, Number((z - 0.15).toFixed(2))))}
            className="p-2 rounded-xl bg-white border border-[#DCE6D8] cursor-pointer"
            aria-label="Zoom out graph"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              setZoom(1);
              setRelationFilter('All');
              setSelectedNodeId('n-swarna');
            }}
            className="p-2 rounded-xl bg-white border border-[#DCE6D8] cursor-pointer"
            aria-label="Reset graph"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Search & Relationship Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-[#66746B] absolute left-3.5 top-3" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Find node (e.g. Pokkali, Red Soil, Drought)..."
            className="w-full h-10 pl-10 pr-3 rounded-full bg-white border border-[#DCE6D8] text-xs"
          />
          {matchingNodes.length > 0 && (
            <div className="absolute left-0 right-0 mt-1 rounded-xl bg-white border border-[#DCE6D8] shadow-lg z-20 p-1">
              {matchingNodes.map((n) => (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => {
                    setSelectedNodeId(n.id);
                    setQuery('');
                  }}
                  className="w-full text-left px-3 py-1.5 rounded-lg hover:bg-[#EAF2E5] text-xs cursor-pointer"
                >
                  {n.label} <span className="text-[#66746B]">({n.type})</span>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(['All', 'Grows In', 'Tolerates', 'Requires Soil', 'Belongs To', 'Cited In'] as const).map(
            (rel) => (
              <button
                key={rel}
                type="button"
                onClick={() => setRelationFilter(rel)}
                className={`px-3 py-1.5 rounded-full text-xs font-medium border cursor-pointer ${
                  relationFilter === rel
                    ? 'bg-[#173B2B] text-white border-[#173B2B]'
                    : 'bg-white text-[#152A21] border-[#DCE6D8]'
                }`}
              >
                {rel}
              </button>
            )
          )}
        </div>
      </div>

      {/* Graph Canvas + Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 rounded-3xl bg-white border border-[#DCE6D8] overflow-hidden">
          <svg
            viewBox="0 0 840 520"
            className="w-full h-[380px] sm:h-[470px] bg-[#F8FAF4]"
          >
            <g transform={`translate(${420 * (1 - zoom)}, ${260 * (1 - zoom)}) scale(${zoom})`}>
              {visibleEdges.map((edge: KnowledgeEdge, idx) => {
                const s = positionedNodes.find((n) => n.id === edge.source);
                const t = positionedNodes.find((n) => n.id === edge.target);
                if (!s || !t) return null;
                const active =
                  edge.source === selectedNodeId || edge.target === selectedNodeId;
                return (
                  <g key={idx}>
                    <line
                      x1={s.x}
                      y1={s.y}
                      x2={t.x}
                      y2={t.y}
                      stroke={active ? '#173B2B' : '#DCE6D8'}
                      strokeWidth={active ? 2.2 : 1.1}
                      strokeOpacity={active ? 0.95 : 0.7}
                    />
                    {active && (
                      <text
                        x={(s.x + t.x) / 2}
                        y={(s.y + t.y) / 2 - 4}
                        textAnchor="middle"
                        fontSize="9"
                        fill="#263C91"
                        fontWeight="600"
                      >
                        {edge.relation}
                      </text>
                    )}
                  </g>
                );
              })}

              {positionedNodes.map((node) => {
                const isSelected = node.id === selectedNodeId;
                const isConnected = connectedIds.has(node.id);
                return (
                  <g
                    key={node.id}
                    onClick={() => setSelectedNodeId(node.id)}
                    style={{ cursor: 'pointer', opacity: isConnected ? 1 : 0.35 }}
                  >
                    <circle
                      cx={node.x}
                      cy={node.y}
                      r={isSelected ? 22 : 16}
                      fill={NODE_COLORS[node.type]}
                      stroke={isSelected ? '#76B943' : '#FFFFFF'}
                      strokeWidth={isSelected ? 3.5 : 2}
                    />
                    <text
                      x={node.x}
                      y={node.y + 30}
                      textAnchor="middle"
                      fontSize="10.5"
                      fontWeight={isSelected ? '700' : '500'}
                      fill="#152A21"
                    >
                      {node.label}
                    </text>
                  </g>
                );
              })}
            </g>
          </svg>
        </div>

        <aside className="lg:col-span-4 rounded-3xl bg-white border border-[#DCE6D8] p-5 space-y-4">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wide text-[#488D2B]">
              {selectedNode.type} node
            </span>
            <h2 className="font-display text-xl font-bold text-[#152A21] mt-0.5">
              {selectedNode.label}
            </h2>
            <p className="text-xs text-[#66746B] mt-1 leading-relaxed">
              {selectedNode.summary}
            </p>
          </div>

          <div className="space-y-2">
            <h3 className="text-xs font-semibold text-[#152A21]">
              Connected Relationships ({visibleEdges.filter((e) => e.source === selectedNode.id || e.target === selectedNode.id).length})
            </h3>
            <div className="space-y-1.5 max-h-56 overflow-y-auto">
              {visibleEdges
                .filter((e) => e.source === selectedNode.id || e.target === selectedNode.id)
                .map((e, i) => {
                  const otherId = e.source === selectedNode.id ? e.target : e.source;
                  const other = positionedNodes.find((n) => n.id === otherId);
                  if (!other) return null;
                  return (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setSelectedNodeId(other.id)}
                      className="w-full rounded-xl bg-[#F8FAF4] border border-[#DCE6D8] px-3 py-2 flex items-center justify-between text-xs text-left hover:bg-[#EAF2E5] cursor-pointer"
                    >
                      <span className="font-medium text-[#152A21]">{other.label}</span>
                      <span className="text-[#263C91] font-semibold">{e.relation}</span>
                    </button>
                  );
                })}
            </div>
          </div>

          <button
            type="button"
            onClick={() => handleOpenEntity(selectedNode)}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#173B2B] text-white text-xs font-semibold hover:bg-[#1f4f3a] cursor-pointer"
          >
            <span>Open {selectedNode.label} Module</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </aside>
      </div>
    </div>
  );
};
