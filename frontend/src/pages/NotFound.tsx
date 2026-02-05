import { Link } from "react-router-dom";
import { Button } from "../components/ui/Button";

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 text-center">
      <span className="mono-icon text-6xl mb-4" aria-hidden>🌾</span>
      <h1 className="text-display font-bold text-surface-base mb-2">Page not found</h1>
      <p className="text-body text-surface-muted mb-8 max-w-sm">
        The page you&apos;re looking for doesn&apos;t exist. Return to your dashboard or home.
      </p>
      <div className="flex flex-wrap gap-3 justify-center">
        <Link to="/dashboard">
          <Button>Go to Dashboard</Button>
        </Link>
        <Link to="/">
          <Button variant="secondary">Go home</Button>
        </Link>
      </div>
    </div>
  );
}
