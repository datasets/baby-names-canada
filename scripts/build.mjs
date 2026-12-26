#!/usr/bin/env node
// Source:    Statistics Canada, table 17-10-0147 (First names at birth by sex at birth, selected indicators)
//            https://www150.statcan.gc.ca/t1/tbl1/en/tv.action?pid=1710014701
// Retrieved: 2026-12-26 through its data service, https://www150.statcan.gc.ca/t1/wds/rest/
// Terms:     "Statistics Canada grants you a worldwide, royalty-free, non-exclusive licence to: use, reproduce,
//            publish, freely distribute, or sell the Information" https://www.statcan.gc.ca/en/terms-conditions/open-licence
//
//   node scripts/build.mjs             fetch the table, then build data/
//   node scripts/build.mjs --offline   build data/ from what is already in archive/
//
// The full table is 580 MB: a row for every name, sex and year ever listed, five in six of them blank.
// archive/ keeps, word for word, only the rows that hold a value.
import { spawn } from "node:child_process";
import { copyFileSync, createReadStream, createWriteStream, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { createInterface } from "node:readline";
import { Readable } from "node:stream";
import { finished, pipeline } from "node:stream/promises";
import { fileURLToPath } from "node:url";
import { createGunzip, createGzip } from "node:zlib";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const TABLE = "17100147";
const WDS = "https://www150.statcan.gc.ca/t1/wds/rest";
const ROWS = join(root, "archive", `${TABLE}-rows-with-values.csv.gz`);
const META = join(root, "archive", `${TABLE}-metadata.json`);
const FIRST_YEAR = 1991;
const NEEDED = ["REF_DATE", "GEO", "Sex at birth", "First name at birth", "Indicator", "SCALAR_FACTOR", "VALUE", "STATUS"];
const stop = (msg) => { throw new Error(msg); };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function get(url, opts = {}) {
  for (let tries = 1; ; tries++) {
    try {
      const res = await fetch(url, { ...opts, headers: { "user-agent": "DataHub (datahub.io)", ...opts.headers }, signal: AbortSignal.timeout(600_000) });
      if (!res.ok) stop(`${url}: HTTP ${res.status}`);
      return res;
    } catch (e) {
      if (tries === 4) throw e;
      console.log(`${e.message}; trying again`);
      await wait(15_000 * tries);
    }
  }
}

/** Every cell in this file is quoted and none holds a quote, so a strict split is enough; anything else stops the build. */
function cells(line, n) {
  if (!line.startsWith('"') || !line.endsWith('"')) stop(`unexpected line in the source: ${line.slice(0, 120)}`);
  const c = line.slice(1, -1).split('","');
  if (n && c.length !== n) stop(`expected ${n} cells, found ${c.length}: ${line.slice(0, 120)}`);
  if (c.some((x) => x.includes('"'))) stop(`a quote inside a cell: ${line.slice(0, 120)}`);
  return c;
}
function columns(line) {
  const header = cells(line.replace(/^\ufeff/, ""));
  const at = {};
  for (const k of NEEDED) { at[k] = header.indexOf(k); if (at[k] < 0) stop(`the source has no column "${k}"; it has ${header.join(", ")}`); }
  return { at, n: header.length };
}

async function download(tmp) {
  const [meta] = await (await get(`${WDS}/getCubeMetadata`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify([{ productId: Number(TABLE) }]) })).json();
  if (meta?.status !== "SUCCESS") stop("no metadata from the data service");
  const m = meta.object;
  const link = await (await get(`${WDS}/getFullTableDownloadCSV/${TABLE}/en`)).json();
  if (link.status !== "SUCCESS") stop("no download address from the data service");
  const zip = join(tmp, "table.zip");
  const res = await get(link.object);
  await pipeline(Readable.fromWeb(res.body), createWriteStream(zip));

  const unzip = spawn("unzip", ["-p", zip, `${TABLE}.csv`], { stdio: ["ignore", "pipe", "inherit"] });
  const exit = new Promise((ok, no) => { unzip.on("error", no); unzip.on("close", ok); });
  const gz = createGzip({ level: 9 });
  const file = createWriteStream(join(tmp, "rows.gz"));
  gz.pipe(file);
  let col, all = 0, kept = 0;
  for await (const line of createInterface({ input: unzip.stdout, crlfDelay: Infinity })) {
    if (!line) continue;
    if (!col) { col = columns(line); gz.write(`${line}\n`); continue; }
    all++;
    const c = cells(line, col.n);
    if (c[col.at.VALUE] === "") {
      if (c[col.at.STATUS] !== "..") stop(`an empty value with a status we don't know: ${line}`);
      continue;
    }
    kept++;
    if (!gz.write(`${line}\n`)) await new Promise((r) => gz.once("drain", r));
  }
  gz.end();
  await finished(file);
  if (await exit) stop("unzip failed: the download is incomplete");
  if (all !== m.nbDatapointsCube) stop(`the source says ${m.nbDatapointsCube} rows, the file has ${all}`);
  console.log(`fetched ${link.object}: ${res.headers.get("content-length")} bytes, ${all} rows, ${kept} with a value`);
  writeFileSync(join(tmp, "meta.json"), JSON.stringify({
    productId: m.productId, title: m.cubeTitleEn, start: m.cubeStartDate, end: m.cubeEndDate, released: m.releaseTime,
    rows: m.nbDatapointsCube, notes: m.footnote.map((f) => f.footnotesEn),
  }, null, 2) + "\n");
}

