import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiHandlers, apiPost } from "@/lib/api-route";
import { QuickCaseProgressSchema } from "@/lib/api-schemas/quick-cases";
import { mergeQuickCaseProgress } from "@/lib/quick-case-progress.server";

export const Route = createFileRoute("/api/public/quick-case-progress")({
  server: {
    handlers: apiHandlers(
      apiPost({
        name: "syncQuickCaseProgress",
        input: z.object({ completed: z.array(z.string().max(120)).max(200) }),
        output: QuickCaseProgressSchema,
        handler: async ({ input, supabase, userId }) => ({
          completed: await mergeQuickCaseProgress(supabase, userId, input.completed),
        }),
      }),
    ),
  },
});
