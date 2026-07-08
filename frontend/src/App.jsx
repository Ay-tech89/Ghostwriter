import React, { useState, useEffect, useCallback } from 'react';
import Sidebar from './components/Sidebar.jsx';
import NarrativeCard from './components/NarrativeCard.jsx';
import DependencyGraph from './components/DependencyGraph.jsx';

const API_BASE = '/api';

export default function App() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeFile, setActiveFile] = useState(null);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [graphVisible, setGraphVisible] = useState(true);

  const fetchAnalysis = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE}/analysis`);
      if (!res.ok) throw new Error(`Server error: ${res.status}`);
      const json = await res.json();
      setData(json);
      setError(null);

      if (!activeFile && json.files) {
        const firstFile = Object.keys(json.files)[0];
        if (firstFile) setActiveFile(firstFile);
      }
    } catch (err) {
      setError(err.message);
    }
  }, [activeFile]);

  useEffect(() => {
    setLoading(true);
    fetchAnalysis().finally(() => setLoading(false));
  }, []);

  const handleFileSelect = (filePath) => {
    setActiveFile(filePath);
    const card = document.getElementById(`card-${filePath}`);
    if (card) card.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  if (loading) {
    return (
      <div className="loading">
        <div className="loading__spinner" />
        <div className="loading__text">Scanning codebase...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="error-state">
        <div className="error-state__icon">⚠️</div>
        <div className="error-state__message">{error}</div>
        <button className="error-state__retry" onClick={() => {
          setError(null);
          setLoading(true);
          fetchAnalysis().finally(() => setLoading(false));
        }}>
          Retry
        </button>
      </div>
    );
  }

  const activeFileData = data?.files?.[activeFile];

  return (
    <div className="app-shell">
      <header className="app-header" id="app-header">
        <div className="app-header__logo">
          <span className="app-header__logo-ghost">👻</span>
          <span>GHOSTWRITER</span>
          {data?.meta?.projectName && (
            <span className="app-header__file-count">
              / {data.meta.projectName} · {data.meta.totalFiles} files
            </span>
          )}
        </div>

        <div className="app-header__meta">
          <button
            className={`graph-toggle ${graphVisible ? 'graph-toggle--active' : ''}`}
            onClick={() => setGraphVisible(!graphVisible)}
            id="graph-toggle"
          >
            ⟁ Graph
          </button>
        </div>
      </header>

      <div className="app-body">
        <Sidebar
          fileTree={data?.fileTree}
          activeFile={activeFile}
          onFileSelect={handleFileSelect}
          collapsed={sidebarCollapsed}
          onToggle={() => setSidebarCollapsed(!sidebarCollapsed)}
        />

        <main className="main-content" id="main-content">
          {activeFileData ? (
            <NarrativeCard fileData={activeFileData} />
          ) : (
            <div className="welcome">
              <div className="welcome__ghost">👻</div>
              <h1 className="welcome__title">Welcome to Ghostwriter</h1>
              <p className="welcome__sub">
                Select a file from the sidebar to see its narrative walkthrough.
              </p>
            </div>
          )}
        </main>

        <DependencyGraph
          graph={data?.graph}
          activeFile={activeFile}
          onNodeClick={handleFileSelect}
          collapsed={!graphVisible}
          onToggle={() => setGraphVisible(false)}
        />
      </div>
    </div>
  );
}
