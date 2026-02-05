import { Component, type ErrorInfo, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { Button } from "./ui/Button";

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error?: Error;
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("ErrorBoundary caught:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) return this.props.fallback;
      return (
        <div className="min-h-screen flex flex-col items-center justify-center p-4 text-center">
          <span className="mono-icon text-6xl mb-4" aria-hidden>⚠️</span>
          <h1 className="text-heading font-semibold text-surface-base mb-2">Something went wrong</h1>
          <p className="text-body text-surface-muted mb-6 max-w-md">
            We&apos;re sorry. An unexpected error occurred. Try refreshing the page or going back to the dashboard.
          </p>
          <div className="flex flex-wrap gap-3 justify-center">
            <Button onClick={() => window.location.reload()}>Refresh page</Button>
            <Link to="/dashboard">
              <Button variant="secondary">Go to Dashboard</Button>
            </Link>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
