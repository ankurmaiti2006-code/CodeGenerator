import React, { useState, useEffect, useRef } from 'react';
import Prism from 'prismjs';
import 'prismjs/components/prism-python';
import 'prismjs/components/prism-javascript';
import 'prismjs/components/prism-typescript';
import 'prismjs/components/prism-java';
import 'prismjs/components/prism-c';
import 'prismjs/components/prism-cpp';
import 'prismjs/components/prism-sql';
import 'prismjs/components/prism-go';

const LANGUAGE_FILENAMES = {
  python: 'generated.py',
  javascript: 'generated.js',
  typescript: 'generated.ts',
  java: 'Generated.java',
  cpp: 'generated.cpp',
  c: 'generated.c',
  sql: 'generated.sql',
  go: 'generated.go',
};

const PRISM_LANG_MAP = {
  python: 'python',
  javascript: 'javascript',
  typescript: 'typescript',
  java: 'java',
  cpp: 'cpp',
  c: 'c',
  sql: 'sql',
  go: 'go',
};

export default function CodeViewer({
  code,
  language,
  isLoading,
  onCopySuccess,
}) {
  const [copied, setCopied] = useState(false);
  const [animatingCode, setAnimatingCode] = useState(false);
  const codeRef = useRef(null);

  const filename = LANGUAGE_FILENAMES[language] || 'generated.py';
  const prismLang = PRISM_LANG_MAP[language] || 'python';

  // Highlight syntax on code or language change
  useEffect(() => {
    if (code && codeRef.current) {
      Prism.highlightElement(codeRef.current);
      setAnimatingCode(true);
      const timer = setTimeout(() => setAnimatingCode(false), 400);
      return () => clearTimeout(timer);
    }
  }, [code, language]);

  // Handle Copy to clipboard
  const handleCopy = async () => {
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      if (onCopySuccess) onCopySuccess('Code copied to clipboard');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback
      const ta = document.createElement('textarea');
      ta.value = code;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  // Handle Download file
  const handleDownload = () => {
    if (!code) return;
    const blob = new Blob([code], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    if (onCopySuccess) onCopySuccess(`Downloaded ${filename}`);
  };

  // Generate line numbers
  const lines = (code || '').split('\n');
  const lineCount = lines.length || 1;
  const lineNumbers = Array.from({ length: lineCount }, (_, i) => i + 1);

  return (
    <div className="code-window reveal-on-load">
      {/* Title Bar */}
      <div className="code-window-header">
        <div className="code-window-left">
          <div className="traffic-dots" aria-hidden="true">
            <span className="traffic-dot red" />
            <span className="traffic-dot yellow" />
            <span className="traffic-dot green" />
          </div>
          <div className="file-tab">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M13 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z" />
              <polyline points="13 2 13 9 20 9" />
            </svg>
            <span>{filename}</span>
          </div>
        </div>

        {code && !isLoading && (
          <div className="code-window-actions">
            <button
              type="button"
              className={`code-action-btn ${copied ? 'copied' : ''}`}
              onClick={handleCopy}
              aria-label={copied ? 'Code copied' : 'Copy code to clipboard'}
            >
              {copied ? (
                <>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                  </svg>
                  <span>Copy</span>
                </>
              )}
            </button>

            <button
              type="button"
              className="code-action-btn"
              onClick={handleDownload}
              aria-label={`Download ${filename}`}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="7 10 12 15 17 10" />
                <line x1="12" y1="15" x2="12" y2="3" />
              </svg>
              <span>Download</span>
            </button>
          </div>
        )}
      </div>

      {/* Code Editor Body */}
      <div className="code-content-wrapper">
        {isLoading ? (
          /* Shimmer Skeleton */
          <div className="code-skeleton-wrapper" aria-label="Loading generated code">
            <div className="skeleton-line" style={{ width: '45%' }} />
            <div className="skeleton-line" style={{ width: '70%' }} />
            <div className="skeleton-line" style={{ width: '85%' }} />
            <div className="skeleton-line" style={{ width: '60%' }} />
            <div className="skeleton-line" style={{ width: '90%' }} />
            <div className="skeleton-line" style={{ width: '40%' }} />
            <div className="skeleton-line" style={{ width: '75%' }} />
            <div className="skeleton-line" style={{ width: '55%' }} />
          </div>
        ) : code ? (
          /* Highlighted Code with Line Numbers */
          <>
            <div className="line-numbers-col" aria-hidden="true">
              {lineNumbers.map((num) => (
                <div key={num}>{num}</div>
              ))}
            </div>
            <pre className={`code-display-block ${animatingCode ? 'code-typewriter-enter' : ''}`}>
              <code ref={codeRef} className={`language-${prismLang}`}>
                {code}
              </code>
            </pre>
          </>
        ) : (
          /* Empty State */
          <div className="code-empty-state">
            <div className="empty-state-icon">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="16 18 22 12 16 6" />
                <polyline points="8 6 2 12 8 18" />
              </svg>
            </div>
            <div className="empty-state-title">No code generated yet</div>
            <div className="empty-state-text">
              Describe what code you need on the left, pick your target language, and click "Generate code".
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
