export function readTransactionDraft(key) {
  const saved = window.localStorage.getItem(key);
  if (!saved) return null;

  const draft = JSON.parse(saved);
  if (!draft || typeof draft !== "object" || !draft.form || !Array.isArray(draft.cartItems)) {
    throw new Error("Saved transaction draft has an invalid format.");
  }

  return draft;
}

export function writeTransactionDraft(key, draft) {
  window.localStorage.setItem(
    key,
    JSON.stringify({ ...draft, savedAt: new Date().toISOString() })
  );
}

export function clearTransactionDraft(key) {
  window.localStorage.removeItem(key);
}
