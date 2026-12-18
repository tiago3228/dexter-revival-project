import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { VIVIAN_QUICK_CASES } from "@/game/vivianQuickCases";
import { apiGet, apiHandlers } from "@/lib/api-route";
import { QuickCaseSchema } from "@/lib/api-schemas/quick-cases";

export const Route = createFileRoute("/api/public/quick-cases")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listQuickCases",
        public: true,
        output: z.object({ cases: z.array(QuickCaseSchema) }),
        // Step-by-step dossiers only: logic-grid dossiers stay on the website until the phone has a grid.
        handler: () => ({
          cases: VIVIAN_QUICK_CASES.filter((item) => !item.logicGrid && item.steps.length > 0).map(
            (item) => ({
              id: item.id,
              title: item.title,
              summary: item.summary,
              sourceReference: item.sourceReference ?? null,
              briefing: item.briefing ?? null,
              objective: item.objective ?? null,
              steps: item.steps.map((step) => ({
                id: step.id,
                question: step.question,
                options: step.options.map((option) => ({ id: option.id, label: option.label })),
                answer: step.answer,
                explanation: step.explanation,
              })),
            }),
          ),
        }),
      }),
    ),
  },
});
