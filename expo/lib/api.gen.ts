// lovable-skill: expo-backend-api@14. Generated from src/routes/api/public/ by `bun run gen:api`; do not edit.
import { api, setTokenProvider } from "./lovable-api";
import { getAccessToken } from "./api-auth";

export { ApiError } from "./lovable-api";

setTokenProvider(getAccessToken);

export interface DeleteAccountOutput {
  deleted: boolean;
}
export function deleteAccount(): Promise<DeleteAccountOutput> {
  return api.delete<DeleteAccountOutput>(`/api/public/account`);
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
