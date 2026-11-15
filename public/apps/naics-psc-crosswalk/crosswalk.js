// NAICS-to-PSC Crosswalk: the lookup logic. Pure functions over the bundled tables in data/, so the
// same code runs in the browser (app.js) and in the tests (test/crosswalk.test.js). No network calls.

export const TIERS = ["Primary", "Secondary", "Related"];

/** A PSC's top-level class, from its first character (PSC Manual): digit = product, A = R&D, other letters = service. */
export function pscCategory(code) {
  const c = String(code)[0];
  if (/[0-9]/.test(c)) return "products";
  if (c === "A") return "rd";
  return "services";
}

/**
 * Clean up what was typed. Returns { ok: true, value } or { ok: false, error }.
 * NAICS: 2 to 6 digits. PSC: 1 to 4 letters or digits. Keyword: words of at least 2 characters.
 */
export function normalize(mode, raw) {
  const s = String(raw ?? "").trim();
  if (/[\u0000-\u001f\u007f]/.test(s)) return { ok: false, error: "The entry contains control characters." };
  if (mode === "naics_to_psc") {
    const v = s.replace(/[\s-]/g, "");
    return /^\d{2,6}$/.test(v) ? { ok: true, value: v } : { ok: false, error: "Enter 2 to 6 digits of a NAICS code." };
  }
  if (mode === "psc_to_naics") {
    const v = s.replace(/[\s-]/g, "").toUpperCase();
    return /^[A-Z0-9]{1,4}$/.test(v) ? { ok: true, value: v } : { ok: false, error: "Enter 1 to 4 letters or digits of a product and service code." };
  }
  if (mode === "keyword") {
    const words = s.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length >= 2);
    return words.length ? { ok: true, value: words } : { ok: false, error: "Enter at least one word of two or more letters." };
  }
  return { ok: false, error: "Unknown mode." };
}

/** Build lookup maps from the three bundled tables. */
export function createIndex({ naics, psc, crosswalk }) {
  const naicsMap = new Map(naics.codes.map((c) => [c.code, c]));
  const pscMap = new Map(psc.codes.map((c) => [c.code, c]));
  const byNaics = new Map();
  const byPsc = new Map();
  for (const [n, p, amount, notices] of crosswalk.pairs) {
    if (!byNaics.has(n)) byNaics.set(n, []);
    if (!byPsc.has(p)) byPsc.set(p, []);
    byNaics.get(n).push({ code: p, amount, notices });
    byPsc.get(p).push({ code: n, amount, notices });
  }
  return { naics: naicsMap, psc: pscMap, byNaics, byPsc, meta: { naics: naics.source, psc: psc.source, crosswalk: crosswalk.source } };
}

/**
 * Rank the codes paired with one code. share = this pair's award dollars / all award dollars for the code.
 * Primary: the largest pairs that together make up the first half of the dollars (always at least one).
 * Secondary: the next pairs, up to 80 percent. Related: everything else, including pairs seen only in
 * open notices. Order: tier, then share (largest first), then code. Same input, same output.
 */
export function rank(pairs) {
  const total = pairs.reduce((t, p) => t + Math.max(p.amount, 0), 0);
  const sorted = [...pairs].sort((a, b) => b.amount - a.amount || (a.code < b.code ? -1 : a.code > b.code ? 1 : 0));
  let before = 0;
  let groupStart = 0; // equal shares get the same tier, wherever the alphabet puts them
  let prev = null;
  return sorted.map((p) => {
    const share = total > 0 && p.amount > 0 ? p.amount / total : 0;
    if (p.amount !== prev) groupStart = before;
    prev = p.amount;
    const tier = share === 0 ? "Related" : groupStart < 0.5 ? "Primary" : groupStart < 0.8 ? "Secondary" : "Related";
    before += share;
    return { ...p, share, tier };
  });
}

const byCode = (a, b) => (a.code < b.code ? -1 : a.code > b.code ? 1 : 0);
const categoryOk = (filter, code) => !filter || filter === "all" || pscCategory(code) === filter;

/**
 * Run one lookup. Returns one of:
 *   { kind: "code", type: "naics" | "psc", entry, related: [...] }  an exact code and its ranked pairs
 *   { kind: "list", naics: [...], psc: [...] }                      prefix or keyword matches
 *   { kind: "none", message }                                       nothing matched
 *   { kind: "error", message }                                      the entry was not valid
 */
