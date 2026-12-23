// A field must carry the required meaning at the right unit of observation.
// Only the reviewed signals in catalog.json count. Keywords affect visibility only.
function rankTables(catalog, questionID, query = "") {
  const question = catalog.questions.find(item => item.id === questionID);
  if (!question) throw new Error("Unknown question");
  const normalize = s => String(s).normalize("NFKC").trim().toLowerCase();
  const input = normalize(query);
  const id = input.match(/^(?:uci\s*:?\s*)?#?\s*(\d+)$/);
  const terms = input.split(/\s+/);
  // A one-letter field such as bank marketing's y would otherwise match "journey".
  const names = t => Object.values(t.fields).map(normalize);
  const exact = catalog.tables.some(t => names(t).includes(input));
  return catalog.tables.filter(t => {
    if (id) return String(t.id) === id[1];
    if (exact) return names(t).includes(input);
    const text = normalize([t.id, t.title, ...t.label, ...t.grain, t.keywords,
      ...Object.values(t.fields), ...Object.keys(t.fields).flatMap(k => catalog.signals[k])].join(" "));
    return terms.every(term => text.includes(term));
  }).map(t => {
    const matched = question.needs.filter(key => Object.hasOwnProperty.call(t.fields, key));
    return {table: t, matched, fits: matched.length === question.needs.length};
  }).sort((a, b) => b.matched.length - a.matched.length ||
    Number(b.table.topic === question.topic) - Number(a.table.topic === question.topic));
}

function summarize(rows, mode) {
  const subset = rows.filter(r => r.mode === mode);
  return {
    hits: subset.filter(r => r.candidates > 0).length,
    supported: subset.filter(r => r.top5_with_evidence > 0).length,
    requests: subset.reduce((sum, r) => sum + r.requests, 0)
  };
}

if (typeof module !== "undefined") module.exports = {rankTables, summarize};