const properName = (s) => s.toLowerCase().replace(/(^|[^a-z])([a-z])/g, (_, a, b) => a + b.toUpperCase());
const SEX = { Female: "female", Male: "male" };
const FIELD = { Frequency: "count", Rank: "rank", "Proportion (%)": "share" };
const byText = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

async function read(rowsFile, meta) {
  const recs = new Map();
  let col;
  const input = createReadStream(rowsFile), gunzip = createGunzip();
  input.pipe(gunzip);
  let broken; gunzip.on("error", (e) => { broken = e; });
  for await (const line of createInterface({ input: gunzip, crlfDelay: Infinity })) {
    if (!col) { col = columns(line); continue; }
    const c = cells(line, col.n), v = (k) => c[col.at[k]].trim();
    if (v("GEO") !== "Canada") stop(`a place we don't know: ${v("GEO")}`);
    if (v("SCALAR_FACTOR") !== "units") stop(`a unit we don't know: ${v("SCALAR_FACTOR")}`);
    if (!["", "p", "r"].includes(v("STATUS"))) stop(`a status we don't know: ${line}`);
    const year = Number(v("REF_DATE")), sex = SEX[v("Sex at birth")], field = FIELD[v("Indicator")], value = Number(v("VALUE"));
    if (!Number.isInteger(year) || !sex || !field || !v("First name at birth") || !Number.isFinite(value) || v("VALUE") === "") stop(`a row we can't read: ${line}`);
    const name = properName(v("First name at birth")), key = `${year}|${sex}|${name}`;
    let r = recs.get(key);
    if (!r) recs.set(key, r = { year, sex, name });
    if (r[field] !== undefined) stop(`two values for ${field}, ${key}`);
    r[field] = value;
  }
  if (broken) stop(`the archived file is damaged: ${broken.message}`);
  const all = [...recs.values()];

  // Nothing here may be missing, and the source's own rank and share must follow from its counts.
  const last = Number(meta.end.slice(0, 4)), groups = new Map();
  for (const r of all) {
    if (!Number.isInteger(r.count) || r.count < 5) stop(`${r.name}, ${r.year}: ${r.count} babies; the source lists only whole counts of 5 or more`);
    if (r.rank === undefined || r.share === undefined) stop(`${r.name}, ${r.year}: no rank or no share`);
    const k = `${r.year}|${r.sex}`;
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(r);
  }
  if (all.some((r) => r.year > last)) stop(`rows after ${last}, the last year in the source's metadata`);
  for (const sex of ["female", "male"]) {
    let before;
    for (let year = FIRST_YEAR; year <= last; year++) {
      const g = groups.get(`${year}|${sex}`) ?? stop(`no ${sex} names for ${year}; the source says it runs to ${last}`);
      g.sort((a, b) => b.count - a.count || byText(a.name, b.name));
      const total = g.reduce((s, r) => s + r.count, 0);
      g.forEach((r, i) => {
        const rank = i && g[i - 1].count === r.count ? g[i - 1].rank : i + 1;
        if (r.rank !== rank) stop(`${r.name}, ${year}: ranked ${r.rank} by the source, ${rank} by its count`);
        if (Math.abs(r.share - (100 * r.count) / total) > 0.001) stop(`${r.name}, ${year}: the source's share ${r.share}% does not match ${r.count} of ${total}; rows are missing or the share is counted another way`);
      });
      if (total < 90_000 || total > 300_000) stop(`${year}: ${total} ${sex} babies is out of range`);
      if (before) {
        if (Math.abs(total / before.total - 1) > 0.25) stop(`${year}: ${sex} babies went from ${before.total} to ${total} in a year`);
        // No name given to 1,000 babies has ever lost half of them in a year.
        const now = new Map(g.map((r) => [r.name, r.count]));
        for (const r of before.g) if (r.count >= 1000 && (now.get(r.name) ?? 0) <= r.count / 2) stop(`${r.name} fell from ${r.count} to ${now.get(r.name) ?? 0} in ${year}`);
      }
      before = { total, g };
    }
  }
  return { groups, last };
}

