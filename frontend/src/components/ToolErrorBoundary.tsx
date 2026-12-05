import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  toolName: string;
  children: ReactNode;
}
interface State {
  error: Error | null;
}

/** Keeps a crash inside one tool from blanking the whole app, and lets the user recover. */
export class ToolErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error(`[${this.props.toolName}] crashed`, error, info.componentStack);
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="inline-error tool-crash" role="alert" data-tool-crash>
        <strong>{this.props.toolName} hit a problem and stopped.</strong>
        <p style={{ margin: '6px 0' }}>{this.state.error.message}</p>
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => this.setState({ error: null })}>
          Try again
        </button>
      </div>
    );
  }
}
