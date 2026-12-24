import { useEffect } from "react";

import { syncProgress } from "@/lib/progress";
import { useSession } from "@/lib/supabase-auth";

// Keeps what was read and answered on this phone in the account whenever the signed-in investigator changes.
export function ProgressSync() {
  const { session, loading } = useSession();
  const userId = session?.user.id ?? null;
  useEffect(() => {
    if (!loading) void syncProgress();
  }, [loading, userId]);
  return null;
}
