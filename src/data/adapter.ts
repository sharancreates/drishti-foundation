import type { EvalFixtures, VisitDetail, VisitSummary } from "./types";

export interface DataSource {
  listVisits(): Promise<VisitSummary[]>;
  getVisit(id: string): Promise<VisitDetail>;
  getEval(): Promise<EvalFixtures>;
}

async function fetchJson<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Failed to load ${url} (${res.status})`);
  }
  return (await res.json()) as T;
}

export const staticSource: DataSource = {
  listVisits() {
    return fetchJson<VisitSummary[]>("/data/visits.index.json");
  },
  getVisit(id: string) {
    return fetchJson<VisitDetail>(`/data/visits/${encodeURIComponent(id)}.json`);
  },
  getEval() {
    return fetchJson<EvalFixtures>("/data/eval.json");
  },
};
