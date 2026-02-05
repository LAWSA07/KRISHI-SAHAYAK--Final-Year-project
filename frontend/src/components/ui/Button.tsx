import { forwardRef, type ButtonHTMLAttributes } from "react";
import { cn } from "../../lib/cn";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "sm" | "md" | "lg";
  fullWidth?: boolean;
  loading?: boolean;
}

const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "primary", size = "md", fullWidth, loading, disabled, children, ...props }, ref) => {
    return (
      <button
        ref={ref}
        type="button"
        disabled={disabled || loading}
        className={cn(
          "btn-base tap-target",
          variant === "primary" &&
            "bg-gradient-to-r from-primary-400 via-primary-300 to-accent text-slate-900 shadow-accent hover:shadow-glow hover:brightness-105",
          variant === "secondary" &&
            "bg-glass border border-glass-border text-surface-base hover:bg-glass-strong hover:shadow-glass",
          variant === "ghost" && "bg-transparent text-surface-base hover:bg-white/10",
          variant === "danger" && "bg-red-500/90 text-white hover:bg-red-500",
          size === "sm" && "min-h-0 py-2 px-4 text-small",
          size === "lg" && "py-4 px-8 text-lg",
          fullWidth && "w-full",
          className
        )}
        aria-busy={loading}
        {...props}
      >
        {loading ? (
          <>
            <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden />
            <span className="sr-only">Loading</span>
          </>
        ) : (
          children
        )}
      </button>
    );
  }
);

Button.displayName = "Button";

export { Button };
export default Button;
