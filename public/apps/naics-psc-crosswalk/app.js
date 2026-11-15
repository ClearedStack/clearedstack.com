// Page wiring. All lookups run in crosswalk.js against the tables in data/; nothing is sent anywhere.
import { createIndex, lookup, sizeCheck, exportRows, toCSV, toText, pscCategory } from "./crosswalk.js";

const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => {
  const e = Object.assign(document.createElement(tag), props);
  e.append(...kids.filter((k) => k != null));
  return e;
};
const CATEGORY = { services: "Service", rd: "R&D", products: "Product" };
const LABELS = {
  naics_to_psc: ["NAICS code (2 to 6 digits)", "541511", "numeric"],
  psc_to_naics: ["Product and service code (1 to 4 characters)", "DA01", "text"],
  keyword: ["Words from a code title", "cloud computing", "text"],
};

let index;
let last = null;

const standard = (s) => s.measure === "employees"
  ? `${s.limit.toLocaleString("en-US")} employees`
  : `$${(s.limit * 1e6).toLocaleString("en-US")} ${s.measure === "assets" ? "in assets" : "average annual receipts"}`;
const pct = (x) => (x === 0 ? "" : x < 0.001 ? "<0.1%" : `${(x * 100).toFixed(1)}%`);
const mode = () => document.querySelector('input[name="mode"]:checked').value;

function codeButton(system, code, title) {
  return el("button", {
    type: "button",
    className: "link",
    textContent: `${code} ${title}`,
    onclick: () => {
      document.querySelector(`input[name="mode"][value="${system === "NAICS" ? "naics_to_psc" : "psc_to_naics"}"]`).checked = true;
      setMode();
      $("query").value = code;
      run();
    },
  });
}

function card(result) {
  const e = result.entry;
  if (result.type === "naics") {
    const s = e.size;
    const std = s ? `Size standard: ${standard(s)}.` : "SBA has not set a size standard for this code.";
    return el("article", { className: "card" },
      el("p", { className: "eyebrow", textContent: "NAICS 2022" }),
      el("h2", { textContent: `${e.code} ${e.title}` }),
      el("p", { textContent: std + (s?.footnote ? " A footnote in 13 CFR 121.201 sets conditions on it." : "") }),
      e.exceptions ? el("ul", {}, ...e.exceptions.map((x) => el("li", {
        textContent: `${x.label}: ${x.title}, ${standard(x)}`,
      }))) : null);
  }
  return el("article", { className: "card" },
    el("p", { className: "eyebrow", textContent: `PSC · ${CATEGORY[pscCategory(e.code)]}${e.category ? ` · ${e.category}` : ""}` }),
    e.ended ? el("p", { className: "error", textContent: `Retired on ${e.ended}. It still appears on awards in the period covered, but new actions should use a current code.` }) : null,
    el("h2", { textContent: `${e.code} ${e.name}` }),
    e.fullName && e.fullName.toUpperCase() !== e.name.toUpperCase() ? el("p", { textContent: e.fullName }) : null,
    e.includes ? el("p", {}, el("strong", { textContent: "Includes: " }), e.includes) : null,
    e.excludes ? el("p", {}, el("strong", { textContent: "Excludes: " }), e.excludes) : null,
    e.notes ? el("p", { className: "note", textContent: e.notes }) : null);
}

function table(result) {
  const other = result.type === "naics" ? "PSC" : "NAICS";
  if (!result.related.length) {
    return el("p", { textContent: `No ${other} codes were paired with this code on contracts in the period covered${$("filter").value !== "all" && result.type === "naics" ? " for that PSC type" : ""}.` });
  }
  const head = el("tr", {}, ...["Tier", other, "Share", "Notices"].map((h) => el("th", { scope: "col", textContent: h })));
  const rows = result.related.map((r) => {
    const title = r.entry ? r.entry.title ?? r.entry.name : "";
    return el("tr", {},
      el("td", { textContent: r.tier, className: `tier ${r.tier.toLowerCase()}` }),
      el("td", {}, codeButton(other, r.code, title),
        result.type === "naics" ? el("span", { className: "badge", textContent: CATEGORY[pscCategory(r.code)] }) : null,
        r.entry?.ended ? el("span", { className: "badge", textContent: `Retired ${r.entry.ended.slice(0, 4)}` }) : null),
      el("td", { className: "num", textContent: pct(r.share) }),
      el("td", { className: "num", textContent: r.notices ? String(r.notices) : "" }));
  });
  return el("div", { className: "scroll" }, el("table", {}, el("thead", {}, head), el("tbody", {}, ...rows)));
}