const csv = (file, header, rows) => {
  writeFileSync(join(root, "data", file), [header, ...rows].map((r) => r.join(",") + "\n").join(""));
  console.log(`data/${file}: ${rows.length} rows`);
};

const offline = process.argv.includes("--offline");
const tmp = mkdtempSync(join(tmpdir(), "baby-names-"));
try {
  if (!offline) await download(tmp);
  const rowsFile = offline ? ROWS : join(tmp, "rows.gz"), metaFile = offline ? META : join(tmp, "meta.json");
  const { groups, last } = await read(rowsFile, JSON.parse(readFileSync(metaFile, "utf8")));
  if (!offline) { mkdirSync(join(root, "archive"), { recursive: true }); copyFileSync(rowsFile, ROWS); copyFileSync(metaFile, META); }
  mkdirSync(join(root, "data"), { recursive: true });

  const every = [...groups.values()].sort((a, b) => a[0].year - b[0].year || byText(a[0].sex, b[0].sex));
  csv("names.csv", ["year", "sex", "rank", "name", "count", "share_of_listed_percent"],
    every.flatMap((g) => g.map((r) => [r.year, r.sex, r.rank, r.name, r.count, r.share])));

  csv("by-year.csv", ["year", "sex", "top_name", "top_name_count", "top_ten_share_percent", "names_listed", "babies_listed"], every.map((g) => {
    const total = g.reduce((s, r) => s + r.count, 0), ten = g.slice(0, 10).reduce((s, r) => s + r.count, 0);
    return [g[0].year, g[0].sex, g[0].name, g[0].count, ((100 * ten) / total).toFixed(2), g.length, total];
  }));

  const top = ["female", "male"].map((sex) => groups.get(`${last}|${sex}`).filter((r) => r.rank <= 10));
  const count = (year, sex, name) => groups.get(`${year}|${sex}`).find((r) => r.name === name)?.count ?? "";
  const shared = new Set(top[0].map((r) => r.name).filter((n) => top[1].some((r) => r.name === n)));
  csv("latest-top-ten.csv", ["year", "sex", "rank", "name", "count", "count_ten_years_earlier"],
    top.flat().map((r) => [r.year, r.sex, r.rank, shared.has(r.name) ? `${r.name} (${r.sex === "female" ? "girls" : "boys"})` : r.name, r.count, count(last - 10, r.sex, r.name)]));

  const firsts = new Set(every.flatMap((g) => g.filter((r) => r.rank === 1).map((r) => `${r.sex}|${r.name}`)));
  csv("number-one-names.csv", ["year", "sex", "name", "count", "rank"], [...firsts].sort(byText).flatMap((k) => {
    const [sex, name] = k.split("|");
    return Array.from({ length: last - FIRST_YEAR + 1 }, (_, i) => FIRST_YEAR + i).map((y) => {
      const r = groups.get(`${y}|${sex}`).find((x) => x.name === name);
      return [y, sex, name, r?.count ?? "", r?.rank ?? ""];
    });
  }));
} finally { rmSync(tmp, { recursive: true, force: true }); }
