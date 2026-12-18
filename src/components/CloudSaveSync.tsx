import { useEffect } from "react";

import { supabase } from "@/integrations/supabase/client";
import { syncCloudSaves } from "@/lib/cloudSave";

// Keeps the signed-in investigator's progress in step with their account. Renders nothing.
export function CloudSaveSync() {
  useEffect(() => {
    let userId: string | null = null;
    const run = () => {
      if (userId) void syncCloudSaves(userId).catch(() => {});
    };
    void supabase.auth.getSession().then(({ data }) => {
      userId = data.session?.user.id ?? null;
      run();
    });
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (event !== "SIGNED_IN" && event !== "SIGNED_OUT" && event !== "USER_UPDATED") return;
      userId = session?.user.id ?? null;
      run();
    });
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") run();
    }, 20_000);
    document.addEventListener("visibilitychange", run);
    return () => {
      data.subscription.unsubscribe();
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", run);
    };
  }, []);
  return null;
}
