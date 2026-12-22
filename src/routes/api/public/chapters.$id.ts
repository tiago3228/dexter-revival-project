import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { MOBILE_CHAPTERS } from "@/game/mobile";
import { apiError, apiGet, apiHandlers } from "@/lib/api-route";
import { ChapterSchema } from "@/lib/api-schemas/chapters";
import { chapterForPhone } from "@/lib/chapters.server";

export const Route = createFileRoute("/api/public/chapters/$id")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getChapter",
        public: true,
        input: z.object({ id: z.string().max(60) }),
        output: ChapterSchema,
        handler: ({ input, request }) => {
          const chapter = MOBILE_CHAPTERS.find((item) => item.id === input.id);
          if (!chapter) throw apiError(404, "Capítulo não encontrado");
          // Audio and pictures are the website's own files; the phone needs their full address.
          const base = process.env["LOVABLE_SITE_URL"] ?? new URL(request.url).origin;
          return chapterForPhone(chapter, base.replace(/\/$/, ""));
        },
      }),
    ),
  },
});
