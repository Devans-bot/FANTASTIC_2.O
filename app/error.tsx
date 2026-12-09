"use client";

import { useEffect } from "react";
import { AlertCircle, RefreshCw } from "lucide-react";
import Logo from "@/components/brand/Logo";
import { Button } from "@/components/ui/button";

export default function GlobalErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="min-h-screen bg-background flex items-center justify-center px-4 py-12">
      <div className="max-w-md w-full bg-surface rounded-lg border border-border p-8 text-center space-y-5">
        <div className="flex justify-center">
          <Logo variant="mark" />
        </div>
        <div className="mx-auto w-10 h-10 rounded-full bg-danger-soft text-danger flex items-center justify-center">
          <AlertCircle className="w-5 h-5" />
        </div>
        <div className="space-y-1.5">
          <h1 className="text-xl font-semibold text-foreground">
            Something went wrong
          </h1>
          <p className="text-sm text-muted">
            An unexpected error occurred while loading this page.
          </p>
        </div>
        <div className="flex justify-center gap-3">
          <Button variant="primary" onClick={() => reset()}>
            <RefreshCw className="w-4 h-4" />
            Try again
          </Button>
        </div>
      </div>
    </main>
  );
}
