import { useEffect, useMemo, useRef, useState } from "react";
import { recordCaseCompletion } from "./achievements";
import { HarryCodePanel } from "./HarryCodePanel";
import { CaseHeroImage } from "./CaseHeroImage";
import { beginCaseTimer, finishCaseTimer, pauseCaseTimer } from "./caseTimer";
import { getInterrogationRanking } from "./interrogationRanking";
import { StoryDialogue, type StoryDialogueScene } from "./StoryDialogue";
import { PAINSCREEK_DIALOGUES } from "./painscreekDialogues";

type Difficulty = "investigador" | "detetive" | "dexter";
type Evidence = { id: string; title: string; location: string; body: string };
type EvidenceConnection = {
  id: string;
  evidence: [string, string];
  title: string;
  insight: string;
};
type SavedInvestigation = {
  version: 1;
  difficulty: Difficulty;
  visited: string[];
  found: string[];
  confirmedConnections: string[];
  interviewedSuspects: string[];
  interrogationMistakes: number;
  activeLocation: string;
  safeOpen: boolean;
  depotOpen: boolean;
  timelineAnswer: string;
  timelineSolved: boolean;
  forensicAnswer: string;
  forensicSolved: boolean;
  suspect: string;
  ending: boolean;
  accusationSubmitted: boolean;
  hintsUsed: string[];
  mistakes: number;
};
const SAVE_KEY = "dexter-last-confession-save";
const isDifficulty = (value: unknown): value is Difficulty =>
  value === "investigador" || value === "detetive" || value === "dexter";

export const EVIDENCE: Evidence[] = [
  {
    id: "letter",
    title: "Carta nunca enviada",
    location: "Casa Whitmore",
    body: "Eleanor escreveu: “Se eu desaparecer, procure a gravação de 27 de abril. Ele sempre usa datas que ninguém questiona.” No envelope, alguém anotou 04·27.",
  },
  {
    id: "photo",
    title: "Fotografia do cais",
    location: "Arquivo do xerife",
    body: "No verso: “Depósito 73 / caixa 19”. A foto foi revelada no dia seguinte à morte de Eleanor, embora o registro oficial diga que o laboratório estava fechado.",
  },
  {
    id: "log",
    title: "Livro de entrada",
    location: "Arquivo do xerife",
    body: "Na noite do crime, o xerife-adjunto Paul Renner registrou a saída às 21h10. Uma segunda assinatura, quase apagada, registra seu retorno às 22h06.",
  },
  {
    id: "autopsy",
    title: "Relatório preliminar",
    location: "Hospital St. Agnes",
    body: "A vítima morreu antes da meia-noite. Havia resíduo de detergente nas mãos, mas partículas de tinta azul sob duas unhas. O ferimento não explica a ausência de sangue no corredor.",
  },
  {
    id: "tape",
    title: "Transcrição da fita",
    location: "Capela de Greybridge",
    body: "Eleanor: “A pessoa que me ameaçou disse que estava no cais. Mas ouvi o sino da capela ao fundo — e o sino estava quebrado naquela semana.”",
  },
  {
    id: "receipt",
    title: "Recibo do depósito",
    location: "Cais antigo",
    body: "A caixa 19 foi alugada por P. Renner. O recibo tem tinta azul fresca e uma marca de limpeza no canto, compatível com o resíduo encontrado sob as unhas de Eleanor.",
  },
];

const EVIDENCE_CONNECTIONS: EvidenceConnection[] = [
  {
    id: "letter+tape",
    evidence: ["letter", "tape"],
    title: "A carta aponta para a gravação",
    insight:
      "A anotação 04·27 coincide com a data citada na carta. A transcrição é a gravação que Eleanor queria que alguém encontrasse — mas isso ainda não identifica quem a ameaçou.",
  },
  {
    id: "photo+receipt",
    evidence: ["photo", "receipt"],
    title: "A fotografia confirma o depósito",
    insight:
      "A foto indica depósito 73, caixa 19. O recibo confirma que a caixa foi alugada por P. Renner, transformando uma referência anônima em uma ligação documental.",
  },
  {
    id: "log+receipt",
    evidence: ["log", "receipt"],
    title: "O registro contradiz Renner",
    insight:
      "Renner registrou a saída às 21h10, mas há uma assinatura de retorno às 22h06. O recibo da caixa 19 em seu nome liga sua movimentação ao depósito.",
  },
  {
    id: "autopsy+receipt",
    evidence: ["autopsy", "receipt"],
    title: "O vestígio físico encontra o recibo",
    insight:
      "A tinta azul sob as unhas de Eleanor combina com a tinta fresca no recibo, e a marca de limpeza reforça a hipótese de que alguém tentou remover vestígios.",
  },
  {
    id: "log+tape",
    evidence: ["log", "tape"],
    title: "A gravação não confirma o cais",
    insight:
      "A fita menciona o sino da capela, que estava quebrado. Isso enfraquece a leitura literal do local descrito e exige cruzar o áudio com o registro de horários.",
  },
];

export const LOCATIONS = [
  {
    id: "house",
    name: "Casa Whitmore",
    description: "Uma casa preservada como se a proprietária fosse voltar a qualquer momento.",
    evidence: ["letter"],
  },
  {
    id: "sheriff",
    name: "Arquivo do xerife",
    description: "Registros de entrada, fotografias e caixas lacradas empoeiradas.",
    evidence: ["photo", "log"],
  },
  {
    id: "hospital",
    name: "Hospital St. Agnes",
    description: "O relatório original foi arquivado longe dos olhos da imprensa.",
    evidence: ["autopsy"],
  },
  {
    id: "chapel",
    name: "Capela de Greybridge",
    description: "O sino está parado. A gravação parece contradizer o depoimento oficial.",
    evidence: ["tape"],
  },
  {
    id: "pier",
    name: "Cais antigo",
    description: "Um depósito de madeira abandonado e um recibo escondido sob uma tábua.",
    evidence: ["receipt"],
  },
];

export const SUSPECTS = [
  {
    name: "Paul Renner",
    role: "Xerife-adjunto",
    motive: "Controlava os registros oficiais e tinha acesso à investigação original.",
    alibi: "Declarou ter deixado o posto às 21h10 e não ter retornado naquela noite.",
    contradiction:
      "A segunda assinatura no livro de entrada e o recibo da caixa 19 contradizem sua versão.",
    required: ["log", "receipt"],
    evidenceLabel: "Livro de entrada + recibo do depósito",
    interrogationEvidence: "log",
    interrogationPrompt: "Que registro derruba o álibi de que Renner não retornou ao posto?",
    interrogationResponse:
      "Eu deixei o posto às nove e dez. Esse registro das vinte e duas e seis não prova que eu voltei ao cais.",
    interrogationAudio: "/audio/dexter/interrogations/paul-renner.mp3",
  },
  {
    name: "Dr. Henry Vale",
    role: "Médico legista",
    motive: "Tinha acesso ao relatório preliminar e poderia influenciar a leitura da cena.",
    alibi:
      "A documentação médica situa seu trabalho no hospital, mas não explica a tinta azul encontrada sob as unhas.",
    contradiction:
      "O vestígio físico liga Eleanor ao recibo do depósito, sem colocar Vale no local.",
    required: ["autopsy", "receipt"],
    evidenceLabel: "Relatório preliminar + recibo do depósito",
    interrogationEvidence: "autopsy",
    interrogationPrompt:
      "Qual documento registra o vestígio azul que põe a análise forense em foco?",
    interrogationResponse:
      "O laudo era preliminar. A tinta azul foi registrada, mas isso não determina de onde veio, nem quem tocou no recibo.",
    interrogationAudio: "/audio/dexter/interrogations/henry-vale.mp3",
  },
  {
    name: "Pastor Matthew Cole",
    role: "Responsável pela capela",
    motive: "Conhecia a capela e poderia reconhecer o detalhe sonoro da gravação.",
    alibi: "A fita parece situar a conversa perto do sino da capela.",
    contradiction:
      "O sino estava quebrado naquela semana; o áudio não deve ser interpretado como uma confirmação literal do local.",
    required: ["tape", "log"],
    evidenceLabel: "Transcrição da fita + livro de entrada",
    interrogationEvidence: "tape",
    interrogationPrompt:
      "Qual gravação cita o sino quebrado e põe em dúvida a localização do encontro?",
    interrogationResponse:
      "O sino estava quebrado, sim. A gravação não prova onde a conversa aconteceu, nem quem esteve no cais.",
    interrogationAudio: "/audio/dexter/interrogations/matthew-cole.mp3",
  },
];

