import { type HTMLAttributes } from "react";
import { cn } from "../../lib/cn";

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  variant?: "glass" | "strong" | "bordered";
}

export function Card({ className, variant = "glass", children, ...props }: CardProps) {
  return (
    <div
      className={cn(
        "rounded-glass transition-all duration-fast",
        variant === "glass" && "card-glass",
        variant === "strong" && "card-glass-strong",
        variant === "bordered" && "border border-glass-border bg-white/5 shadow-glass",
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export function CardHeader({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("mb-3", className)} {...props} />;
}

export function CardTitle({ className, ...props }: HTMLAttributes<HTMLHeadingElement>) {
  return <h3 className={cn("text-heading font-semibold text-surface-base font-display", className)} {...props} />;
}

export function CardContent({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("text-body text-surface-muted", className)} {...props} />;
}

export default Card;
