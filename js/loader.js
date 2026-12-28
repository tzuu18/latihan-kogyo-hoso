export async function fetchPackIndex() {
  const res = await fetch("data/index.json", { cache: "no-store" });
  if (!res.ok) throw new Error(`Gagal memuat data/index.json (${res.status})`);
  const data = await res.json();
  return Array.isArray(data.packs) ? data.packs : [];
}

export async function fetchQuestions(filePath) {
  const res = await fetch(filePath, { cache: "no-store" });
  if (!res.ok) throw new Error(`Gagal memuat ${filePath} (${res.status})`);
  const items = await res.json();
  if (!Array.isArray(items)) throw new Error("Format JSON soal harus berupa array.");
  return items;
}

export function shuffleArray(list) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}