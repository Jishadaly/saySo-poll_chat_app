import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface SaysoLoaderProps {
  message?: string;
  fullScreen?: boolean;
  className?: string;
}

export function SaysoLoader({
  message = "Loading…",
  fullScreen = true,
  className,
}: SaysoLoaderProps) {
  const content = (
    <div className="flex flex-col items-center gap-3 text-center px-4">
      <Loader2 className="h-9 w-9 animate-spin text-muted-foreground" aria-hidden />
      {message ? (
        <p className="text-sm text-muted-foreground max-w-xs">{message}</p>
      ) : null}
      <span className="sr-only">{message}</span>
    </div>
  );

  if (fullScreen) {
    return (
      <div
        className={cn(
          "fixed inset-0 z-[100] flex items-center justify-center bg-background",
          className
        )}
        aria-live="polite"
        aria-busy="true"
      >
        {content}
      </div>
    );
  }

  return (
    <div
      className={cn("flex items-center justify-center py-16", className)}
      aria-live="polite"
      aria-busy="true"
    >
      {content}
    </div>
  );
}