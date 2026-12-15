import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

type CategoryTotal = { category: string; total: number };

export function summarizeExpenses(filePath: string): CategoryTotal[] {
  const lines = readFileSync(filePath, "utf-8").trim().split(/\r?\n/);
  const totals = new Map<string, number>();

  for (const line of lines.slice(1)) {
    if (!line.trim()) continue;
    const [, category, amount] = line.split(",");
    const value = Number(amount);
    if (!category || Number.isNaN(value)) continue;
    totals.set(category, (totals.get(category) ?? 0) + value);
  }

  return [...totals.entries()]
    .map(([category, total]) => ({ category, total }))
    .sort((a, b) => b.total - a.total);
}

const csvPath = join(dirname(fileURLToPath(import.meta.url)), "expenses.csv");
const summary = summarizeExpenses(csvPath);

console.table(
  summary.map(({ category, total }) => ({ "Категорія": category, "Сума, грн": total }))
);
console.log(`Разом: ${summary.reduce((sum, s) => sum + s.total, 0)} грн`);