function render(result) {
  const out = $("results");
  out.replaceChildren();
  $("size").hidden = !(result.kind === "code" && result.type === "naics");
  $("export").hidden = !(result.kind === "code" || result.kind === "list");
  $("size-result").textContent = "";
  if (result.kind === "error") {
    $("error").textContent = result.message;
    $("error").hidden = false;
    return;
  }
  $("error").hidden = true;
  if (result.kind === "none") return out.append(el("p", { className: "empty", textContent: result.message }));
  if (result.kind === "list") {
    const block = (name, items, sys, title) => items.length
      ? el("div", {}, el("h2", { textContent: `${name} (${items.length})` }), el("ul", { className: "codes" }, ...items.slice(0, 200).map((c) => el("li", {}, codeButton(sys, c.code, c[title])))),
        items.length > 200 ? el("p", { className: "note", textContent: `Showing the first 200. Type more of the code to narrow it.` }) : null)
      : null;
    return out.append(...[block("NAICS codes", result.naics, "NAICS", "title"), block("Product and service codes", result.psc, "PSC", "name")].filter(Boolean));
  }
  out.append(card(result), table(result));
  if (result.type === "naics") {
    const s = result.entry.size;
    $("size-help").textContent = !s
      ? "This code has no SBA size standard."
      : {
          receipts: "Enter your average annual receipts over the last five completed fiscal years, in dollars.",
          assets: "Enter your average total assets over the last four quarterly financial statements, in dollars.",
          employees: "Enter your average number of employees over the last 24 months, counting part-time and temporary staff.",
        }[s.measure];
    $("size-label").textContent = { receipts: "Receipts (dollars)", assets: "Assets (dollars)", employees: "Employees" }[s?.measure] ?? "";
    $("size-form").hidden = !s;
  }
}

function run() {
  last = lookup(index, mode(), $("query").value, { pscFilter: $("filter").value });
  render(last);
}

function setMode() {
  const [label, placeholder, im] = LABELS[mode()];
  $("query-label").textContent = label;
  $("query").placeholder = placeholder;
  $("query").inputMode = im;
}

function download(format) {
  const rows = exportRows(last);
  const body = format === "csv" ? toCSV(rows) : format === "json" ? JSON.stringify({ sources: index.meta, rows }, null, 2) + "\n" : toText(rows);
  const type = { csv: "text/csv", json: "application/json", txt: "text/plain" }[format];
  const a = el("a", { href: URL.createObjectURL(new Blob([body], { type })), download: `crosswalk.${format}` });
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

async function main() {
  const get = (f) => fetch(`data/${f}`).then((r) => {
    if (!r.ok) throw new Error(`${f}: ${r.status}`);
    return r.json();
  });
  try {
    const [naics, psc, crosswalk] = await Promise.all([get("naics-2022.json"), get("psc-manual.json"), get("naics-psc-crosswalk.json")]);
    index = createIndex({ naics, psc, crosswalk });
  } catch (err) {
    $("results").replaceChildren(el("p", { className: "error", textContent: `The code tables did not load (${err.message}). Serve this folder over HTTP rather than opening the file directly.` }));
    return;
  }
  $("sources").replaceChildren(...Object.values(index.meta).map((s) =>
    el("li", {}, el("strong", { textContent: s.name }), `. ${s.edition}. Retrieved ${s.retrieved}. `, el("span", { className: "url", textContent: s.url }))));
  for (const r of document.querySelectorAll('input[name="mode"]')) r.addEventListener("change", setMode);
  $("form").addEventListener("submit", (e) => { e.preventDefault(); run(); });
  $("filter").addEventListener("change", () => last && run());
  $("size-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const r = sizeCheck(last.entry, $("size-value").value.replace(/[$,\s]/g, ""));
    $("size-result").textContent = r.message;
    $("size-result").className = r.status;
  });
  for (const b of document.querySelectorAll("#export button")) b.addEventListener("click", () => download(b.dataset.format));
  const q = new URLSearchParams(location.hash.slice(1)).get("naics");
  if (q) { $("query").value = q; run(); }
}

main();
