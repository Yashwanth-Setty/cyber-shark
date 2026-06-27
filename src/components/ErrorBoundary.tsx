import { Component, type ErrorInfo, type ReactNode } from 'react'

interface Props {
  children: ReactNode
}

interface State {
  error: Error | null
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null }

  static getDerivedStateFromError(error: Error): State {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[Cyber Shark] Render error:', error, info.componentStack)
  }

  render() {
    if (this.state.error) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[var(--cs-bg)] p-8">
          <div className="max-w-lg space-y-3 text-center">
            <h1 className="text-base font-semibold text-[var(--cs-text)]">Something went wrong</h1>
            <p className="text-xs text-[var(--cs-text-muted)] font-mono break-all">{this.state.error.message}</p>
            <button
              type="button"
              className="text-xs text-[var(--cs-accent)] underline"
              onClick={() => window.location.reload()}
            >
              Reload application
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}
