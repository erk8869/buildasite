import { validateProject, ERROR_MESSAGES } from "../business/validation.js";

export const STORAGE_KEY = "lbs-generator-v1";
export const AUTOSAVE_DELAY = 500;

let autosaveTimer = null;

function getStorage() {
  try {
    return typeof localStorage !== "undefined" ? localStorage : null;
  } catch {
    return null;
  }
}

export function loadFromStorage() {
  const storage = getStorage();
  if (!storage) return null;
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    const result = validateProject(parsed, { allowIncomplete: true });
    if (!result.ok) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveToStorage(project) {
  const storage = getStorage();
  if (!storage || !project) return false;
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(project));
    return true;
  } catch {
    return false;
  }
}

export function scheduleAutosave(project, onSaved) {
  if (autosaveTimer !== null) clearTimeout(autosaveTimer);
  autosaveTimer = setTimeout(() => {
    autosaveTimer = null;
    const at = new Date().toISOString();
    const ok = saveToStorage(project);
    if (typeof onSaved === "function") onSaved({ ok, at });
  }, AUTOSAVE_DELAY);
}

export function flushAutosave(project) {
  if (autosaveTimer !== null) {
    clearTimeout(autosaveTimer);
    autosaveTimer = null;
  }
  return saveToStorage(project);
}

export function clearStorage() {
  if (autosaveTimer !== null) {
    clearTimeout(autosaveTimer);
    autosaveTimer = null;
  }
  const storage = getStorage();
  if (!storage) return;
  try {
    storage.removeItem(STORAGE_KEY);
  } catch {
    // Best effort only.
  }
}

export function exportJSON(project) {
  return JSON.stringify(project, null, 2);
}

export function importJSON(jsonString) {
  let parsed;
  try {
    parsed = JSON.parse(jsonString);
  } catch {
    const error = new Error(ERROR_MESSAGES.importInvalid);
    error.details = ["The file is not valid JSON."];
    throw error;
  }
  const result = validateProject(parsed);
  if (!result.ok) {
    const error = new Error(ERROR_MESSAGES.importInvalid);
    error.details = result.errors;
    throw error;
  }
  return parsed;
}
