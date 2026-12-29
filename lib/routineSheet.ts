import { getBatchData } from "@/lib/googleSheets";

export const DAYS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

export interface SheetRangeValue {
  range?: string;
  values?: string[][];
}

export interface RoutineSheetResponse {
  spreadsheetId?: string;
  valueRanges?: SheetRangeValue[];
}

export function findBreakIndex(valueRanges?: SheetRangeValue[]): number {
  if (!valueRanges) return -1;

  for (const rangeData of valueRanges) {
    const rows = rangeData.values || [];
    let maxCols = 0;

    for (let r = 0; r < rows.length; r++) {
      const row = rows[r];
      if (!row) continue;
      if (row.length > maxCols) maxCols = row.length;

      const col0 = String(row[0] || "").toUpperCase();
      if (col0.includes("STUDENT NO") || col0.includes("BUS TIME")) {
        continue;
      }

      for (let c = 2; c < row.length; c++) {
        const cell = row[c];
        if (typeof cell === "string" && cell.toUpperCase().includes("BREAK")) {
          return c - 2;
        }
      }
    }

    // Fallback: handle vertical "B", "R", "E", "A", "K" split across merged rows in a column
    for (let c = 2; c < maxCols; c++) {
      let colText = "";
      for (let r = 1; r < rows.length; r++) {
        const row = rows[r];
        if (!row) continue;
        const col0 = String(row[0] || "").toUpperCase();
        if (col0.includes("STUDENT NO") || col0.includes("BUS TIME")) {
          continue;
        }
        const cell = row[c];
        if (typeof cell === "string" && cell.trim() !== "") {
          colText += cell.trim().toUpperCase();
        }
      }
      if (colText.includes("BREAK")) {
        return c - 2;
      }
    }
  }

  return -1;
}

export async function getRoutineData(): Promise<RoutineSheetResponse> {
  const db = await getBatchData();

  const apiKey = process.env.GOOGLE_SHEETS_API_KEY;
  const sheetId = db?.data?.[0]?.[1];

  if (!sheetId) {
    throw new Error("Student routine sheet ID is missing");
  }

  const ranges = DAYS.map((day) => `ranges=${day}!B2:K`).join("&");
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${sheetId}/values:batchGet?${ranges}&key=${apiKey}`;

  const response = await fetch(url, { cache: "no-store" });

  if (!response.ok) {
    throw new Error("Failed to fetch data from Google Sheets");
  }

  return response.json();
}