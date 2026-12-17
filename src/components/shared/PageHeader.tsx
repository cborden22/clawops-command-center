import { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import { useNavigate } from "@/lib/router-compat";
import { cn } from "@/lib/utils";

interface PageHeaderProps {
  title: string;
  description?: string | undefined;
  backTo?: string | undefined;
  actions?: ReactNode | undefined;
  className?: string | undefined;
}

/**
 * Consistent page chrome used across top-level screens.
 * Provides a title, optional description, back navigation, and action slot.
 */
export function PageHeader({
  title,
  description,
  backTo,
  actions,
  className,
}: PageHeaderProps) {
  const navigate = useNavigate();

  return (
    <div
      className={cn(
        "flex flex-wrap items-center justify-between gap-x-3 gap-y-3",
        className
      )}
    >
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          {backTo && (
            <Button
              variant="ghost"
              size="icon"
              className="h-11 w-11 shrink-0 -ml-2"
              onClick={() => navigate(backTo)}
              aria-label="Go back"
            >
              <ArrowLeft className="h-4 w-4" />
            </Button>
          )}
          <h1 className="text-page text-foreground truncate">
            {title}
          </h1>
        </div>
        {description && (
          <p className="text-muted-foreground mt-1 text-sm sm:text-base max-w-2xl">
            {description}
          </p>
        )}
      </div>
      {actions && (
        <div className="flex items-center gap-2 flex-wrap">
          {actions}
        </div>
      )}
    </div>
  );
}
