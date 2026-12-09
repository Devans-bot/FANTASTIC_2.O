import Link from "next/link";
import Logo from "@/components/brand/Logo";
import { buttonClasses } from "@/components/ui/button";

export default function NotFoundPage() {
  return (
    <main className="min-h-screen bg-background flex items-center justify-center px-4 py-12">
      <div className="max-w-md w-full bg-surface rounded-lg border border-border p-8 text-center space-y-5">
        <div className="flex justify-center">
          <Logo variant="mark" />
        </div>
        <div className="space-y-1.5">
          <p className="text-xs font-mono font-semibold uppercase tracking-wider text-accent">
            404
          </p>
          <h1 className="text-2xl font-semibold text-foreground">
            Page not found
          </h1>
          <p className="text-sm text-muted">
            The page or order you are looking for does not exist or you do not
            have access to it.
          </p>
        </div>
        <div className="pt-1">
          <Link href="/" className={buttonClasses({ variant: "primary" })}>
            Return home
          </Link>
        </div>
      </div>
    </main>
  );
}
