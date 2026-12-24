"use client";

import { useAdmin } from "@/lib/admin-store";

// Edits made before the live values arrive would be lost, so nothing is editable until then.
export function AdminReady({ children }: { children: React.ReactNode }) {
  const { adminReady, saveStatus } = useAdmin();
  if (adminReady) return children;
  return (
    <p className="py-20 text-center text-sm text-ink/50">
      {saveStatus === "error" ? "Couldn't load your saved data. Please refresh the page." : "Loading…"}
    </p>
  );
}
