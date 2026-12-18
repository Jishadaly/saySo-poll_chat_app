"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { Loader2 } from "lucide-react";
import { SaysoLoader } from "@/components/SaysoLoader";
import { cn } from "@/lib/utils";

interface StartWithSaysoButtonProps {
  className?: string;
  label?: string;
}

export function StartWithSaysoButton({
  className,
  label = "Start with Sayso",
}: StartWithSaysoButtonProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const goToDashboard = () => {
    startTransition(() => {
      router.push("/dashboard");
    });
  };

  return (
    <>
      {isPending && (
        <SaysoLoader message="Opening your dashboard…" fullScreen />
      )}
      <button
        type="button"
        onClick={goToDashboard}
        disabled={isPending}
        className={cn(
          "inline-flex h-10 items-center justify-center gap-2 rounded-md bg-primary px-8 text-sm font-medium text-primary-foreground shadow transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-70",
          className
        )}
      >
        {isPending ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Loading…
          </>
        ) : (
          label
        )}
      </button>
    </>
  );
}