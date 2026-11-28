import { Component, ErrorInfo, ReactNode } from 'react';
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Error de interfaz', error.message, info.componentStack);
  }
  render() {
    if (this.state.failed)
      return (
        <div className="public-response">
          <div className="public-response-card">
            <p className="eyebrow">VOLVAMOS AL JUEGO</p>
            <h1>No pudimos mostrar esta pantalla.</h1>
            <p>Tu información guardada se conserva. Recargá la página para volver a intentar.</p>
            <button className="button-primary" onClick={() => window.location.reload()}>
              Volver a cargar
            </button>
          </div>
        </div>
      );
    return this.props.children;
  }
}
