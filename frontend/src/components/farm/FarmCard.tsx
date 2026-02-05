import { type ReactNode } from "react";
import { Link } from "react-router-dom";
import { Card, CardTitle, CardContent } from "../ui/Card";
import { cn } from "../../lib/cn";

export interface FarmCardProps {
  title: string;
  description?: string;
  icon: ReactNode;
  href?: string;
  onClick?: () => void;
  className?: string;
  children?: ReactNode;
}

export function FarmCard({ title, description, icon, href, onClick, className, children }: FarmCardProps) {
  const content = (
    <>
      <div className="flex items-start gap-3">
        <span className="mono-icon flex h-12 w-12 shrink-0 items-center justify-center rounded-card bg-accent/20 text-2xl" aria-hidden>
          {icon}
        </span>
        <div className="min-w-0 flex-1">
          <CardTitle className="mb-0.5">{title}</CardTitle>
          {description && <CardContent className="mt-1 text-small">{description}</CardContent>}
        </div>
      </div>
      {children}
    </>
  );

  const sharedClass = cn(
    "block p-4 transition-all duration-fast hover:bg-white/10 hover:-translate-y-0.5 hover:shadow-glass focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-slate-900 rounded-glass",
    className
  );

  if (href) {
    return (
      <Card variant="glass" className="overflow-hidden">
        <Link to={href} className={sharedClass} aria-label={title}>
          {content}
        </Link>
      </Card>
    );
  }

  if (onClick) {
    return (
      <Card variant="glass" className="overflow-hidden">
        <button type="button" onClick={onClick} className={sharedClass + " w-full text-left"}>
          {content}
        </button>
      </Card>
    );
  }

  return (
    <Card variant="glass" className={cn("p-4", className)}>
      {content}
    </Card>
  );
}

export default FarmCard;
