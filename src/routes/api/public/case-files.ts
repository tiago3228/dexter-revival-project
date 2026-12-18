import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers } from "@/lib/api-route";
import { CaseFileSchema } from "@/lib/api-schemas/quick-cases";

// Mirrors the chapter names of the main menu; the chapters themselves are played on the website.
const CASE_FILES = [
  { id: "ortega", index: "Capítulo 01 · Miami", title: "Turno da Noite", detail: "O arquivo Ortega e os registros de Homicídios." },
  { id: "monroe", index: "Capítulo 02 · Greenfield", title: "O Caso Monroe", detail: "Depoimentos, documentos e evidências do dossiê." },
  { id: "painscreek", index: "Capítulo 03 · Greybridge", title: "O Segredo de Greybridge", detail: "Os arquivos forenses de Greybridge." },
  { id: "mentalist", index: "Capítulo 04 · Miami / CBI", title: "O Mentalista: O Caso Red John", detail: "As evidências de Dexter e Patrick Jane." },
  { id: "winchester", index: "Capítulo 05 · Miami / Docas", title: "O Sangue dos Condenados", detail: "Homicídios com evidências que desafiam a perícia." },
  { id: "vivian", index: "Capítulo 06 · Painscreek", title: "O Caso Vivian Roberts", detail: "O arquivo investigativo e o catálogo de evidências." },
  { id: "blackpine", index: "Capítulo 07 · Black Pine, Maine", title: "O Quarto 17", detail: "O desaparecimento de Whitmore, sem confundir fatos com lendas." },
  { id: "sparrowhollow", index: "Capítulo 08 · Sparrow Hollow", title: "O Verão de 1986", detail: "Os registros da antiga pedreira." },
  { id: "threshold", index: "Capítulo 09 · Ashen Creek", title: "Threshold", detail: "O Programa Limiar, entre observações e hipóteses." },
  { id: "blackpine-dlc", index: "Expansão · Capítulo 10", title: "A Moeda 217", detail: "O armário da estação e um sinal fora do arquivo principal." },
];

export const Route = createFileRoute("/api/public/case-files")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listCaseFiles",
        public: true,
        output: z.object({ siteUrl: z.string(), files: z.array(CaseFileSchema) }),
        handler: ({ request }) => ({
          siteUrl: process.env["LOVABLE_SITE_URL"] ?? new URL(request.url).origin,
          files: CASE_FILES,
        }),
      }),
    ),
  },
});
