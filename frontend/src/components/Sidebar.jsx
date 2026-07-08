import React, { useState, useMemo } from 'react';

const FILE_ICONS = {
  '.js': '⬡', '.jsx': '⚛', '.ts': '🔷', '.tsx': '⚛',
  '.py': '🐍', '.go': '🔵', '.rs': '🦀', '.java': '☕',
  '.css': '🎨', '.scss': '🎨', '.html': '🌐',
  '.json': '📋', '.yaml': '📋', '.yml': '📋', '.toml': '📋',
  '.md': '📝', '.sql': '🗃️', '.sh': '⚙️',
  '.vue': '💚', '.svelte': '🔥',
};

function getFileIcon(extension) {
  return FILE_ICONS[extension] || '📄';
}

function TreeNode({ node, activeFile, onFileSelect, depth = 0 }) {
  const [expanded, setExpanded] = useState(depth < 2);

  if (node.type === 'file') {
    const isActive = activeFile === node.path;
    return (
      <div className="tree-item">
        <div
          className={`tree-item__row ${isActive ? 'tree-item__row--active' : ''}`}
          style={{ paddingLeft: `${14 + depth * 14}px` }}
          onClick={() => onFileSelect(node.path)}
          title={node.path}
        >
          <span className="tree-item__icon">{getFileIcon(node.extension)}</span>
          <span className="tree-item__name">{node.name}</span>
        </div>
      </div>
    );
  }

  return (
    <div className="tree-item">
      <div
        className="tree-item__row"
        style={{ paddingLeft: `${14 + depth * 14}px` }}
        onClick={() => setExpanded(!expanded)}
      >
        <span className={`tree-item__chevron ${expanded ? 'tree-item__chevron--open' : ''}`}>
          ▶
        </span>
        <span className="tree-item__icon">📁</span>
        <span className="tree-item__name">{node.name}</span>
        {node.fileCount > 0 && (
          <span className="tree-item__badge">{node.fileCount}</span>
        )}
      </div>
      {expanded && node.children && (
        <div className="tree-item__children">
          {node.children.map((child, i) => (
            <TreeNode
              key={child.path || i}
              node={child}
              activeFile={activeFile}
              onFileSelect={onFileSelect}
              depth={depth + 1}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export default function Sidebar({ fileTree, activeFile, onFileSelect, collapsed, onToggle }) {
  const [search, setSearch] = useState('');

  const filteredTree = useMemo(() => {
    if (!search.trim() || !fileTree) return fileTree;
    return filterTree(fileTree, search.toLowerCase());
  }, [fileTree, search]);

  function filterTree(node, query) {
    if (node.type === 'file') {
      return node.name.toLowerCase().includes(query) ? node : null;
    }
    if (!node.children) return null;
    const filteredChildren = node.children
      .map(child => filterTree(child, query))
      .filter(Boolean);
    if (filteredChildren.length === 0) return null;
    return { ...node, children: filteredChildren };
  }

  if (collapsed) {
    return (
      <div className="sidebar sidebar--collapsed">
        <div className="sidebar__header">
          <button className="sidebar__toggle" onClick={onToggle} title="Expand sidebar">
            ▶
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="sidebar">
      <div className="sidebar__header">
        <span className="sidebar__title">Explorer</span>
        <button className="sidebar__toggle" onClick={onToggle} title="Collapse sidebar">
          ◀
        </button>
      </div>

      <div className="sidebar__search">
        <input
          type="text"
          className="sidebar__search-input"
          placeholder="Search files..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          id="sidebar-search"
        />
      </div>

      <div className="sidebar__tree">
        {filteredTree && filteredTree.children ? (
          filteredTree.children.map((child, i) => (
            <TreeNode
              key={child.path || i}
              node={child}
              activeFile={activeFile}
              onFileSelect={onFileSelect}
            />
          ))
        ) : (
          <div className="sidebar__empty">
            {search ? 'No matching files' : 'No files scanned'}
          </div>
        )}
      </div>
    </div>
  );
}
