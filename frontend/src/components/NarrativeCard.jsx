import React from 'react';

export default function NarrativeCard({ fileData }) {
  if (!fileData) return null;

  const {
    name, path: filePath, role, complexity,
    narratedResponsibility,
    narratedFlow,
    narratedConnections,
    exports: fileExports, functions, classes,
    dependencies, dependents,
  } = fileData;

  return (
    <div className="narrative-card" id={`card-${filePath}`}>
      <div className="narrative-card__header">
        <h2 className="narrative-card__filename">{name}</h2>
        <div className="narrative-card__badges">
          <span className="narrative-card__role-badge">{role}</span>
          {complexity && (
            <span className={`complexity-badge complexity-badge--${complexity}`}>
              {complexity}
            </span>
          )}
        </div>
      </div>

      {narratedResponsibility && (
        <div className="narrative-card__responsibility">
          {narratedResponsibility}
        </div>
      )}

      {narratedFlow && (
        <div className="narrative-card__section">
          <h3 className="narrative-card__section-title">Narrative Flow</h3>
          <div className="narrative-card__flow">{narratedFlow}</div>
        </div>
      )}

      {dependencies && dependencies.length > 0 && (
        <div className="narrative-card__section">
          <h3 className="narrative-card__section-title">
            Dependencies <span className="narrative-card__count">{dependencies.length}</span>
          </h3>
          <ul className="narrative-card__dep-list">
            {dependencies.map((dep, i) => (
              <li key={i} className="narrative-card__dep-item">
                <span className="narrative-card__dep-source">{dep.source}</span>
                <span className="narrative-card__dep-desc">{dep.description}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {fileExports && fileExports.length > 0 && (
        <div className="narrative-card__section">
          <h3 className="narrative-card__section-title">Exports</h3>
          <div className="narrative-card__exports">
            {fileExports.map((exp, i) => (
              <span key={i} className="narrative-card__export-chip">{exp}</span>
            ))}
          </div>
        </div>
      )}

      {functions && functions.length > 0 && (
        <div className="narrative-card__section">
          <h3 className="narrative-card__section-title">
            Functions <span className="narrative-card__count">{functions.length}</span>
          </h3>
          <div className="narrative-card__exports">
            {functions.map((fn, i) => (
              <span key={i} className="narrative-card__export-chip">{fn}()</span>
            ))}
          </div>
        </div>
      )}

      {classes && classes.length > 0 && (
        <div className="narrative-card__section">
          <h3 className="narrative-card__section-title">Classes</h3>
          <div className="narrative-card__exports">
            {classes.map((cls, i) => (
              <span key={i} className="narrative-card__export-chip">{cls}</span>
            ))}
          </div>
        </div>
      )}

      {dependents && dependents.length > 0 && (
        <div className="narrative-card__section">
          <h3 className="narrative-card__section-title">
            Used By <span className="narrative-card__count">{dependents.length}</span>
          </h3>
          <div className="narrative-card__connections">
            {narratedConnections && narratedConnections.length > 0
              ? narratedConnections.map((conn, i) => (
                  <div key={i} className="narrative-card__connection">{conn}</div>
                ))
              : dependents.map((dep, i) => (
                  <div key={i} className="narrative-card__connection">← {dep.file}</div>
                ))
            }
          </div>
        </div>
      )}

      <div className="narrative-card__filepath">{filePath}</div>
    </div>
  );
}