const DIFFICULTIES: { id: Difficulty; title: string; subtitle: string; details: string }[] = [
  {
    id: "investigador",
    title: "Investigador",
    subtitle: "Fácil",
    details: "Pistas mais diretas e lembretes contextuais nos enigmas.",
  },
  {
    id: "detetive",
    title: "Detetive",
    subtitle: "Normal",
    details: "Cruze documentos e depoimentos. Dicas limitadas.",
  },
  {
    id: "dexter",
    title: "Dexter",
    subtitle: "Difícil",
    details: "Sem destaques automáticos. Você precisa conectar evidências por conta própria.",
  },
];

function readSavedInvestigation(): SavedInvestigation | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const saved = JSON.parse(raw) as Partial<SavedInvestigation>;
    if (saved.version !== 1 || !isDifficulty(saved.difficulty)) {
      window.localStorage.removeItem(SAVE_KEY);
      return null;
    }
    return {
      version: 1,
      difficulty: saved.difficulty,
      visited: Array.isArray(saved.visited)
        ? saved.visited.filter((id): id is string => LOCATIONS.some((item) => item.id === id))
        : [],
      found: Array.isArray(saved.found)
        ? saved.found.filter((id): id is string => EVIDENCE.some((item) => item.id === id))
        : [],
      confirmedConnections: Array.isArray(saved.confirmedConnections)
        ? saved.confirmedConnections.filter((id): id is string =>
            EVIDENCE_CONNECTIONS.some((connection) => connection.id === id),
          )
        : [],
      interviewedSuspects: Array.isArray(saved.interviewedSuspects)
        ? saved.interviewedSuspects.filter((name): name is string =>
            SUSPECTS.some((person) => person.name === name),
          )
        : [],
      interrogationMistakes:
        typeof saved.interrogationMistakes === "number" &&
        Number.isFinite(saved.interrogationMistakes)
          ? Math.max(0, Math.floor(saved.interrogationMistakes))
          : 0,
      activeLocation: LOCATIONS.find((item) => item.id === saved.activeLocation)?.id ?? "house",
      safeOpen: saved.safeOpen === true,
      depotOpen: saved.depotOpen === true,
      timelineAnswer: typeof saved.timelineAnswer === "string" ? saved.timelineAnswer : "",
      timelineSolved: saved.timelineSolved === true,
      forensicAnswer: typeof saved.forensicAnswer === "string" ? saved.forensicAnswer : "",
      forensicSolved: saved.forensicSolved === true,
      suspect: typeof saved.suspect === "string" ? saved.suspect : "",
      ending: saved.ending === true,
      accusationSubmitted: saved.accusationSubmitted === true,
      hintsUsed: Array.isArray(saved.hintsUsed)
        ? saved.hintsUsed.filter((id): id is string =>
            ["safe", "depot", "timeline", "forensics"].includes(id),
          )
        : [],
      mistakes:
        typeof saved.mistakes === "number" && Number.isFinite(saved.mistakes)
          ? Math.max(0, Math.floor(saved.mistakes))
          : 0,
    };
  } catch {
    window.localStorage.removeItem(SAVE_KEY);
    return null;
  }
}

