// lovable-skill: expo-backend-api@14. Generated from src/routes/api/public/ by `bun run gen:api`; do not edit.
import { api, setTokenProvider } from "./lovable-api";
import { getAccessToken } from "./api-auth";

export { ApiError } from "./lovable-api";

setTokenProvider(getAccessToken);

// An enum value in a response that this build was not generated with reaches screens as this literal.
export const UNKNOWN_ENUM_VALUE = "__unknown__";

interface EnumShape {
  enum?: unknown[];
  props?: Record<string, EnumShape>;
  items?: EnumShape;
  anyOf?: Record<string, EnumShape>;
}

function _knownEnums(value: unknown, shape: EnumShape): unknown {
  if (shape.enum) return shape.enum.includes(value) ? value : UNKNOWN_ENUM_VALUE;
  if (shape.anyOf) {
    const branch = shape.anyOf[value === null ? "null" : Array.isArray(value) ? "array" : typeof value];
    return branch ? _knownEnums(value, branch) : value;
  }
  if (Array.isArray(value)) {
    const items = shape.items;
    return items ? value.map((item) => _knownEnums(item, items)) : value;
  }
  if (value !== null && typeof value === "object" && shape.props) {
    const record = value as Record<string, unknown>;
    for (const [key, prop] of Object.entries(shape.props)) {
      if (Object.prototype.hasOwnProperty.call(record, key)) record[key] = _knownEnums(record[key], prop);
    }
  }
  return value;
}

export interface DeleteAccountOutput {
  deleted: boolean;
}
export function deleteAccount(): Promise<DeleteAccountOutput> {
  return api.delete<DeleteAccountOutput>(`/api/public/account`);
}

export interface GetChapterInput {
  id: string;
}
export interface GetChapterOutput {
  id: string;
  index: string;
  title: string;
  detail: string;
  stages: {
    id: string;
    title: string;
    subtitle: string | null;
    description: string | null;
    steps: {
      id: string;
      type: "read" | "ask" | "__unknown__";
      kind: "story" | "document" | "testimony" | "dialogue" | "choice" | "multi" | "text" | "order" | "__unknown__";
      title: string;
      body: string;
      source: string | null;
      note: string | null;
      imageUrl: string | null;
      imageCaption: string | null;
      audioUrl: string | null;
      lines: {
        speaker: string;
        text: string;
      }[];
      choices: {
        id: string;
        label: string;
        lines: {
          speaker: string;
          text: string;
        }[];
        audioUrl: string | null;
      }[];
      hint: string | null;
      options: {
        id: string;
        label: string;
        feedback: string | null;
      }[];
      answers: string[];
      open: boolean;
      success: string | null;
      requires: string[];
    }[];
  }[];
}
export function getChapter(input: GetChapterInput): Promise<GetChapterOutput> {
  const { id, ...rest } = input;
  return api.get<GetChapterOutput>(`/api/public/chapters/${encodeURIComponent(String(id))}` + "?input=" + encodeURIComponent(JSON.stringify(rest))).then((data) => _knownEnums(data, {"props":{"stages":{"items":{"props":{"steps":{"items":{"props":{"type":{"enum":["read","ask"]},"kind":{"enum":["story","document","testimony","dialogue","choice","multi","text","order"]}}}}}}}}}) as GetChapterOutput);
}

export interface ListCaseFilesOutput {
  siteUrl: string;
  files: {
    id: string;
    index: string;
    title: string;
    detail: string;
  }[];
}
export function listCaseFiles(): Promise<ListCaseFilesOutput> {
  return api.get<ListCaseFilesOutput>(`/api/public/case-files`);
}

export interface ListChaptersOutput {
  chapters: {
    id: string;
    index: string;
    title: string;
    detail: string;
    stepIds: string[];
    questionIds: string[];
  }[];
}
export function listChapters(): Promise<ListChaptersOutput> {
  return api.get<ListChaptersOutput>(`/api/public/chapters`);
}

export interface ListQuickCasesOutput {
  cases: {
    id: string;
    title: string;
    summary: string;
    sourceReference: string | null;
    briefing: string | null;
    objective: string | null;
    steps: {
      id: string;
      question: string;
      options: {
        id: string;
        label: string;
      }[];
      answer: string;
      explanation: string;
    }[];
  }[];
}
export function listQuickCases(): Promise<ListQuickCasesOutput> {
  return api.get<ListQuickCasesOutput>(`/api/public/quick-cases`);
}

export interface SyncChapterProgressInput {
  /**
   * @maxItems 40
   */
  chapters: {
    id: string;
    /**
     * @maxItems 600
     */
    done: string[];
    /**
     * @maxItems 100
     */
    picks: {
      step: string;
      option: string;
    }[];
  }[];
}
export interface SyncChapterProgressOutput {
  /**
   * @maxItems 40
   */
  chapters: {
    id: string;
    /**
     * @maxItems 600
     */
    done: string[];
    /**
     * @maxItems 100
     */
    picks: {
      step: string;
      option: string;
    }[];
  }[];
}
export function syncChapterProgress(input: SyncChapterProgressInput): Promise<SyncChapterProgressOutput> {
  return api.post<SyncChapterProgressOutput>(`/api/public/chapter-progress`, input);
}

export interface SyncQuickCaseProgressInput {
  /**
   * @maxItems 200
   */
  completed: string[];
}
export interface SyncQuickCaseProgressOutput {
  completed: string[];
}
export function syncQuickCaseProgress(input: SyncQuickCaseProgressInput): Promise<SyncQuickCaseProgressOutput> {
  return api.post<SyncQuickCaseProgressOutput>(`/api/public/quick-case-progress`, input);
}