export function lookup(index, mode, raw, { pscFilter = "all" } = {}) {
  const n = normalize(mode, raw);
  if (!n.ok) return { kind: "error", message: n.error };
  const q = n.value;

  if (mode === "naics_to_psc") {
    if (q.length === 6) {
      const entry = index.naics.get(q);
      if (!entry) return { kind: "none", message: `No matching NAICS code in the 2022 table: ${q}.` };
      const related = rank(index.byNaics.get(q) ?? [])
        .filter((r) => categoryOk(pscFilter, r.code))
        .map((r) => ({ ...r, entry: index.psc.get(r.code) }));
      return { kind: "code", type: "naics", entry, related };
    }
    const list = [...index.naics.values()].filter((c) => c.code.startsWith(q)).sort(byCode);
    return list.length ? { kind: "list", naics: list, psc: [] } : { kind: "none", message: `No 2022 NAICS code starts with ${q}.` };
  }

  if (mode === "psc_to_naics") {
    if (q.length === 4) {
      const entry = index.psc.get(q);
      if (!entry) return { kind: "none", message: `No matching code in the PSC Manual: ${q}.` };
      const related = rank(index.byPsc.get(q) ?? []).map((r) => ({ ...r, entry: index.naics.get(r.code) }));
      return { kind: "code", type: "psc", entry, related };
    }
    const list = [...index.psc.values()].filter((c) => c.code.startsWith(q) && categoryOk(pscFilter, c.code)).sort(byCode);
    return list.length ? { kind: "list", naics: [], psc: list } : { kind: "none", message: `No product and service code starts with ${q}.` };
  }

  // keyword: every word must appear in the code's title or description.
  const hit = (text) => {
    const t = text.toLowerCase();
    return q.every((w) => t.includes(w));
  };
  const naics = [...index.naics.values()].filter((c) => hit(c.title)).sort(byCode);
  const psc = [...index.psc.values()].filter((c) => categoryOk(pscFilter, c.code) && hit(`${c.name} ${c.fullName}`)).sort(byCode);
  return naics.length || psc.length ? { kind: "list", naics, psc } : { kind: "none", message: "No code title or description contains all of those words. Official titles are terse: try fewer or shorter words, such as \"security\" for cybersecurity." };
}

/**
 * Compare a size figure with the NAICS code's size standard (13 CFR 121.201).
 * value: average annual receipts or total assets in dollars, or average number of employees, whichever the standard uses.
 */
export function sizeCheck(entry, value) {
  const s = entry?.size;
  if (!s) return { status: "none", message: `SBA has not set a size standard for NAICS ${entry?.code ?? ""}.` };
  const v = Number(value);
  if (!Number.isFinite(v) || v < 0) return { status: "error", message: "Enter a number of zero or more." };
  const dollars = s.measure === "receipts" || s.measure === "assets"; // limit in millions of dollars; else employees
  const limit = dollars ? Math.round(s.limit * 1e6) : s.limit;
  const small = v <= limit;
  const fmt = (x) => (dollars ? `$${x.toLocaleString("en-US")}${s.measure === "assets" ? " in assets" : ""}` : `${x.toLocaleString("en-US")} employees`);
  return {
    status: small ? "small" : "other",
    limit,
    measure: s.measure,
    message: `${small ? "Small" : "Other than small"} under NAICS ${entry.code}: ${fmt(v)} ${small ? "<=" : ">"} ${fmt(limit)}.`,
  };
}

/** The results as plain rows, for the CSV, text and JSON exports. */
export function exportRows(result) {
  if (result.kind === "code") {
    const self = { code: result.entry.code, title: result.entry.title ?? result.entry.name };
    return result.related.map((r) => ({
      from: self.code,
      code: r.code,
      title: r.entry ? r.entry.title ?? r.entry.name : "",
      tier: r.tier,
      share_of_award_dollars: Number(r.share.toFixed(4)),
      open_notices: r.notices,
    }));
  }
  if (result.kind === "list") {
    return [
      ...result.naics.map((c) => ({ system: "NAICS", code: c.code, title: c.title })),
      ...result.psc.map((c) => ({ system: "PSC", code: c.code, title: c.name })),
    ];
  }
  return [];
}

export function toCSV(rows) {
  if (!rows.length) return "";
  const cols = Object.keys(rows[0]);
  const cell = (v) => {
    const s = String(v ?? "");
    // Quote everything that needs it; prefix cells a spreadsheet would run as a formula.
    const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
    return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
  };
  return [cols.join(","), ...rows.map((r) => cols.map((c) => cell(r[c])).join(","))].join("\r\n") + "\r\n";
}

export function toText(rows) {
  return rows.map((r) => Object.values(r).join("  ")).join("\n") + (rows.length ? "\n" : "");
}
