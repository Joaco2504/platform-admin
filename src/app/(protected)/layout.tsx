import { Suspense } from "react";
import { AdminShell } from "@/components/layout/admin-shell";
import { requireSuperadmin } from "@/lib/auth/require-superadmin";
import { getShellLayoutData } from "@/modules/core/queries";

function ProtectedLayoutFallback() {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <div className="flex h-15 items-center justify-between border-b border-border bg-card px-4 sm:px-6">
        <div className="flex items-center gap-3">
          <div className="size-9 rounded-[10px] bg-secondary motion-safe:animate-pulse" />
          <div className="hidden h-5 w-32 rounded-md bg-secondary sm:block motion-safe:animate-pulse" />
          <div className="h-9 w-44 rounded-[10px] bg-secondary motion-safe:animate-pulse" />
        </div>
        <div className="flex items-center gap-2">
          <div className="size-9 rounded-[10px] bg-secondary motion-safe:animate-pulse" />
          <div className="h-9 w-24 rounded-[10px] bg-secondary motion-safe:animate-pulse" />
        </div>
      </div>
      <div className="flex-1 p-4 sm:p-6">
        <div className="mx-auto h-40 w-full max-w-6xl rounded-xl border border-border bg-card motion-safe:animate-pulse" />
      </div>
    </div>
  );
}

async function ProtectedGuard({ children }: { children: React.ReactNode }) {
  const session = await requireSuperadmin();
  const shellData = await getShellLayoutData(session);

  return (
    <AdminShell
      userEmail={session.email}
      userName={session.fullName}
      apps={shellData.apps}
      appsLoadError={shellData.appsLoadError}
      recentSyncErrorsCount={shellData.recentSyncErrorsCount}
    >
      {children}
    </AdminShell>
  );
}

export default function ProtectedLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <Suspense fallback={<ProtectedLayoutFallback />}>
      <ProtectedGuard>{children}</ProtectedGuard>
    </Suspense>
  );
}
