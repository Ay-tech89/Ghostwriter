import React, { useRef, useEffect, useState, useCallback } from 'react';

const ROLE_COLORS = {
  'Router': '#22d3ee',
  'Controller': '#a78bfa',
  'Middleware': '#f59e0b',
  'Service': '#34d399',
  'Model': '#f87171',
  'Utility': '#94a3b8',
  'Config': '#fbbf24',
  'Component': '#818cf8',
  'Hook': '#c084fc',
  'State': '#e879f9',
  'Page': '#38bdf8',
  'API Client': '#2dd4bf',
  'Auth': '#fb923c',
  'Database': '#f472b6',
  'Application Core': '#22d3ee',
  'Entry Point': '#4ade80',
  'Styles': '#f9a8d4',
  'Types': '#7dd3fc',
  'Module': '#64748b',
};

function getNodeColor(role) {
  return ROLE_COLORS[role] || '#64748b';
}

export default function DependencyGraph({ graph, activeFile, onNodeClick, collapsed, onToggle }) {
  const svgRef = useRef(null);
  const [nodes, setNodes] = useState([]);
  const [hoveredNode, setHoveredNode] = useState(null);

  // Initialize node positions with force-directed layout
  useEffect(() => {
    if (!graph || !graph.nodes || graph.nodes.length === 0) return;

    const width = 300;
    const height = 560;
    const centerX = width / 2;
    const centerY = height / 2;

    const positioned = graph.nodes.map((node, i) => {
      const angle = (i / graph.nodes.length) * Math.PI * 2;
      const radius = Math.min(width, height) * 0.35;
      return {
        ...node,
        x: centerX + Math.cos(angle) * radius + (Math.random() - 0.5) * 20,
        y: centerY + Math.sin(angle) * radius + (Math.random() - 0.5) * 20,
        vx: 0,
        vy: 0,
      };
    });

    // Force simulation (60 iterations)
    for (let iter = 0; iter < 60; iter++) {
      for (let i = 0; i < positioned.length; i++) {
        for (let j = i + 1; j < positioned.length; j++) {
          const dx = positioned[j].x - positioned[i].x;
          const dy = positioned[j].y - positioned[i].y;
          const dist = Math.sqrt(dx * dx + dy * dy) || 1;
          const force = 800 / (dist * dist);
          const fx = (dx / dist) * force;
          const fy = (dy / dist) * force;
          positioned[i].vx -= fx;
          positioned[i].vy -= fy;
          positioned[j].vx += fx;
          positioned[j].vy += fy;
        }
      }

      for (const edge of (graph.edges || [])) {
        const source = positioned.find(n => n.id === edge.source);
        const target = positioned.find(n => n.id === edge.target);
        if (source && target) {
          const dx = target.x - source.x;
          const dy = target.y - source.y;
          const dist = Math.sqrt(dx * dx + dy * dy) || 1;
          const force = (dist - 80) * 0.03;
          const fx = (dx / dist) * force;
          const fy = (dy / dist) * force;
          source.vx += fx;
          source.vy += fy;
          target.vx -= fx;
          target.vy -= fy;
        }
      }

      for (const node of positioned) {
        node.vx += (centerX - node.x) * 0.005;
        node.vy += (centerY - node.y) * 0.005;
      }

      for (const node of positioned) {
        node.x += node.vx * 0.3;
        node.y += node.vy * 0.3;
        node.vx *= 0.8;
        node.vy *= 0.8;
        node.x = Math.max(30, Math.min(width - 30, node.x));
        node.y = Math.max(30, Math.min(height - 30, node.y));
      }
    }

    setNodes(positioned);
  }, [graph]);

  const connectedNodes = useCallback((nodeId) => {
    if (!graph?.edges) return new Set();
    const connected = new Set();
    for (const edge of graph.edges) {
      if (edge.source === nodeId) connected.add(edge.target);
      if (edge.target === nodeId) connected.add(edge.source);
    }
    connected.add(nodeId);
    return connected;
  }, [graph]);

  if (collapsed) return null;

  const highlightSet = hoveredNode ? connectedNodes(hoveredNode) : null;

  return (
    <div className="graph-panel" id="dependency-graph">
      <div className="graph-panel__header">
        <span className="graph-panel__title">Dependency Graph</span>
        <button className="sidebar__toggle" onClick={onToggle} title="Close graph">
          ✕
        </button>
      </div>

      <div className="graph-panel__canvas">
        {nodes.length === 0 ? (
          <div className="graph-panel__empty">No dependency data</div>
        ) : (
          <svg ref={svgRef} viewBox="0 0 300 560" preserveAspectRatio="xMidYMid meet">
            {(graph?.edges || []).map((edge, i) => {
              const source = nodes.find(n => n.id === edge.source);
              const target = nodes.find(n => n.id === edge.target);
              if (!source || !target) return null;

              const isHighlighted = highlightSet &&
                (highlightSet.has(edge.source) && highlightSet.has(edge.target));
              const isActive = activeFile === edge.source || activeFile === edge.target;

              return (
                <line
                  key={i}
                  className="dep-edge"
                  x1={source.x}
                  y1={source.y}
                  x2={target.x}
                  y2={target.y}
                  style={{
                    opacity: highlightSet ? (isHighlighted ? 0.6 : 0.08) : (isActive ? 0.6 : 0.2),
                    strokeWidth: isActive || isHighlighted ? 1.5 : 1,
                  }}
                />
              );
            })}

            {nodes.map((node) => {
              const color = getNodeColor(node.role);
              const isActive = activeFile === node.id;
              const isHighlighted = highlightSet ? highlightSet.has(node.id) : true;
              const dimmed = highlightSet && !isHighlighted;

              return (
                <g
                  key={node.id}
                  className="dep-node"
                  onClick={() => onNodeClick(node.id)}
                  onMouseEnter={() => setHoveredNode(node.id)}
                  onMouseLeave={() => setHoveredNode(null)}
                  style={{ opacity: dimmed ? 0.1 : 1 }}
                >
                  <circle
                    className="dep-node__circle"
                    cx={node.x}
                    cy={node.y}
                    r={isActive ? 6 : 4}
                    fill={color}
                    stroke={isActive ? '#fff' : 'none'}
                    strokeWidth={isActive ? 1 : 0}
                  />
                  <text
                    className="dep-node__label"
                    x={node.x}
                    y={node.y + 14}
                    textAnchor="middle"
                    style={{
                      fill: isActive ? '#fff' : undefined,
                      fontWeight: isActive ? '600' : '400',
                    }}
                  >
                    {node.label.length > 14 ? node.label.slice(0, 12) + '…' : node.label}
                  </text>
                </g>
              );
            })}
          </svg>
        )}
      </div>
    </div>
  );
}
