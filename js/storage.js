const PREFS_KEY = "jp_quiz_prefs_v1";

const DEFAULT_PREFS = {
  reading: true,
  translation: false,
  explanation: true,
  shuffle: false,
  lastPackId: "",
};

export function loadPrefs() {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    return raw ? { ...DEFAULT_PREFS, ...JSON.parse(raw) } : { ...DEFAULT_PREFS };
  } catch {
    return { ...DEFAULT_PREFS };
  }
}

export function savePrefs(prefs) {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Abaikan jika storage diblokir browser
  }
}