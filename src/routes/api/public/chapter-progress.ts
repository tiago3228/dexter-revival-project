import { createFileRoute } from "@tanstack/react-router";

import { apiHandlers, apiPost } from "@/lib/api-route";
import { ChapterProgressSchema } from "@/lib/api-schemas/chapters";
import { syncChapterProgress } from "@/lib/chapters.server";

export const Route = createFileRoute("/api/public/chapter-progress")({
  server: {
    handlers: apiHandlers(
      apiPost({
        name: "syncChapterProgress",
        input: ChapterProgressSchema,
        output: ChapterProgressSchema,
        handler: async ({ input, supabase, userId }) => ({
          chapters: await syncChapterProgress(supabase, userId, input.chapters),
        }),
      }),
    ),
  },
});
