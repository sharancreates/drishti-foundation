import { openDB, type DBSchema, type IDBPDatabase } from "idb";
import type { Feedback, VisitDetail } from "./types";

export interface LocalStore {
  saveVisit(v: VisitDetail): Promise<void>;
  getVisit(id: string): Promise<VisitDetail | undefined>;
  listVisits(): Promise<VisitDetail[]>;
  saveFeedback(f: Feedback): Promise<void>;
  listFeedback(): Promise<Feedback[]>;
  exportFeedback(): Promise<Blob>;
  exportFeedbackCsv(): Promise<Blob>;
  deleteAll(): Promise<void>;
}

interface SecondReadDB extends DBSchema {
  visits: {
    key: string;
    value: VisitDetail;
  };
  feedback: {
    key: string;
    value: Feedback;
  };
}

const DB_NAME = "second-read-db";
const DB_VERSION = 1;

let dbPromise: Promise<IDBPDatabase<SecondReadDB>> | null = null;

function getDb(): Promise<IDBPDatabase<SecondReadDB>> {
  if (!dbPromise) {
    dbPromise = openDB<SecondReadDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains("visits")) {
          db.createObjectStore("visits", { keyPath: "id" });
        }
        if (!db.objectStoreNames.contains("feedback")) {
          db.createObjectStore("feedback", { keyPath: "visitId" });
        }
      },
    });
  }
  return dbPromise;
}

export function serializeFeedbackJson(items: Feedback[]): string {
  return JSON.stringify(items, null, 2);
}

export function serializeFeedbackCsv(items: Feedback[]): string {
  const header = [
    "visitId",
    "at",
    "agrees",
    "correctedTriage",
    "reason",
    "surgicalDate",
    "surgicalFindings",
    "surgicalStage",
  ].join(",");

  const escapeCsv = (val: string | undefined): string => {
    if (!val) return "";
    if (/[",\n]/.test(val)) {
      return `"${val.replaceAll('"', '""')}"`;
    }
    return val;
  };

  const rows = items.map((f) =>
    [
      escapeCsv(f.visitId),
      escapeCsv(f.at),
      String(f.agrees),
      escapeCsv(f.correctedTriage),
      escapeCsv(f.reason),
      escapeCsv(f.surgicalFinding?.date),
      escapeCsv(f.surgicalFinding?.findings.join(";")),
      f.surgicalFinding?.stage ? String(f.surgicalFinding.stage) : "",
    ].join(",")
  );

  return [header, ...rows].join("\n");
}

export const localStore: LocalStore = {
  async saveVisit(v) {
    const db = await getDb();
    await db.put("visits", v);
  },

  async getVisit(id) {
    const db = await getDb();
    return db.get("visits", id);
  },

  async listVisits() {
    const db = await getDb();
    return db.getAll("visits");
  },

  async saveFeedback(f) {
    const db = await getDb();
    await db.put("feedback", f);
  },

  async listFeedback() {
    const db = await getDb();
    return db.getAll("feedback");
  },

  async exportFeedback() {
    const items = await this.listFeedback();
    return new Blob([serializeFeedbackJson(items)], {
      type: "application/json",
    });
  },

  async exportFeedbackCsv() {
    const items = await this.listFeedback();
    return new Blob([serializeFeedbackCsv(items)], {
      type: "text/csv;charset=utf-8",
    });
  },

  async deleteAll() {
    const db = await getDb();
    const tx = db.transaction(["visits", "feedback"], "readwrite");
    await Promise.all([
      tx.objectStore("visits").clear(),
      tx.objectStore("feedback").clear(),
      tx.done,
    ]);
  },
};
