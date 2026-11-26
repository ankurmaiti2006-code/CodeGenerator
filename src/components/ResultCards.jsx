import React, { useState } from 'react';

const PKG_INSTALL_PREFIX = {
  python: 'pip install',
  javascript: 'npm install',
  typescript: 'npm install',
  go: 'go get',
  cpp: 'vcpkg install',
};

export default function ResultCards({
  explanation,
  dependencies,
  language,
  onNotify,
}) {
  const [copiedInstall, setCopiedInstall] = useState(false);

  if (!explanation && (!dependencies || dependencies.length === 0)) {
    return null;
  }

  const prefix = PKG_INSTALL_PREFIX[language] || 'pip install';
  const hasDependencies = Array.isArray(dependencies) && dependencies.length > 0;
  const installCommand = hasDependencies ? `${prefix} ${dependencies.join(' ')}` : '';

  const handleCopyInstall = async () => {
    if (!installCommand) return;
    try {
      await navigator.clipboard.writeText(installCommand);
      setCopiedInstall(true);
      if (onNotify) onNotify('Install command copied');
      setTimeout(() => setCopiedInstall(false), 2000);
    } catch {
      // Fallback
      setCopiedInstall(true);
      setTimeout(() => setCopiedInstall(false), 2000);
    }
  };

  return (
    <div className="result-cards-wrapper reveal-on-load">
      {/* How It Works Explanation Card */}
      {explanation && (
        <div className="result-card">
          <div className="result-card-header">
            <div className="result-card-title">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10" />
                <line x1="12" y1="16" x2="12" y2="12" />
                <line x1="12" y1="8" x2="12.01" y2="8" />
              </svg>
              <span>How it works</span>
            </div>
          </div>
          <p className="result-card-body">{explanation}</p>
        </div>
      )}

      {/* Dependencies & Install Command Card */}
      <div className="result-card">
        <div className="result-card-header">
          <div className="result-card-title">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
              <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
              <line x1="12" y1="22.08" x2="12" y2="12" />
            </svg>
            <span>Dependencies</span>
          </div>

          {hasDependencies && installCommand && (
            <button
              type="button"
              className={`copy-install-btn ${copiedInstall ? 'copied' : ''}`}
              onClick={handleCopyInstall}
              aria-label="Copy package install command"
            >
              {copiedInstall ? (
                <>
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                  </svg>
                  <span>Copy install command</span>
                </>
              )}
            </button>
          )}
        </div>

        <div className="dependencies-content">
          {hasDependencies ? (
            <div className="deps-tags-list">
              {dependencies.map((dep, index) => (
                <span key={index} className="dep-tag">
                  {dep}
                </span>
              ))}
            </div>
          ) : (
            <span className="no-deps-text">
              Standard library only (no external packages required)
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
