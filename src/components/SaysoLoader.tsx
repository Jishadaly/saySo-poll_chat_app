import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

function SaysoMark({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      xmlns="http://www.w3.org/2000/svg"
      width="28"
      height="28"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <circle cx="12" cy="10" r="8" />
      <circle cx="12" cy="10" r="3" />
      <path d="M7 22h10" />
      <path d="M12 22v-4" />
    </svg>
  );
}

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
    <div className="flex flex-col items-center gap-4 text-center px-4">
      <div className="flex items-center gap-2.5">
        <SaysoMark className="h-7 w-7 text-foreground" />
        <span className="text-2xl font-bold tracking-tight">Sayso</span>
      </div>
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