export function DexterCase({
  onBack,
  soundOn,
  onToggleSound,
  musicVolume,
  onMusicVolumeChange,
  ambientVolume,
  onAmbientVolumeChange,
}: {
  onBack: () => void;
  soundOn: boolean;
  onToggleSound: () => void;
  musicVolume: number;
  onMusicVolumeChange: (value: number) => void;
  ambientVolume: number;
  onAmbientVolumeChange: (value: number) => void;
}) {
  const [isMobile, setIsMobile] = useState(
    () => typeof window !== "undefined" && window.innerWidth < 1024,
  );
  const [mobileSceneOpen, setMobileSceneOpen] = useState(false);

  useEffect(() => {
    const updateScreenSize = () => setIsMobile(window.innerWidth < 1024);
    window.addEventListener("resize", updateScreenSize);
    return () => window.removeEventListener("resize", updateScreenSize);
  }, []);
  const [initialSave] = useState<SavedInvestigation | null>(() => readSavedInvestigation());
  const [difficulty, setDifficulty] = useState<Difficulty | null>(() => {
    if (initialSave) return initialSave.difficulty;
    if (typeof window === "undefined") return null;
    const saved = window.localStorage.getItem("dexter-painscreek-difficulty");
    return isDifficulty(saved) ? saved : null;
  });
  const [visited, setVisited] = useState<string[]>(() => initialSave?.visited ?? []);
  const [found, setFound] = useState<string[]>(() => initialSave?.found ?? []);
  const [confirmedConnections, setConfirmedConnections] = useState<string[]>(
    () => initialSave?.confirmedConnections ?? [],
  );
  const [interviewedSuspects, setInterviewedSuspects] = useState<string[]>(
    () => initialSave?.interviewedSuspects ?? [],
  );
  const [activeDialogue, setActiveDialogue] = useState<StoryDialogueScene | null>(null);
  const [interrogationMistakes, setInterrogationMistakes] = useState(
    () => initialSave?.interrogationMistakes ?? 0,
  );
  const [lastInterrogatedSuspect, setLastInterrogatedSuspect] = useState<string | null>(null);
  const [selectedInterrogationEvidence, setSelectedInterrogationEvidence] = useState<
    Record<string, string>
  >({});
  const [interrogationFeedback, setInterrogationFeedback] = useState<Record<string, string>>({});
  const interrogationSfxRefs = useRef<Record<"success" | "error", HTMLAudioElement | null>>({
    success: null,
    error: null,
  });
  const interrogationVoiceRefs = useRef<Record<string, HTMLAudioElement | null>>({});
  const [selectedConnectionEvidence, setSelectedConnectionEvidence] = useState<string[]>([]);
  const [connectionMessage, setConnectionMessage] = useState("");
  const [activeLocation, setActiveLocation] = useState(
    () => initialSave?.activeLocation ?? "house",
  );
  const [code, setCode] = useState("");
  const [codeMessage, setCodeMessage] = useState("");
  const [safeOpen, setSafeOpen] = useState(() => initialSave?.safeOpen ?? false);
  const [depotOpen, setDepotOpen] = useState(() => initialSave?.depotOpen ?? false);
  const [timelineAnswer, setTimelineAnswer] = useState(() => initialSave?.timelineAnswer ?? "");
  const [timelineSolved, setTimelineSolved] = useState(() => initialSave?.timelineSolved ?? false);
  const [forensicAnswer, setForensicAnswer] = useState(() => initialSave?.forensicAnswer ?? "");
  const [forensicSolved, setForensicSolved] = useState(() => initialSave?.forensicSolved ?? false);
  const [suspect, setSuspect] = useState(() => initialSave?.suspect ?? "");
  const [ending, setEnding] = useState(() => initialSave?.ending ?? false);
  const [accusationSubmitted, setAccusationSubmitted] = useState(
    () => initialSave?.accusationSubmitted ?? false,
  );
  const [hintDialog, setHintDialog] = useState<{
    id: string;
    hint: string;
    revealed: boolean;
  } | null>(null);
  const [hintsUsed, setHintsUsed] = useState<string[]>(() => initialSave?.hintsUsed ?? []);
  const [mistakes, setMistakes] = useState(() => initialSave?.mistakes ?? 0);
  const [harryLine, setHarryLine] = useState<string | null>(null);

  useEffect(
    () => () => {
      Object.values(interrogationSfxRefs.current).forEach((audio) => audio?.pause());
      Object.values(interrogationVoiceRefs.current).forEach((audio) => audio?.pause());
    },
    [],
  );

  useEffect(() => {
    if (soundOn) return;
    Object.values(interrogationSfxRefs.current).forEach((audio) => audio?.pause());
    Object.values(interrogationVoiceRefs.current).forEach((audio) => audio?.pause());
  }, [soundOn]);

  useEffect(() => {
    if (!difficulty) {
      window.localStorage.removeItem(SAVE_KEY);
      return;
    }
    const saved: SavedInvestigation = {
      version: 1,
      difficulty,
      visited,
      found,
      confirmedConnections,
      interviewedSuspects,
      interrogationMistakes,
      activeLocation,
      safeOpen,
      depotOpen,
      timelineAnswer,
      timelineSolved,
      forensicAnswer,
      forensicSolved,
      suspect,
      ending,
      accusationSubmitted,
      hintsUsed,
      mistakes,
    };
    window.localStorage.setItem(SAVE_KEY, JSON.stringify(saved));
  }, [
    difficulty,
    visited,
    found,
    confirmedConnections,
    interviewedSuspects,
    interrogationMistakes,
    activeLocation,
    safeOpen,
    depotOpen,
    timelineAnswer,
    timelineSolved,
    forensicAnswer,
    forensicSolved,
    suspect,
    ending,
    accusationSubmitted,
    hintsUsed,
    mistakes,
  ]);

  useEffect(() => {
    if (difficulty) window.localStorage.setItem("dexter-painscreek-difficulty", difficulty);
  }, [difficulty]);

  const currentLocation =
    LOCATIONS.find((location) => location.id === activeLocation) ?? LOCATIONS[0]!;
  const locationEvidence = useMemo(
    () => EVIDENCE.filter((item) => currentLocation.evidence.includes(item.id)),
    [currentLocation],
  );
  const allFound = found.length === EVIDENCE.length;
  const score = Math.max(0, 100 - hintsUsed.length * 15 - mistakes * 5);
  const { score: interrogationScore, rank: interrogationRank } = getInterrogationRanking(
    interviewedSuspects.length,
    interrogationMistakes,
  );
  const finalRank =
    suspect !== "Paul Renner"
      ? "Investigação inconclusiva"
      : score === 100
        ? "Dexter — Instinto impecável"
        : score >= 85
          ? "Investigador de elite"
          : score >= 70
            ? "Detetive experiente"
            : score >= 55
              ? "Investigador mediano"
              : "Investigação comprometida";
  const canSolveTimeline = found.includes("log") && found.includes("tape");
  const canSolveForensics = found.includes("autopsy") && found.includes("receipt");
  const canAccuse =
    safeOpen && depotOpen && timelineSolved && forensicSolved && allFound && !accusationSubmitted;

  const inspectLocation = (id: string) => {
    setActiveLocation(id);
    setVisited((current) => (current.includes(id) ? current : [...current, id]));
    if (isMobile) setMobileSceneOpen(true);
  };
  const inspectEvidence = (id: string) =>
    setFound((current) => (current.includes(id) ? current : [...current, id]));
  const stopInterrogationVoices = (exceptName?: string) => {
    Object.entries(interrogationVoiceRefs.current).forEach(([name, audio]) => {
      if (name !== exceptName && audio) {
        audio.pause();
        audio.currentTime = 0;
      }
    });
  };
  const playInterrogationSfx = (kind: "success" | "error") => {
    if (!soundOn || typeof window === "undefined") return;
    const path =
      kind === "success"
        ? "/audio/dexter/sfx/interrogation-confirmation.mp3"
        : "/audio/dexter/sfx/interrogation-mismatch.mp3";
    let audio = interrogationSfxRefs.current[kind];
    if (!audio) {
      audio = new Audio(path);
      interrogationSfxRefs.current[kind] = audio;
    }
    audio.volume = kind === "success" ? 0.36 : 0.3;
    audio.currentTime = 0;
    void audio.play().catch(() => undefined);
  };
  const toggleConnectionEvidence = (id: string) => {
    setSelectedConnectionEvidence((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : current.length >= 2
          ? [id]
          : [...current, id],
    );
    setConnectionMessage("");
  };
  const connectSelectedEvidence = () => {
    if (selectedConnectionEvidence.length !== 2) return;
    const connectionId = [...selectedConnectionEvidence].sort().join("+");
    const connection = EVIDENCE_CONNECTIONS.find((item) => item.id === connectionId);
    if (!connection) {
      setHarryLine(
        "Duas pistas lado a lado não formam uma conexão se não houver uma razão verificável.",
      );
      setMistakes((current) => current + 1);
      setConnectionMessage(
        "Essas duas pistas ainda não sustentam uma conexão verificável. Releia os documentos e tente outra combinação.",
      );
      setSelectedConnectionEvidence([]);
      return;
    }
    if (confirmedConnections.includes(connection.id)) {
      setConnectionMessage("Esta conexão já foi registrada no quadro de investigação.");
    } else {
      setConfirmedConnections((current) => [...current, connection.id]);
      setHarryLine("Boa. Uma conexão só vale quando ambas as pontas são sustentadas por fatos.");
      setConnectionMessage("Conexão confirmada: " + connection.title + ".");
    }
    setSelectedConnectionEvidence([]);
  };
  const interrogateSuspect = (person: (typeof SUSPECTS)[number]) => {
    const evidenceId = selectedInterrogationEvidence[person.name];
    if (!evidenceId || interviewedSuspects.includes(person.name)) return;

    if (evidenceId === person.interrogationEvidence) {
      stopInterrogationVoices();
      setInterviewedSuspects((current) =>
        current.includes(person.name) ? current : [...current, person.name],
      );
      setLastInterrogatedSuspect(person.name);
      playInterrogationSfx("success");
      setHarryLine(
        "Não procure uma confissão. Faça a evidência tornar impossível continuar mentindo.",
      );
      setInterrogationFeedback((current) => {
        const next = { ...current };
        delete next[person.name];
        return next;
      });
      return;
    }

    stopInterrogationVoices();
    setHarryLine(
      "Uma evidência fora de contexto não derruba um álibi. Escolha a que contradiz o depoimento.",
    );
    setMistakes((current) => current + 1);
    setInterrogationMistakes((current) => current + 1);
    playInterrogationSfx("error");
    setInterrogationFeedback((current) => ({
      ...current,
      [person.name]:
        "Essa evidência não contradiz diretamente o depoimento. A tentativa contou como erro; escolha outra peça e tente novamente.",
    }));
  };
  const submitCode = (kind: "safe" | "depot") => {
    const expected = kind === "safe" ? "0427" : "7319";
    if (code.trim() === expected) {
      setHarryLine(
        "Um mecanismo aberto é só o começo. Leia o que foi escondido antes de tirar conclusões.",
      );
      if (kind === "safe") setSafeOpen(true);
      else setDepotOpen(true);
      setCodeMessage(
        kind === "safe"
          ? "Cofre aberto. A fita estava escondida no forro."
          : "Caixa 19 localizada. O recibo liga o depósito a Renner.",
      );
      setCode("");
    } else {
      setHarryLine("Não tente combinações ao acaso. Procure a pista que explica o mecanismo.");
      setMistakes((current) => current + 1);
      setCodeMessage(
        difficulty === "investigador"
          ? "Código incorreto. Confira a carta de Eleanor para o cofre ou a foto do cais para a caixa."
          : "Código incorreto. Cruze as anotações e os documentos encontrados.",
      );
    }
  };

  const resetCase = (nextDifficulty: Difficulty | null = null) => {
    if (nextDifficulty) beginCaseTimer("painscreek", true);
    else pauseCaseTimer("painscreek");
    setDifficulty(nextDifficulty);
    setVisited([]);
    setFound([]);
    setConfirmedConnections([]);
    setInterviewedSuspects([]);
    setInterrogationMistakes(0);
    setLastInterrogatedSuspect(null);
    setSelectedInterrogationEvidence({});
    setInterrogationFeedback({});
    setSelectedConnectionEvidence([]);
    setConnectionMessage("");
    setActiveLocation("house");
    setCode("");
    setCodeMessage("");
    setSafeOpen(false);
    setDepotOpen(false);
    setTimelineAnswer("");
    setTimelineSolved(false);
    setForensicAnswer("");
    setForensicSolved(false);
    setSuspect("");
    setEnding(false);
    setAccusationSubmitted(false);
    setHintDialog(null);
    setHintsUsed([]);
    setMistakes(0);
    window.localStorage.removeItem(SAVE_KEY);
    if (nextDifficulty === null) window.localStorage.removeItem("dexter-painscreek-difficulty");
  };

  if (!difficulty) {
    return (
      <main className="min-h-screen bg-background px-4 py-10 text-foreground sm:px-10 sm:py-16">
        <div className="mx-auto max-w-4xl">
          <div className="mb-8 flex justify-end">
            <button
              type="button"
              onClick={onBack}
              className="min-h-10 border border-primary px-3 py-2 font-mono text-xs text-primary hover:bg-primary/10"
            >
              ← Menu de casos
            </button>
          </div>
          <p className="font-mono text-xs uppercase tracking-[0.35em] text-primary">
            Arquivo especial · Greybridge, Flórida
          </p>
          <h1 className="mt-3 font-display text-5xl leading-tight sm:text-7xl">
            O Segredo de Greybridge
          </h1>
          <p className="mt-5 max-w-2xl leading-relaxed text-muted-foreground">
            Um caso arquivado, uma gravação desaparecida e uma cidade inteira que aprendeu a
            conviver com uma mentira. Escolha a dificuldade antes de iniciar. A verdade central é a
            mesma em todos os modos.
          </p>
          <CaseHeroImage
            src="/images/painscreek-investigation.webp"
            alt="Investigador diante de uma cidade abandonada e da mansão Whitmore em Greybridge"
            caption="Arquivo de cena · Greybridge · 1998"
          />
          <h2 className="mt-10 font-display text-2xl">Como você vai investigar?</h2>
          <div className="mt-5 grid gap-4 md:grid-cols-3">
            {DIFFICULTIES.map((item) => (
              <button
                key={item.id}
                onClick={() => resetCase(item.id)}
                className="border border-border bg-card/50 p-5 text-left transition hover:border-primary hover:bg-card"
              >
                <p className="font-mono text-xs uppercase tracking-widest text-primary">
                  {item.subtitle}
                </p>
                <h3 className="mt-2 font-display text-2xl">{item.title}</h3>
                <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{item.details}</p>
                <span className="mt-6 block font-mono text-xs text-primary">
                  INICIAR NESTA DIFICULDADE →
                </span>
              </button>
            ))}
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-background px-3 py-5 text-foreground sm:px-8 sm:py-8">
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-5">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.3em] text-primary">
              Caso 03 · Greybridge, Flórida · 1998
            </p>
            <h1 className="mt-2 font-display text-4xl sm:text-5xl">O Segredo de Greybridge</h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
              Dexter Morgan revisita a morte de Eleanor Whitmore depois que uma fita anônima chega
              ao laboratório de Miami Metro.
            </p>
          </div>
          <button
            type="button"
            onClick={onBack}
            className="min-h-10 border border-primary px-3 py-2 font-mono text-xs text-primary hover:bg-primary/10"
          >
            ← Menu de casos
          </button>
        </div>

        <CaseHeroImage
          src="/images/painscreek-investigation.webp"
          alt="Investigador diante de uma cidade abandonada e da mansão Whitmore em Greybridge"
          caption="Arquivo de cena · Greybridge · 1998"
        />
        <div className="mt-4 grid gap-3 lg:grid-cols-[minmax(0,1fr)_auto]">
          <div
            className="flex flex-wrap items-center gap-3 border border-border bg-card/30 p-3"
            aria-label="Controles de áudio"
          >
            <button
              type="button"
              onClick={onToggleSound}
              aria-pressed={soundOn}
              className="min-h-10 border border-primary/60 px-3 py-2 font-mono text-[10px] uppercase tracking-wider hover:border-primary"
            >
              Trilha: {soundOn ? "ligada" : "desligada"}
            </button>
            <label className="flex min-h-10 items-center gap-2 border border-border px-3 py-2 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
              Música {Math.round(musicVolume * 100)}%
              <input
                type="range"
                min="0"
                max="1"
                step="0.01"
                value={musicVolume}
                onChange={(event) => onMusicVolumeChange(Number(event.target.value))}
                aria-label="Volume da música de Painscreek"
                className="w-24 accent-primary"
              />
            </label>
            <button
              type="button"
              onClick={() => onAmbientVolumeChange(ambientVolume > 0 ? 0 : 0.28)}
              aria-pressed={ambientVolume > 0}
              className="min-h-10 border border-border px-3 py-2 font-mono text-[10px] uppercase tracking-wider hover:border-primary"
            >
              Ambiente: {ambientVolume > 0 ? "ligado" : "desligado"}
            </button>
            <label className="flex min-h-10 items-center gap-2 border border-border px-3 py-2 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
              Ambiente {Math.round(ambientVolume * 100)}%
              <input
                type="range"
                min="0"
                max="1"
                step="0.01"
                value={ambientVolume}
                onChange={(event) => onAmbientVolumeChange(Number(event.target.value))}
                aria-label="Volume do ambiente"
                className="w-24 accent-primary"
              />
            </label>
          </div>
          <div className="border border-border px-4 py-3 font-mono text-xs text-muted-foreground">
            <p>
              DIFICULDADE:{" "}
              <span className="text-primary">
                {DIFFICULTIES.find((item) => item.id === difficulty)?.title.toUpperCase()}
              </span>
            </p>
            <p className="mt-2">
              EVIDÊNCIAS: {found.length}/{EVIDENCE.length}
            </p>
            <p className="mt-2">PONTUAÇÃO: {score}/100</p>
            <p className="mt-2">INTERROGATÓRIOS: {interrogationScore}/100</p>
            <p className="mt-1 text-[10px] text-primary">{interrogationRank.toUpperCase()}</p>
            <p className="mt-1 text-[10px] text-muted-foreground">
              {interviewedSuspects.length}/3 acertos · {interrogationMistakes} erros
            </p>
            <p className="mt-2 text-[10px] text-primary">SALVAMENTO AUTOMÁTICO ATIVO</p>
            <button className="mt-3 underline hover:text-primary" onClick={() => resetCase()}>
              Reiniciar / trocar dificuldade
            </button>
          </div>
          <div className="flex flex-wrap gap-2 lg:col-span-2">
            <button
              type="button"
              onClick={() =>
                setHintDialog({
                  id: "how",
                  hint: "Investigue os locais, reúna evidências e compare os depoimentos.",
                  revealed: true,
                })
              }
              className="min-h-10 border border-border px-3 py-2 font-mono text-xs"
            >
              Como jogar
            </button>
            <button
              type="button"
              onClick={() =>
                setHintDialog({
                  id: "hint",
                  hint: "Cruze evidências independentes antes de acusar alguém.",
                  revealed: false,
                })
              }
              className="min-h-10 border border-border px-3 py-2 font-mono text-xs"
            >
              Dicas
            </button>
          </div>
        </div>

        <HarryCodePanel line={harryLine} onDismiss={() => setHarryLine(null)} />

        <section className="mt-6 border border-border bg-card/30 p-5 sm:p-6">
          <p className="font-mono text-xs uppercase tracking-[0.25em] text-primary">
            Briefing · Miami Metro
          </p>
          <p className="mt-3 leading-relaxed">
            Em outubro de 1998, Eleanor Whitmore foi encontrada morta em sua casa em Greybridge. A
            investigação foi encerrada após o depoimento de um único suspeito. Agora, uma gravação
            recuperada sugere que a cena foi limpa e que um registro oficial foi adulterado. Seu
            trabalho é reconstruir os fatos — e descobrir quem está mentindo.
          </p>
        </section>

        <div className="mt-6 grid gap-6 lg:grid-cols-[0.85fr_1.15fr]">
          <section className="border border-border p-4 sm:p-5">
            <h2 className="font-display text-2xl">Locais de investigação</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Visite cada local e registre os itens importantes.
            </p>
            <div className="mt-4 grid gap-2">
              {LOCATIONS.map((location) => (
                <button
                  key={location.id}
                  onClick={() => inspectLocation(location.id)}
                  className={`border p-3 text-left transition ${activeLocation === location.id ? "border-primary bg-primary/5" : "border-border hover:border-primary/60"}`}
                >
                  <span className="block font-medium">{location.name}</span>
                  <span className="mt-1 block text-xs text-muted-foreground">
                    {location.description}
                  </span>
                  {visited.includes(location.id) && (
                    <span className="mt-2 block font-mono text-[10px] text-primary">
                      LOCAL EXAMINADO
                    </span>
                  )}
                </button>
              ))}
            </div>
          </section>

          {mobileSceneOpen && isMobile && (
            <button
              type="button"
              aria-label="Fechar cena"
              onClick={() => setMobileSceneOpen(false)}
              className="fixed inset-0 z-40 bg-black/75 lg:hidden"
            />
          )}
          <section
            aria-label={`Cena ativa: ${currentLocation.name}`}
            className={`border border-border bg-background p-4 sm:p-5 ${isMobile ? (mobileSceneOpen ? "fixed inset-3 z-50 overflow-y-auto shadow-2xl" : "hidden") : "block"} lg:static lg:z-auto lg:block lg:overflow-visible lg:bg-transparent lg:shadow-none`}
          >
            <div className="mb-4 flex items-center justify-between gap-3 lg:hidden">
              <p className="font-mono text-xs uppercase tracking-[0.2em] text-primary">
                Cena da investigação
              </p>
              <button
                type="button"
                onClick={() => setMobileSceneOpen(false)}
                className="min-h-10 shrink-0 border border-border px-3 py-2 font-mono text-xs hover:border-primary"
              >
                ← VOLTAR
              </button>
            </div>
            <p className="font-mono text-xs uppercase tracking-[0.25em] text-primary">Cena ativa</p>
            <h2 className="mt-2 font-display text-2xl">{currentLocation.name}</h2>
            <p className="mt-2 text-sm text-muted-foreground">{currentLocation.description}</p>
            <div className="mt-5 space-y-3">
              {locationEvidence.map((item) => (
                <article key={item.id} className="border border-border bg-card/50 p-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <h3 className="font-medium">{item.title}</h3>
                    {found.includes(item.id) ? (
                      <span className="font-mono text-[10px] text-primary">REGISTRADO</span>
                    ) : (
                      <button
                        onClick={() => inspectEvidence(item.id)}
                        className="font-mono text-[10px] text-primary underline"
                      >
                        EXAMINAR
                      </button>
                    )}
                  </div>
                  {found.includes(item.id) && (
                    <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
                      {item.body}
                    </p>
                  )}
                </article>
              ))}
            </div>
            {locationEvidence.every((item) => found.includes(item.id)) && (
              <p className="mt-4 border-l-2 border-primary pl-3 text-sm text-muted-foreground">
                Não há mais evidências óbvias neste local. Procure contradições entre documentos.
              </p>
            )}
          </section>
        </div>

        <section className="mt-6 border border-border p-4 sm:p-6">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="font-mono text-xs uppercase tracking-[0.25em] text-primary">
                Caderno de investigação
              </p>
              <h2 className="mt-2 font-display text-2xl">Dossiê de evidências</h2>
            </div>
            <p className="font-mono text-xs text-muted-foreground">
              {found.length} DE {EVIDENCE.length} REGISTRADAS
            </p>
          </div>
          <div className="mt-4 h-1.5 overflow-hidden bg-muted">
            <div
              className="h-full bg-primary transition-all"
              style={{ width: `${(found.length / EVIDENCE.length) * 100}%` }}
            />
          </div>
          <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {EVIDENCE.map((item) => {
              const registered = found.includes(item.id);
              const locationId =
                LOCATIONS.find((location) => location.name === item.location)?.id ?? "house";
              return (
                <article key={item.id} className="border border-border bg-card/30 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-medium">{item.title}</h3>
                    <span
                      className={`shrink-0 font-mono text-[10px] ${registered ? "text-primary" : "text-muted-foreground"}`}
                    >
                      {registered ? "REGISTRADA" : "PENDENTE"}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">{item.location}</p>
                  {registered ? (
                    <p className="mt-3 whitespace-pre-line text-sm leading-relaxed">{item.body}</p>
                  ) : (
                    <p className="mt-3 text-sm text-muted-foreground">
                      Esta evidência ainda não foi examinada.
                    </p>
                  )}
                  <button
                    onClick={() => inspectLocation(locationId)}
                    className="mt-3 border border-border px-3 py-2 font-mono text-[10px] text-primary hover:border-primary"
                  >
                    {activeLocation === locationId ? "LOCAL SELECIONADO" : "SELECIONAR LOCAL"}
                  </button>
                </article>
              );
            })}
          </div>
          <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { label: "Locais visitados", value: `${visited.length}/${LOCATIONS.length}` },
              { label: "Mecanismos abertos", value: `${Number(safeOpen) + Number(depotOpen)}/2` },
              {
                label: "Dedução validada",
                value: `${Number(timelineSolved) + Number(forensicSolved)}/2`,
              },
              { label: "Penalidades", value: `${hintsUsed.length} dicas · ${mistakes} erros` },
            ].map((item) => (
              <div key={item.label} className="border border-border p-3">
                <p className="text-xs text-muted-foreground">{item.label}</p>
                <p className="mt-1 font-mono text-sm">{item.value}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="mt-6 border border-border p-4 sm:p-6">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="font-mono text-xs uppercase tracking-[0.25em] text-primary">
                Análise cruzada
              </p>
              <h2 className="mt-2 font-display text-2xl">Conexões entre evidências</h2>
            </div>
            <p className="font-mono text-xs text-muted-foreground">
              {confirmedConnections.length}/{EVIDENCE_CONNECTIONS.length} CONEXÕES REGISTRADAS
            </p>
          </div>
          <p className="mt-2 max-w-3xl text-sm text-muted-foreground">
            Selecione duas evidências já examinadas e cruze as informações. Uma conexão só será
            registrada quando houver apoio nos documentos; combinações sem sustentação contam como
            erro.
          </p>
          <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {EVIDENCE.map((item) => {
              const registered = found.includes(item.id);
              const selected = selectedConnectionEvidence.includes(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  disabled={!registered}
                  onClick={() => toggleConnectionEvidence(item.id)}
                  aria-pressed={selected}
                  className={`border p-3 text-left transition disabled:cursor-not-allowed disabled:opacity-40 ${selected ? "border-primary bg-primary/10" : "border-border hover:border-primary/60"}`}
                >
                  <span className="block text-sm font-medium">{item.title}</span>
                  <span className="mt-1 block font-mono text-[10px] text-muted-foreground">
                    {registered
                      ? selected
                        ? "SELECIONADA"
                        : "EVIDÊNCIA DISPONÍVEL"
                      : "EXAMINE PRIMEIRO"}
                  </span>
                </button>
              );
            })}
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <p className="text-sm text-muted-foreground">
              {selectedConnectionEvidence.length}/2 pistas selecionadas
            </p>
            <button
              type="button"
              disabled={selectedConnectionEvidence.length !== 2}
              onClick={connectSelectedEvidence}
              className="border border-primary px-4 py-3 font-mono text-xs text-primary disabled:cursor-not-allowed disabled:opacity-40"
            >
              CRUZAR EVIDÊNCIAS
            </button>
            <button
              type="button"
              onClick={() => {
                setSelectedConnectionEvidence([]);
                setConnectionMessage("");
              }}
              className="border border-border px-4 py-3 font-mono text-xs text-muted-foreground hover:border-primary"
            >
              LIMPAR SELEÇÃO
            </button>
          </div>
          {connectionMessage && (
            <p role="status" className="mt-3 border-l-2 border-primary pl-3 text-sm text-primary">
              {connectionMessage}
            </p>
          )}
          <div className="mt-5 space-y-3">
            {confirmedConnections.length === 0 ? (
              <p className="border border-dashed border-border p-4 text-sm text-muted-foreground">
                Nenhuma conexão registrada. Examine as pistas nos locais para começar a cruzar
                informações.
              </p>
            ) : (
              confirmedConnections.map((id) => {
                const connection = EVIDENCE_CONNECTIONS.find((item) => item.id === id);
                if (!connection) return null;
                const titles = connection.evidence.map(
                  (evidenceId) => EVIDENCE.find((item) => item.id === evidenceId)?.title,
                );
                return (
                  <article
                    key={connection.id}
                    className="border border-primary/40 bg-primary/5 p-4"
                  >
                    <p className="font-mono text-[10px] uppercase tracking-wider text-primary">
                      CONEXÃO CONFIRMADA
                    </p>
                    <h3 className="mt-1 font-medium">{connection.title}</h3>
                    <p className="mt-1 text-xs text-muted-foreground">{titles.join(" + ")}</p>
                    <p className="mt-3 text-sm leading-relaxed">{connection.insight}</p>
                  </article>
                );
              })
            )}
          </div>
        </section>

        <section className="mt-6 border border-border p-4 sm:p-6">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="font-mono text-xs uppercase tracking-[0.25em] text-primary">
                Quadro de suspeitos
              </p>
              <h2 className="mt-2 font-display text-2xl">Versões sob suspeita</h2>
            </div>
            <div className="text-right font-mono text-[10px] text-muted-foreground">
              {
                SUSPECTS.filter((person) => person.required.every((id) => found.includes(id)))
                  .length
              }
              /3 PERFIS CRUZADOS
              <p className="mt-1">{interviewedSuspects.length}/3 DEPOIMENTOS REGISTRADOS</p>
            </div>
          </div>
          <p className="mt-2 max-w-3xl text-sm text-muted-foreground">
            Compare o que cada pessoa poderia saber com o que as evidências realmente demonstram. Um
            motivo não prova culpa: procure contradições verificáveis antes de acusar. Depois de
            cruzar um perfil, confronte o depoimento com uma evidência. Entrevistas são opcionais;
            tentativas incorretas reduzem sua classificação, mas não bloqueiam a acusação.
          </p>
          <div className="mt-4 grid gap-3 lg:grid-cols-3">
            {SUSPECTS.map((person, index) => {
              const profileComplete = person.required.every((id) => found.includes(id));
              const selectedEvidence = selectedInterrogationEvidence[person.name] ?? "";
              const feedback = interrogationFeedback[person.name];
              return (
                <article
                  key={person.name}
                  className="flex flex-col border border-border bg-card/30 p-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-display text-xl">{person.name}</h3>
                      <p className="mt-1 text-xs text-muted-foreground">{person.role}</p>
                    </div>
                    <span
                      className={`font-mono text-[10px] ${profileComplete ? "text-primary" : "text-muted-foreground"}`}
                    >
                      {profileComplete ? "CRUZADO" : "INCOMPLETO"}
                    </span>
                  </div>
                  {profileComplete ? (
                    <>
                      <p className="mt-4 text-sm">
                        <strong>Possível motivo</strong>
                        <br />
                        {person.motive}
                      </p>
                      <p className="mt-3 text-sm">
                        <strong>Versão / contexto</strong>
                        <br />
                        {person.alibi}
                      </p>
                      <p className="mt-3 border-l-2 border-primary/60 pl-3 text-sm text-muted-foreground">
                        <strong>Contradição a avaliar</strong>
                        <br />
                        {person.contradiction}
                      </p>
                      <p className="mt-auto pt-4 font-mono text-[10px] text-primary">
                        BASE: {person.evidenceLabel}
                      </p>
                    </>
                  ) : (
                    <div className="mt-4 flex-1 border-t border-border pt-4">
                      <p className="text-sm text-muted-foreground">
                        Perfil parcialmente oculto. Registre as evidências necessárias para cruzar
                        esta versão.
                      </p>
                      <p className="mt-3 font-mono text-[10px] text-muted-foreground">
                        EVIDÊNCIAS NECESSÁRIAS:{" "}
                        {person.required.filter((id) => !found.includes(id)).length}
                      </p>
                    </div>
                  )}
                  {profileComplete && (
                    <div className="mt-4 border-t border-border pt-4">
                      {interviewedSuspects.includes(person.name) ? (
                        <div role="status" className="border-l-2 border-primary pl-3">
                          <p className="font-mono text-[10px] uppercase text-primary">
                            DEPOIMENTO REGISTRADO
                          </p>
                          <p className="mt-2 text-sm text-muted-foreground">
                            {person.interrogationResponse}
                          </p>
                          <audio
                            ref={(element) => {
                              interrogationVoiceRefs.current[person.name] = element;
                            }}
                            className="mt-3 w-full"
                            controls
                            autoPlay={soundOn && lastInterrogatedSuspect === person.name}
                            muted={!soundOn}
                            preload="auto"
                            src={person.interrogationAudio}
                            aria-label={`Dublagem do depoimento de ${person.name}`}
                            onPlay={() => {
                              stopInterrogationVoices(person.name);
                              setLastInterrogatedSuspect((current) =>
                                current === person.name ? null : current,
                              );
                            }}
                          />
                          {!soundOn && (
                            <p className="mt-2 text-xs text-muted-foreground">
                              Ative o som para ouvir a dublagem e os efeitos.
                            </p>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              const dialogue = PAINSCREEK_DIALOGUES[person.name];
                              if (dialogue) setActiveDialogue(dialogue);
                            }}
                            className="mt-3 min-h-10 border border-primary/60 px-3 py-2 font-mono text-[10px] uppercase text-primary hover:bg-primary/5"
                          >
                            Fazer perguntas de seguimento
                          </button>
                        </div>
                      ) : (
                        <>
                          <label
                            htmlFor={`interrogation-evidence-${index}`}
                            className="block text-xs text-muted-foreground"
                          >
                            {person.interrogationPrompt}
                          </label>
                          <select
                            id={`interrogation-evidence-${index}`}
                            value={selectedEvidence}
                            onChange={(event) => {
                              setSelectedInterrogationEvidence((current) => ({
                                ...current,
                                [person.name]: event.target.value,
                              }));
                              setInterrogationFeedback((current) => {
                                const next = { ...current };
                                delete next[person.name];
                                return next;
                              });
                            }}
                            className="mt-2 w-full border border-border bg-background px-3 py-2 text-sm"
                          >
                            <option value="">Selecione uma evidência registrada</option>
                            {EVIDENCE.filter((item) => found.includes(item.id)).map((item) => (
                              <option key={item.id} value={item.id}>
                                {item.title} — {item.location}
                              </option>
                            ))}
                          </select>
                          <button
                            type="button"
                            disabled={!selectedEvidence}
                            onClick={() => interrogateSuspect(person)}
                            className="mt-3 border border-primary px-3 py-2 font-mono text-[10px] text-primary disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            CONFRONTAR DEPOIMENTO
                          </button>
                          {feedback && (
                            <p
                              role="status"
                              className="mt-3 border-l-2 border-border pl-3 text-sm text-muted-foreground"
                            >
                              {feedback}
                            </p>
                          )}
                        </>
                      )}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </section>

        <section className="mt-6 border border-border p-4 sm:p-6">
          <p className="font-mono text-xs uppercase tracking-[0.25em] text-primary">
            Bancada de análise
          </p>
          <h2 className="mt-2 font-display text-2xl">Fechaduras e mecanismos</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Os códigos estão nos documentos. No modo Dexter, nenhuma pista será apontada
            automaticamente.
          </p>
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            <div className="border border-border bg-card/40 p-4">
              <h3 className="font-medium">Cofre da casa Whitmore {safeOpen && "· ABERTO"}</h3>
              <p className="mt-2 text-sm text-muted-foreground">
                Descubra o código usando as evidências reunidas durante a investigação.
              </p>
              <button
                onClick={() =>
                  setHintDialog({
                    id: "safe",
                    hint: "Eleanor escreveu a data-chave na carta que deixou. Observe como a data pode ser convertida em quatro dígitos.",
                    revealed: false,
                  })
                }
                className="mt-3 border border-border px-3 py-2 font-mono text-xs text-primary transition hover:border-primary"
              >
                DICAS
              </button>
              {!safeOpen && (
                <div className="mt-3 flex gap-2">
                  <input
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    maxLength={4}
                    inputMode="numeric"
                    placeholder="4 dígitos"
                    className="min-w-0 flex-1 border border-border bg-background px-3 py-2 font-mono"
                  />
                  <button
                    onClick={() => submitCode("safe")}
                    className="border border-primary px-4 py-2 font-mono text-xs text-primary"
                  >
                    ABRIR
                  </button>
                </div>
              )}
              {safeOpen && (
                <p className="mt-2 text-sm text-primary">
                  A fita estava escondida no forro do cofre.
                </p>
              )}
            </div>
            <div className="border border-border bg-card/40 p-4">
              <h3 className="font-medium">Depósito do cais {depotOpen && "· ABERTO"}</h3>
              <p className="mt-2 text-sm text-muted-foreground">
                Procure as referências que conectam a fotografia ao depósito do cais.
              </p>
              <button
                onClick={() =>
                  setHintDialog({
                    id: "depot",
                    hint: "Leia o verso da fotografia encontrada no arquivo do xerife. As duas referências ali devem ser combinadas em um único código.",
                    revealed: false,
                  })
                }
                className="mt-3 border border-border px-3 py-2 font-mono text-xs text-primary transition hover:border-primary"
              >
                DICAS
              </button>
              {!depotOpen && (
                <div className="mt-3 flex gap-2">
                  <input
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    maxLength={4}
                    inputMode="numeric"
                    placeholder="4 dígitos"
                    className="min-w-0 flex-1 border border-border bg-background px-3 py-2 font-mono"
                  />
                  <button
                    onClick={() => submitCode("depot")}
                    className="border border-primary px-4 py-2 font-mono text-xs text-primary"
                  >
                    ABRIR
                  </button>
                </div>
              )}
              {depotOpen && (
                <p className="mt-2 text-sm text-primary">
                  A caixa 19 contém o recibo que liga Renner ao depósito.
                </p>
              )}
            </div>
          </div>
          {codeMessage && (
            <p role="status" className="mt-4 border-l-2 border-primary pl-3 text-sm">
              {codeMessage}
            </p>
          )}
        </section>

        <section className="mt-6 grid gap-6 lg:grid-cols-2">
          <div className="border border-border p-4 sm:p-6">
            <p className="font-mono text-xs uppercase tracking-[0.25em] text-primary">
              Reconstrução temporal
            </p>
            <h2 className="mt-2 font-display text-2xl">O que aconteceu naquela noite?</h2>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              A versão oficial diz que Renner deixou o posto antes do crime e não retornou. O livro
              de entrada tem duas marcações; a fita coloca em dúvida o local do encontro.
            </p>
            <button
              onClick={() =>
                setHintDialog({
                  id: "timeline",
                  hint: "Compare as duas marcações do livro de entrada com o detalhe do sino mencionado na fita. Uma dessas informações torna a versão oficial impossível.",
                  revealed: false,
                })
              }
              className="mt-3 border border-border px-3 py-2 font-mono text-xs text-primary transition hover:border-primary"
            >
              DICAS
            </button>
            {!timelineSolved ? (
              <>
                {!canSolveTimeline && (
                  <p className="mt-4 border-l-2 border-primary/60 pl-3 text-sm text-muted-foreground">
                    Para validar esta dedução, examine primeiro o Livro de entrada no arquivo do
                    xerife e a Transcrição da fita na capela.
                  </p>
                )}
                <label className="mt-4 block text-sm" htmlFor="timeline">
                  Qual conclusão é sustentada pelas evidências?
                </label>
                <select
                  id="timeline"
                  value={timelineAnswer}
                  onChange={(e) => setTimelineAnswer(e.target.value)}
                  disabled={!canSolveTimeline}
                  className="mt-2 w-full border border-border bg-background px-3 py-3 text-sm disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <option value="">Selecione uma conclusão</option>
                  <option value="a">A fita prova que Eleanor nunca saiu de casa.</option>
                  <option value="b">
                    O registro de retorno contradiz o álibi de Renner; a fita também contém um
                    detalhe temporal impossível.
                  </option>
                  <option value="c">
                    O sino confirma que o encontro ocorreu na capela naquela noite.
                  </option>
                </select>
                <button
                  disabled={!canSolveTimeline || !timelineAnswer}
                  onClick={() => {
                    if (timelineAnswer === "b") setTimelineSolved(true);
                    else setMistakes((current) => current + 1);
                  }}
                  className="mt-3 border border-primary px-4 py-2 font-mono text-xs text-primary disabled:cursor-not-allowed disabled:opacity-40"
                >
                  CONFERIR DEDUÇÃO
                </button>
                {timelineAnswer && timelineAnswer !== "b" && (
                  <p className="mt-3 text-sm text-muted-foreground">
                    {difficulty === "investigador"
                      ? "Releia o livro de entrada e lembre-se: o sino estava quebrado."
                      : "Essa conclusão não explica todas as contradições do arquivo."}
                  </p>
                )}
              </>
            ) : (
              <p className="mt-4 text-sm text-primary">
                Dedução confirmada: o álibi de Renner não se sustenta e a gravação não pode ser
                interpretada literalmente.
              </p>
            )}
          </div>
          <div className="border border-border p-4 sm:p-6">
            <p className="font-mono text-xs uppercase tracking-[0.25em] text-primary">
              Análise forense · Dexter
            </p>
            <h2 className="mt-2 font-display text-2xl">O detalhe que não combina</h2>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              A ausência de sangue no corredor, o detergente nas mãos e a tinta azul sob as unhas
              sugerem que a vítima tocou em algo pouco antes de morrer.
            </p>
            <button
              onClick={() =>
                setHintDialog({
                  id: "forensics",
                  hint: "Procure outro item do caso que tenha tinta azul. O vestígio sob as unhas de Eleanor pode conectar a vítima ao depósito.",
                  revealed: false,
                })
              }
              className="mt-3 border border-border px-3 py-2 font-mono text-xs text-primary transition hover:border-primary"
            >
              DICAS
            </button>
            {!forensicSolved ? (
              <>
                {!canSolveForensics && (
                  <p className="mt-4 border-l-2 border-primary/60 pl-3 text-sm text-muted-foreground">
                    Para validar a análise, examine o Relatório preliminar no hospital e o Recibo do
                    depósito no cais.
                  </p>
                )}
                <label className="mt-4 block text-sm" htmlFor="forensics">
                  Qual evidência conecta a vítima ao depósito?
                </label>
                <select
                  id="forensics"
                  value={forensicAnswer}
                  onChange={(e) => setForensicAnswer(e.target.value)}
                  disabled={!canSolveForensics}
                  className="mt-2 w-full border border-border bg-background px-3 py-3 text-sm disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <option value="">Selecione uma análise</option>
                  <option value="a">O detergente prova que Eleanor limpou a casa inteira.</option>
                  <option value="b">
                    A tinta azul sob as unhas combina com o recibo recém-impresso e limpo do
                    depósito.
                  </option>
                  <option value="c">A ausência de sangue prova que a morte foi natural.</option>
                </select>
                <button
                  disabled={!canSolveForensics || !forensicAnswer}
                  onClick={() => {
                    if (forensicAnswer === "b") setForensicSolved(true);
                    else setMistakes((current) => current + 1);
                  }}
                  className="mt-3 border border-primary px-4 py-2 font-mono text-xs text-primary disabled:cursor-not-allowed disabled:opacity-40"
                >
                  VALIDAR ANÁLISE
                </button>
                {forensicAnswer && forensicAnswer !== "b" && (
                  <p className="mt-3 text-sm text-muted-foreground">
                    Procure um vestígio físico que também apareça em outro item do caso.
                  </p>
                )}
              </>
            ) : (
              <p className="mt-4 text-sm text-primary">
                Análise validada: a tinta conecta o contato de Eleanor ao recibo do depósito.
              </p>
            )}
          </div>
        </section>

        <section className="mt-6 border border-border p-4 sm:p-6">
          <p className="font-mono text-xs uppercase tracking-[0.25em] text-primary">
            Conclusão do caso
          </p>
          <h2 className="mt-2 font-display text-2xl">Quem adulterou a investigação?</h2>
          <p className="mt-3 max-w-3xl text-sm leading-relaxed text-muted-foreground">
            Selecione o suspeito e confronte sua escolha com os registros, o recibo e a análise
            forense. Uma acusação só será aceita quando as principais linhas de investigação
            estiverem concluídas.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            {["Paul Renner", "Dr. Henry Vale", "Pastor Matthew Cole"].map((name) => (
              <button
                key={name}
                disabled={!canAccuse || ending || accusationSubmitted}
                onClick={() => setSuspect(name)}
                className={`border px-4 py-3 text-sm disabled:cursor-not-allowed disabled:opacity-40 ${suspect === name ? "border-primary bg-primary/5 text-primary" : "border-border hover:border-primary/60"}`}
              >
                {name}
              </button>
            ))}
          </div>
          <button
            disabled={!canAccuse || !suspect || ending || accusationSubmitted}
            onClick={() => {
              setAccusationSubmitted(true);
              setEnding(true);
              setHarryLine(
                suspect === "Paul Renner"
                  ? "O instinto abriu a porta. Foram as provas que fecharam o caso."
                  : "A primeira regra do Código é ter certeza. Revise quem as provas realmente apontam.",
              );
              const correctActions =
                found.length +
                confirmedConnections.length +
                Number(safeOpen) +
                Number(depotOpen) +
                Number(timelineSolved) +
                Number(forensicSolved) +
                interviewedSuspects.length;
              recordCaseCompletion({
                caseId: "painscreek",
                score,
                hints: hintsUsed.length,
                mistakes,
                correctConclusion: suspect === "Paul Renner",
                elapsedSeconds: finishCaseTimer("painscreek"),
                correctActions,
                totalActions: correctActions + mistakes,
                correctInterrogations: interviewedSuspects.length,
                interrogationMistakes,
              });
            }}
            className="mt-5 border border-primary px-5 py-3 font-mono text-xs text-primary disabled:cursor-not-allowed disabled:opacity-40"
          >
            FECHAR O CASO
          </button>
          {!canAccuse && !ending && !accusationSubmitted && (
            <p className="mt-3 text-xs text-muted-foreground">
              Para concluir, examine todas as seis evidências, abra os dois mecanismos e valide a
              cronologia e a análise forense. A acusação final só poderá ser feita uma vez.
            </p>
          )}
          {ending && (
            <div role="status" className="mt-5 border border-primary/60 bg-primary/5 p-5">
              {suspect === "Paul Renner" ? (
                <>
                  <p className="font-mono text-xs uppercase tracking-widest text-primary">
                    Caso reconstruído
                  </p>
                  <h3 className="mt-2 font-display text-2xl">O álibi era a última mentira</h3>
                  <p className="mt-3 text-sm leading-relaxed">
                    Renner usou seu retorno não registrado para voltar à casa de Eleanor, limpou a
                    cena e alterou o arquivo. A tinta azul e o recibo do depósito ligam a vítima à
                    caixa escondida; a fita foi deixada para que alguém percebesse a contradição do
                    sino. A investigação oficial terminou cedo demais — e agora Dexter sabe por quê.
                  </p>
                  <p className="mt-4 font-mono text-xs text-primary">
                    EVIDÊNCIAS REGISTRADAS: {found.length}/{EVIDENCE.length}
                  </p>
                  <p className="mt-2 text-sm text-muted-foreground">
                    {allFound
                      ? "Arquivo completo: todas as evidências foram examinadas."
                      : "O caso foi resolvido, mas ainda existem evidências não examinadas neste arquivo."}
                  </p>
                  <div className="mt-5 border-t border-border pt-4">
                    <h4 className="font-display text-xl">Relatório de encerramento</h4>
                    <div className="mt-3 grid gap-3 sm:grid-cols-2">
                      <div className="border border-border p-3">
                        <p className="font-mono text-[10px] uppercase text-muted-foreground">
                          Reconstrução temporal
                        </p>
                        <p className="mt-1 text-sm">
                          {timelineSolved
                            ? "Validada — o registro de retorno contradiz a versão oficial."
                            : "Não validada."}
                        </p>
                      </div>
                      <div className="border border-border p-3">
                        <p className="font-mono text-[10px] uppercase text-muted-foreground">
                          Análise forense
                        </p>
                        <p className="mt-1 text-sm">
                          {forensicSolved
                            ? "Validada — tinta azul e recibo estabelecem uma conexão material."
                            : "Não validada."}
                        </p>
                      </div>
                      <div className="border border-border p-3">
                        <p className="font-mono text-[10px] uppercase text-muted-foreground">
                          Mecanismos
                        </p>
                        <p className="mt-1 text-sm">
                          {Number(safeOpen) + Number(depotOpen)}/2 abertos
                        </p>
                      </div>
                      <div className="border border-border p-3">
                        <p className="font-mono text-[10px] uppercase text-muted-foreground">
                          Disciplina investigativa
                        </p>
                        <p className="mt-1 text-sm">
                          {hintsUsed.length} dicas · {mistakes} erros · {score}/100 pontos
                        </p>
                      </div>
                    </div>
                    <h4 className="mt-5 font-display text-lg">Cadeia de evidências</h4>
                    <ul className="mt-2 space-y-2 text-sm">
                      {EVIDENCE.map((item) => (
                        <li key={item.id} className="flex gap-2">
                          <span
                            className={
                              found.includes(item.id) ? "text-primary" : "text-muted-foreground"
                            }
                          >
                            {found.includes(item.id) ? "✓" : "○"}
                          </span>
                          <span>
                            <strong>{item.title}</strong> —{" "}
                            {found.includes(item.id) ? "examinada" : "não examinada"}{" "}
                            <span className="text-muted-foreground">({item.location})</span>
                          </span>
                        </li>
                      ))}
                    </ul>
                    <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
                      A classificação mede a disciplina da partida: cada dica aberta custa 15 pontos
                      e cada resposta incorreta custa 5. A pontuação não substitui a qualidade da
                      prova; uma acusação correta exige que as duas deduções e os dois mecanismos
                      tenham sido concluídos.
                    </p>
                  </div>
                </>
              ) : (
                <>
                  <p className="font-mono text-xs uppercase tracking-widest text-primary">
                    Conclusão inconsistente
                  </p>
                  <h3 className="mt-2 font-display text-2xl">A acusação não se sustenta</h3>
                  <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                    Você encerrou a investigação apontando {suspect}, mas as provas não sustentam
                    essa conclusão. A acusação foi registrada e não pode ser tentada novamente nesta
                    partida. Se quiser investigar de novo, reinicie o caso e reúna as evidências
                    antes de decidir.
                  </p>
                </>
              )}
              <div className="mt-5 border-t border-border pt-4">
                <p className="font-mono text-xs uppercase tracking-widest text-primary">
                  Classificação final
                </p>
                <p className="mt-2 font-display text-2xl">{finalRank}</p>
                <p className="mt-2 text-sm">
                  Pontuação: <strong>{score}/100</strong>
                </p>
                <p className="mt-2 text-sm">
                  Ranking dos interrogatórios: <strong>{interrogationRank}</strong>
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {interrogationScore}/100 · {interviewedSuspects.length}/3 respostas corretas ·{" "}
                  {interrogationMistakes} tentativas incorretas.
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Dicas: {hintsUsed.length} × 15 = {hintsUsed.length * 15} pontos · erros:{" "}
                  {mistakes} × 5 = {mistakes * 5} pontos de penalidade.
                </p>
              </div>
            </div>
          )}
        </section>
        {hintDialog && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
            role="presentation"
          >
            <section
              role="dialog"
              aria-modal="true"
              aria-labelledby="hint-dialog-title"
              className="w-full max-w-md border border-primary/60 bg-background p-6 shadow-2xl"
            >
              <p className="font-mono text-xs uppercase tracking-[0.25em] text-primary">
                Caderno de investigação
              </p>
              <h2 id="hint-dialog-title" className="mt-3 font-display text-2xl">
                {hintDialog.revealed ? "Dica desbloqueada" : "Antes de pedir uma dica"}
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
                {hintDialog.revealed
                  ? hintDialog.hint
                  : "Só utilize dicas se realmente não conseguir resolver sozinho. Cada dica aberta reduz 15 pontos; cada código ou dedução validada incorretamente reduz mais 5 pontos."}
              </p>
              <div className="mt-6 flex flex-wrap justify-end gap-3">
                <button
                  onClick={() => setHintDialog(null)}
                  className="border border-border px-4 py-3 font-mono text-xs transition hover:border-primary"
                >
                  {hintDialog.revealed ? "FECHAR" : "VOLTAR"}
                </button>
                {!hintDialog.revealed && (
                  <button
                    onClick={() => {
                      if (hintDialog && !hintsUsed.includes(hintDialog.id)) {
                        setHintsUsed((current) =>
                          current.includes(hintDialog.id) ? current : [...current, hintDialog.id],
                        );
                      }
                      setHintDialog((current) => (current ? { ...current, revealed: true } : null));
                    }}
                    className="border border-primary bg-primary/10 px-4 py-3 font-mono text-xs text-primary transition hover:bg-primary/20"
                  >
                    ABRIR DICA
                  </button>
                )}
              </div>
            </section>
          </div>
        )}
        {activeDialogue && (
          <StoryDialogue scene={activeDialogue} onClose={() => setActiveDialogue(null)} />
        )}
        <footer className="mt-8 flex flex-wrap justify-between gap-3 border-t border-border pt-4 font-mono text-[10px] text-muted-foreground">
          <span>DEXTER MORGAN · CADERNO DE INVESTIGAÇÃO</span>
          <button
            onClick={() => {
              resetCase();
            }}
            className="underline hover:text-primary"
          >
            REINICIAR CASO
          </button>
        </footer>
      </div>
    </main>
  );
}
