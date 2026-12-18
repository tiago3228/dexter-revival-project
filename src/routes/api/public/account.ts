import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiDelete, apiHandlers } from "@/lib/api-route";

export const Route = createFileRoute("/api/public/account")({
  server: {
    handlers: apiHandlers(
      apiDelete({
        name: "deleteAccount",
        output: z.object({ deleted: z.boolean() }),
        // The user ID comes only from the verified token, never from the request.
        handler: async ({ supabase, userId }) => {
          const { error } = await supabase.from("player_saves").delete().eq("user_id", userId);
          if (error) throw error;
          const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
          const { error: authError } = await supabaseAdmin.auth.admin.deleteUser(userId);
          if (authError) throw authError;
          return { deleted: true };
        },
      }),
    ),
  },
});
