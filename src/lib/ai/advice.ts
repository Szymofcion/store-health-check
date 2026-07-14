import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { z } from "zod";
import type { Issue, Report } from "../types";
import { PILLAR_BY_ID, SEVERITY } from "../pillars";

// What we ask Claude to return. Structured output means the UI can render the
// steps as a list instead of parsing prose.
const AdviceSchema = z.object({
  summary: z.string().describe("Dwa–trzy zdania: na czym polega problem w tym konkretnym sklepie i dlaczego to boli."),
  steps: z
    .array(z.string())
    .describe("Konkretne kroki naprawy, po kolei. Każdy krok to jedno zdanie w trybie rozkazującym."),
  effort: z
    .enum(["łatwe", "średnie", "trudne"])
    .describe("Szacowana trudność wdrożenia dla właściciela sklepu."),
});

export type Advice = z.infer<typeof AdviceSchema>;

const SYSTEM_PROMPT = `Jesteś doświadczonym audytorem sklepów internetowych. Doradzasz polskim właścicielom sklepów, jak naprawić konkretne problemy wykryte przez automatyczny skan.

Zasady:
- Odpowiadaj po polsku, zwięźle i konkretnie.
- Podawaj kroki możliwe do wykonania przez właściciela sklepu lub jego programistę — bez ogólników w stylu "zoptymalizuj stronę".
- Jeśli rozwiązanie zależy od platformy (Shopify, WooCommerce, PrestaShop, Shoper, IdoSell), napisz jak to zrobić na tych popularnych platformach.
- Nie wymyślaj faktów o sklepie, których nie ma w danych ze skanu.`;

const buildUserPrompt = (report: Report, issue: Issue): string => {
  const pillar = PILLAR_BY_ID[issue.pillar];
  const positives = report.positives?.[issue.pillar] ?? [];

  return `Sklep: ${report.url}

Wykryty problem:
- Obszar: ${pillar.name}
- Waga problemu: ${SEVERITY[issue.severity].label}
- Tytuł: ${issue.title}
- Ogólna wskazówka ze skanera: ${issue.advice}
- Wpływ: ${issue.impact}

Kontekst ze skanu tego sklepu:
- Wyniki (0–100): wydajność ${report.scores.perf}, SEO ${report.scores.seo}, RODO ${report.scores.gdpr}, bezpieczeństwo ${report.scores.sec}
- Co w tym obszarze już działa dobrze: ${positives.length ? positives.join("; ") : "nic nie wykryto"}
- Pozostałe problemy w tym samym obszarze: ${
    report.issues
      .filter((other) => other.pillar === issue.pillar && other.title !== issue.title)
      .map((other) => other.title)
      .join("; ") || "brak"
  }

Wyjaśnij, jak naprawić ten konkretny problem w tym sklepie.`;
};

// Asks Claude how to fix one issue, in the context of the whole scan.
export const generateAdvice = async (
  report: Report,
  issue: Issue,
): Promise<Advice> => {
  const client = new Anthropic();

  const response = await client.messages.parse({
    model: "claude-opus-4-8",
    max_tokens: 16000,
    system: SYSTEM_PROMPT,
    thinking: { type: "adaptive" },
    output_config: {
      format: zodOutputFormat(AdviceSchema),
      effort: "medium", // advice is short — no need to burn tokens on max effort
    },
    messages: [{ role: "user", content: buildUserPrompt(report, issue) }],
  });

  if (!response.parsed_output) {
    throw new Error("Model nie zwrócił porady w oczekiwanym formacie.");
  }
  return response.parsed_output;
};
