#!/usr/bin/env node
// Computes the numbers quoted on the page from data/. Run: node scripts/facts.mjs
import { readFileSync } from "node:fs";
const at = (p) => new URL(`../${p}`, import.meta.url);
const rows = readFileSync(at("data/names.csv"), "utf8").trim().split("\n").slice(1).map((l) => { const [y, s, r, n, c] = l.split(","); return { y: +y, s, r: +r, n, c: +c }; });
const by = new Map(); for (const r of rows) { const k = `${r.y}|${r.s}`; if (!by.has(k)) by.set(k, []); by.get(k).push(r); }
const last = rows.at(-1).y;
const n = (y, s, name) => by.get(`${y}|${s}`).find((r) => r.n === name)?.c ?? 0;
const sum = (g) => g.reduce((a, r) => a + r.c, 0);
const pct = (a, b) => ((100 * a) / b).toFixed(2) + "%";
console.log("reigns:");
for (const s of ["female", "male"]) {
  let run = null; const out = [];
  for (let y = 1991; y <= last; y++) { const t = by.get(`${y}|${s}`).filter((r) => r.r === 1).map((r) => r.n).join("/"); if (run?.t === t) run.to = y; else out.push(run = { t, from: y, to: y }); }
  console.log(" ", s, out.map((r) => `${r.t} ${r.from}-${r.to}`).join(", "));
}
for (const y of [1991, last - 1, last]) {
  const f = by.get(`${y}|female`), m = by.get(`${y}|male`), t = sum(f) + sum(m);
  const ten = sum(f.slice(0, 10)) + sum(m.slice(0, 10)), hundred = sum(f.slice(0, 100)) + sum(m.slice(0, 100));
  console.log(y, "top ten", pct(sum(f.slice(0, 10)), sum(f)), pct(sum(m.slice(0, 10)), sum(m)), "both", pct(ten, t), "1 in", (t / ten).toFixed(1), "| top 100 both", pct(hundred, t), "| listed", f.length, m.length, t);
}
const years = Array.from({ length: last - 1990 }, (_, i) => 1991 + i);
const series = (s, name) => years.map((y) => n(y, s, name)).join(" ");
for (const [s, name] of [["female", "Jessica"], ["female", "Charlotte"], ["female", "Olivia"], ["male", "Michael"], ["male", "Noah"], ["male", "Theodore"], ["male", "Muhammad"]]) console.log(name, series(s, name));
console.log("top counts", ["female", "male"].map((s) => years.map((y) => by.get(`${y}|${s}`)[0].c).join(" ")));
console.log("Sophia + Sofia", years.map((y) => `${y}:${n(y, "female", "Sophia") + n(y, "female", "Sofia")}/${by.get(`${y}|female`)[0].c}`).join(" "));
const muh = (r) => /^M[ou]h[ao]m+[ae]d$/.test(r.n);
for (const y of [1991, last]) console.log("Muhammad spellings", y, by.get(`${y}|male`).filter(muh).map((r) => `${r.n} ${r.c}`).join(", "), "=", sum(by.get(`${y}|male`).filter(muh)));
for (const s of ["female", "male"]) console.log("rise since 1991", s, by.get(`${last}|${s}`).map((r) => [r.n, r.c - n(1991, s, r.n), n(1991, s, r.n), r.c]).sort((a, b) => b[1] - a[1]).slice(0, 4).join(" | "));
console.log("fall since 1991", by.get("1991|female").map((r) => [r.n, n(last, "female", r.n) - r.c]).sort((a, b) => a[1] - b[1]).slice(0, 3).join(" | "), "||", by.get("1991|male").map((r) => [r.n, n(last, "male", r.n) - r.c]).sort((a, b) => a[1] - b[1]).slice(0, 3).join(" | "));
console.log("placeholders", rows.filter((r) => ["Baby", "Unnamed", "Infant", "Twin", "Male", "Female"].includes(r.n)).reduce((o, r) => ((o[r.n] = (o[r.n] ?? 0) + r.c), o), {}), "best rank", Math.min(...rows.filter((r) => r.n === "Baby").map((r) => r.r)));
console.log("counts under 10:", pct(rows.filter((r) => r.c < 10).length, rows.length), "distinct names", new Set(rows.map((r) => r.n)).size);
const { births } = JSON.parse(readFileSync(at("archive/births-17100016.json"), "utf8"));
console.log("listed as a share of births (mean of the two July-June years)", years.map((y) => `${y}:${births[y] && births[y - 1] ? pct(sum(by.get(`${y}|female`)) + sum(by.get(`${y}|male`)), (births[y] + births[y - 1]) / 2) : "-"}`).join(" "));
console.log("births", births[1990], births[1991], births[last - 1], births[last]);
