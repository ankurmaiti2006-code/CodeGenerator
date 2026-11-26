import React, { useState } from 'react';
import Header from './components/Header';
import Hero from './components/Hero';
import Composer from './components/Composer';
import CodeViewer from './components/CodeViewer';
import ResultCards from './components/ResultCards';
import Toast from './components/Toast';
import { useTheme } from './hooks/useTheme';

export default function App() {
  const { isDark, toggleTheme } = useTheme();

  const [prompt, setPrompt] = useState('');
  const [language, setLanguage] = useState('python');
  const [generatedCode, setGeneratedCode] = useState('');
  const [explanation, setExplanation] = useState('');
  const [dependencies, setDependencies] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [toast, setToast] = useState(null);

  const showToast = (message, type = 'info') => {
    setToast({ message, type });
  };

  const handleGenerate = async () => {
    const trimmed = prompt.trim();
    if (!trimmed || trimmed.length < 5) {
      showToast('Please enter a description with at least 5 characters.', 'error');
      return;
    }
    if (trimmed.length > 2000) {
      showToast('Prompt exceeds maximum limit of 2000 characters.', 'error');
      return;
    }

    setIsLoading(true);

    try {
      const response = await fetch('/api/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          prompt: trimmed,
          language,
        }),
      });

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        if (response.status === 429) {
          const retryAfter = response.headers.get('Retry-After');
          const waitMsg = retryAfter ? ` in ${retryAfter}s` : ' in a minute';
          showToast(`Rate limit reached, try again${waitMsg}.`, 'error');
        } else if (response.status === 503) {
          showToast('The AI service is experiencing high demand. Please try again in a few moments.', 'error');
        } else if (response.status === 403) {
          showToast('Security check failed: cross-origin access rejected.', 'error');
        } else {
          const msg = data?.error?.message || 'Server error occurred while generating code.';
          showToast(msg, 'error');
        }
        setIsLoading(false);
        return;
      }

      setGeneratedCode(data.code || '');
      setExplanation(data.explanation || '');
      setDependencies(Array.isArray(data.dependencies) ? data.dependencies : []);

      if (!data.code && data.explanation) {
        showToast('Non-programming request detected. See note below.', 'info');
      } else {
        showToast('Code generated successfully!', 'success');
      }
    } catch (err) {
      showToast('Network error: Could not reach the code generation server.', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="app-container">
      <Header isDark={isDark} toggleTheme={toggleTheme} />

      <main className="main-content">
        <Hero />

        <div className="workspace-grid">
          {/* Left Column: Input Composer */}
          <Composer
            prompt={prompt}
            setPrompt={setPrompt}
            language={language}
            setLanguage={setLanguage}
            onGenerate={handleGenerate}
            isLoading={isLoading}
          />

          {/* Right Column: Code Viewer & Results */}
          <div className="code-panel-container">
            <CodeViewer
              code={generatedCode}
              language={language}
              isLoading={isLoading}
              onCopySuccess={(msg) => showToast(msg, 'success')}
            />

            <ResultCards
              explanation={explanation}
              dependencies={dependencies}
              language={language}
              onNotify={(msg) => showToast(msg, 'success')}
            />
          </div>
        </div>
      </main>

      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}
