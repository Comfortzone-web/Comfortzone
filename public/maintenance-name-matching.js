(function (root, factory) {
  const matching = factory();
  if (typeof module === "object" && module.exports) module.exports = matching;
  else root.maintenanceNameMatching = matching;
})(typeof window === "undefined" ? globalThis : window, function () {
  const normalize = value => String(value || "").normalize("NFKC").toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  const tokens = value => normalize(value).split(/\s+/).filter(Boolean);
  function similarity(left, right) {
    if (left === right) return 1;
    if (Math.min(left.length, right.length) < 4) return 0;
    let row = Array.from({ length: right.length + 1 }, (_, i) => i);
    for (let i = 1; i <= left.length; i++) {
      const next = [i];
      for (let j = 1; j <= right.length; j++) {
        next[j] = Math.min(next[j - 1] + 1, row[j] + 1, row[j - 1] + (left[i - 1] === right[j - 1] ? 0 : 1));
      }
      row = next;
    }
    const mismatch = [...left].findIndex((letter, i) => letter !== right[i]);
    const transposed = left.length === right.length && mismatch >= 0
      && left[mismatch] === right[mismatch + 1] && left[mismatch + 1] === right[mismatch]
      && left.slice(mismatch + 2) === right.slice(mismatch + 2);
    return 1 - (transposed ? 1 : row[right.length]) / Math.max(left.length, right.length);
  }
  function uniqueNames(records) {
    const names = new Map();
    for (const record of records || []) {
      const name = typeof record === "string" ? record : record.name;
      const key = normalize(name);
      if (key && !names.has(key)) names.set(key, name.trim());
    }
    return [...names.values()];
  }
  function choose(candidates, minimum) {
    candidates.sort((a, b) => b.score - a.score);
    const [best, next] = candidates;
    return best && best.score >= minimum && (!next || best.score - next.score >= 0.08 - Number.EPSILON) ? best.name : "";
  }
  const generic = new Set(["mr", "mrs", "ms", "the", "al", "llc", "ltd", "limited", "company", "co", "hotel"]);
  function customer(value, records) {
    const names = uniqueNames(records);
    const exact = names.find(name => normalize(name) === normalize(value));
    if (exact) return exact;
    const source = tokens(value).filter(word => !generic.has(word));
    if (!source.length) return "";
    const sourceNumbers = source.filter(word => /\d/.test(word)).sort().join("|");
    return choose(names.map(name => {
      const target = tokens(name).filter(word => !generic.has(word));
      const numbers = target.filter(word => /\d/.test(word)).sort().join("|");
      if (!target.length || numbers !== sourceNumbers) return { name, score: 0 };
      const smaller = source.length <= target.length ? source : target;
      const larger = source.length <= target.length ? target : source;
      const fragments = larger.flatMap((_, index) => [1, 2, 3]
        .filter(length => index + length <= larger.length)
        .map(length => larger.slice(index, index + length).join("")));
      const scores = smaller.map(word => Math.max(...fragments.map(other => similarity(word, other))));
      return { name, score: scores.every(score => score >= 0.78)
        ? scores.reduce((sum, score) => sum + score, 0) / scores.length : 0 };
    }), 0.8);
  }
  function technician(name, roster) {
    const names = uniqueNames(roster);
    const words = tokens(name).filter(word => !["mr", "mrs", "ms", "technician", "tech"].includes(word));
    if (!words.length) return "";
    const exact = names.find(value => normalize(value) === normalize(name));
    if (exact) return exact;
    const firstMatches = names.filter(value => tokens(value)[0] === words[0]);
    if (firstMatches.length === 1) return firstMatches[0];
    const pool = firstMatches.length ? firstMatches : names;
    const fullMatch = choose(pool.map(value => {
      const target = tokens(value);
      const smaller = words.length < target.length ? words : target;
      const larger = words.length < target.length ? target : words;
      const coverage = smaller.reduce((sum, word) => sum + Math.max(...larger.map(other => similarity(word, other))), 0) / smaller.length;
      return { name: value, score: Math.max(similarity(words.join(""), target.join("")), coverage) };
    }), 0.82);
    if (fullMatch) return fullMatch;
    if (firstMatches.length || words[0].length < 5) return "";
    const close = names.filter(value => {
      const first = tokens(value)[0];
      return similarity(words[0], first) >= 1 - 1 / Math.max(words[0].length, first.length) - Number.EPSILON;
    });
    return close.length === 1 ? close[0] : "";
  }
  function technicians(value, roster) {
    return [...new Set(String(value || "").split(/[,;\n]+/).map(name => name.trim()).filter(Boolean)
      .map(name => technician(name, roster) || name))].join(", ");
  }
  return { customer, technicians };
});
