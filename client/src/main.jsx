import React, { Component } from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { cssGen } from './theme';

class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null, info: null };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }
  componentDidCatch(error, info) {
    console.error('React Error:', error, info);
    this.setState({ info });
  }
  render() {
    if (this.state.hasError) {
      return (
        <div style={{ padding: 32, textAlign: 'center', maxWidth: 420, margin: '0 auto', fontFamily: 'sans-serif' }}>
          <div style={{ fontSize: 10, color: '#FF1744', letterSpacing: 2, fontWeight: 700 }}>ОШИБКА РЕНДЕРА</div>
          <div style={{ fontSize: 13, color: '#1A1D26', marginTop: 12, wordBreak: 'break-word', textAlign: 'left', background: '#FFF0F0', padding: 12, borderRadius: 8, border: '1px solid #FF1744' }}>
            {String(this.state.error)}
          </div>
          {this.state.info?.componentStack && (
            <div style={{ fontSize: 10, color: '#6B7280', marginTop: 8, textAlign: 'left', background: '#F5F5F5', padding: 8, borderRadius: 6 }}>
              {this.state.info.componentStack.toString().substring(0, 500)}
            </div>
          )}
          <button onClick={() => this.setState({ hasError: false, error: null, info: null })}
            style={{ marginTop: 16, background: '#7C3AED', border: 'none', borderRadius: 8, padding: '10px 24px', color: '#fff', fontSize: 13, fontWeight: 700, cursor: 'pointer', letterSpacing: 1 }}>
            ПОПРОБОВАТЬ СНОВА
          </button>
          <button onClick={() => { try { localStorage.clear(); } catch {} location.reload(); }}
            style={{ marginTop: 8, display: 'block', marginLeft: 'auto', marginRight: 'auto', background: '#FF1744', border: 'none', borderRadius: 8, padding: '10px 24px', color: '#fff', fontSize: 13, fontWeight: 700, cursor: 'pointer', letterSpacing: 1 }}>
            СБРОСИТЬ ДАННЫЕ
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

if ("serviceWorker" in navigator) {
  if (import.meta.env.PROD) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    });
  } else {
    navigator.serviceWorker.getRegistrations().then(regs => {
      regs.forEach(r => r.unregister());
    });
  }
}

const rootEl = document.getElementById("root");
if (rootEl) {
  const root = ReactDOM.createRoot(rootEl);
  root.render(
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  );
}
