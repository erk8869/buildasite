import { state, setProject } from "./state.js";
import {
  clearStorage,
  flushAutosave,
  importJSON,
  loadFromStorage,
  scheduleAutosave,
} from "./storage.js";
import { initForms } from "../ui/forms.js";
import { initEditor } from "../ui/editor.js";
import { renderPreview, showPreviewEmpty, updatePreview } from "../ui/preview.js";
import { showModal } from "../ui/modal.js";
import {
  applyOverride,
  createEmptyProject,
  generateProject,
  refreshProject,
} from "../engine/project-engine.js";
import { ERROR_MESSAGES, validateProject } from "../business/validation.js";
import { exportZIP, isZipAvailable } from "../export/zip-export.js";
import { serializeProject } from "../export/project-export.js";

const PREVIEW_DEBOUNCE = 140;
const THEME_SHORT = { minimal: "Minimal", comfort: "Comfort", industrial: "Industrial" };

let booted = false;
let forms = null;
let editor = null;
let previewTimer = null;
let toastTimer = null;
let zipReady = false;
let zipBusy = false;
let autosaveErrorShown = false;
let installPrompt = null;

const dom = {};

function $(id) {
  return document.getElementById(id);
}

function hasGenerated(project) {
  return Boolean(project && project.generated && project.generated.hero && project.generated.hero.headline);
}

function errorMessageOf(error, fallback) {
  return error && error.message ? error.message : fallback;
}

function buildMessageBody(message, details) {
  const fragment = document.createDocumentFragment();
  if (message) {
    const p = document.createElement("p");
    p.className = "modal-text";
    p.textContent = message;
    fragment.appendChild(p);
  }
  const list = Array.isArray(details) ? details.filter(Boolean) : [];
  if (list.length) {
    const ul = document.createElement("ul");
    ul.className = "modal-list";
    list.forEach((item) => {
      const li = document.createElement("li");
      li.textContent = String(item);
      ul.appendChild(li);
    });
    fragment.appendChild(ul);
  }
  return fragment;
}

function announce(message) {
  if (!dom.statusLive) return;
  dom.statusLive.textContent = "";
  window.setTimeout(() => {
    dom.statusLive.textContent = message;
  }, 30);
}

function toast(message, tone = "info") {
  if (!dom.toast) return;
  const el = dom.toast;
  el.textContent = message;
  el.dataset.tone = tone;
  el.hidden = false;
  el.classList.add("is-visible");
  if (toastTimer) window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    el.classList.remove("is-visible");
    window.setTimeout(() => {
      if (!el.classList.contains("is-visible")) el.hidden = true;
    }, 220);
  }, tone === "error" ? 5500 : 3600);
}

function formatTime(iso) {
  const date = iso ? new Date(iso) : new Date();
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function setSaveIndicator(kind, text) {
  if (!dom.saveState || !dom.saveText) return;
  dom.saveState.dataset.state = kind;
  dom.saveText.textContent = text;
}

function showErrorModal(title, message, details) {
  return showModal({
    title,
    body: buildMessageBody(message, details),
    actions: [{ label: "OK", value: null, variant: "primary" }],
  });
}

function showValidationErrors(errors) {
  return showModal({
    title: "Check these details",
    body: buildMessageBody("Fix these items, then try again:", errors),
    actions: [{ label: "OK", value: null, variant: "primary" }],
  });
}

function schedulePreview(project) {
  if (previewTimer) window.clearTimeout(previewTimer);
  previewTimer = window.setTimeout(() => {
    previewTimer = null;
    if (!hasGenerated(state.project)) {
      showPreviewEmpty();
      return;
    }
    updatePreview(state.project);
  }, PREVIEW_DEBOUNCE);
}

function cancelPreviewTimer() {
  if (previewTimer) {
    window.clearTimeout(previewTimer);
    previewTimer = null;
  }
}

function onAutosave(result) {
  if (result && result.ok) {
    state.dirty = false;
    state.lastSaved = result.at;
    autosaveErrorShown = false;
    setSaveIndicator("saved", `Saved ${formatTime(result.at)}`);
  } else {
    state.dirty = true;
    setSaveIndicator("error", "Autosave failed");
    if (!autosaveErrorShown) {
      autosaveErrorShown = true;
      announce("Autosave failed. Export a JSON copy to keep your work.");
      showErrorModal(
        "Autosave failed",
        "This browser could not save the draft. Storage may be full or turned off. Your work is still in this tab. Use Export JSON to keep a copy."
      );
    }
  }
}

function updateChrome(project) {
  const generated = hasGenerated(project);
  const validation = validateProject(project);
  const canExport = generated && validation.ok;
  if (dom.exportJsonBtn) {
    dom.exportJsonBtn.disabled = !canExport;
    dom.exportJsonBtn.title = canExport ? "Download the project as JSON" : "Generate a valid preview first";
  }
  if (dom.exportZipBtn) {
    dom.exportZipBtn.disabled = !zipReady || !canExport || zipBusy;
    dom.exportZipBtn.title = !zipReady
      ? ERROR_MESSAGES.zipMissing
      : canExport
        ? "Download a static ZIP of the generated website"
        : "Complete required fields and generate a preview first";
  }
  if (dom.previewMeta) {
    if (!generated) {
      dom.previewMeta.textContent = "Not generated";
    } else {
      const custom = project.theme && project.theme.customColors ? " · custom colors" : "";
      dom.previewMeta.textContent = `${THEME_SHORT[project.theme.base] || "Minimal"}${custom}`;
    }
  }
}

function commit(project, options = {}) {
  const { preview = "debounced", editorSync = true, editorForce = false } = options;
  setProject(project);
  scheduleAutosave(project, onAutosave);
  setSaveIndicator("dirty", "Unsaved changes");
  if (editorSync && editor) editor.setProject(project, { force: editorForce });
  updateChrome(project);
  if (preview === "now") {
    cancelPreviewTimer();
    renderPreview(project);
  } else if (preview === "debounced") {
    if (hasGenerated(project)) schedulePreview(project);
    else showPreviewEmpty();
  } else if (preview === "clear") {
    cancelPreviewTimer();
    showPreviewEmpty();
  }
}

function handleFormChange(payload) {
  const current = state.project;
  if (!current) return;
  const profile = payload.profile;
  const assets = payload.assets;
  if (!hasGenerated(current)) {
    const draft = {
      ...current,
      profile,
      assets: Array.isArray(assets) ? assets.map((asset) => ({ ...asset })) : [],
      updatedAt: new Date().toISOString(),
    };
    commit(draft, { preview: "none", editorSync: true });
    return;
  }
  const next = refreshProject(current, { profile, assets });
  commit(next, { preview: "debounced", editorSync: true });
}

function handleGenerate(profile, assets) {
  const current = state.project || createEmptyProject();
  const provisional = {
    ...current,
    profile,
    assets: Array.isArray(assets) ? assets : [],
    generated: current.generated || createEmptyProject().generated,
    overrides: current.overrides || {},
  };
  const validation = validateProject(provisional);
  if (!validation.ok) {
    forms.setStatus("Fix the listed details, then generate.", "error");
    announce("Preview not generated. Check the listed details.");
    showValidationErrors(validation.errors);
    return;
  }

  const wasGenerated = hasGenerated(current);
  const next = wasGenerated
    ? refreshProject(current, { profile, assets, theme: current.theme })
    : generateProject(profile, current.theme || { base: "minimal" }, assets);

  commit(next, { preview: "now", editorSync: true, editorForce: true });
  forms.setGenerateLabel("Regenerate story");
  forms.setStatus("Story generated. Keep editing and the preview updates live.", "success");
  announce(wasGenerated ? "Story regenerated. Preview updated." : "Preview generated.");
  toast(wasGenerated ? "Story regenerated." : "Preview generated.");
}

function handleThemeChange(theme) {
  const current = state.project;
  if (!current) return;
  const nextTheme = { base: ["minimal", "comfort", "industrial"].includes(theme.base) ? theme.base : "minimal" };
  if (theme.customColors && typeof theme.customColors === "object") {
    nextTheme.customColors = {
      primary: String(theme.customColors.primary || "").toLowerCase(),
      accent: String(theme.customColors.accent || "").toLowerCase(),
    };
  }
  const next = { ...current, theme: nextTheme, updatedAt: new Date().toISOString() };
  commit(next, {
    preview: hasGenerated(next) ? "debounced" : "none",
    editorSync: true,
    editorForce: false,
  });
}

function handleOverrideChange(path, value) {
  const current = state.project;
  if (!current || !hasGenerated(current)) return false;
  let next;
  try {
    next = applyOverride(current, path, value);
  } catch (error) {
    showErrorModal("Could not save that edit", errorMessageOf(error, "The edit is not allowed."));
    commit(current, { preview: "none", editorSync: true, editorForce: true });
    return false;
  }
  commit(next, { preview: "debounced", editorSync: false });
  return true;
}

function handleFormErrors(errors) {
  const list = Array.isArray(errors) ? errors : [errors];
  if (!list.length) return;
  announce(list[0]);
  showModal({
    title: "Photo not added",
    body: buildMessageBody("", list),
    actions: [{ label: "OK", value: null, variant: "primary" }],
  });
}

function slugify(text) {
  const slug = String(text || "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  return slug || "local-business";
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.rel = "noopener";
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

function ensureValidForExport(project) {
  if (!hasGenerated(project)) {
    showErrorModal("Nothing to export yet", "Generate a preview first, then export.");
    return false;
  }
  const validation = validateProject(project);
  if (!validation.ok) {
    announce("Export blocked. Check the listed details.");
    showValidationErrors(validation.errors);
    return false;
  }
  return true;
}

function handleExportJSON() {
  const project = state.project;
  if (!project || !ensureValidForExport(project)) return;
  const json = serializeProject(project);
  const blob = new Blob([json], { type: "application/json" });
  downloadBlob(blob, `${slugify(project.profile.name)}-project.json`);
  announce("Project JSON downloaded.");
  toast("Project JSON downloaded.");
}

async function handleExportZIP() {
  const project = state.project;
  if (!project || zipBusy) return;
  if (!zipReady) {
    announce(ERROR_MESSAGES.zipMissing);
    toast(ERROR_MESSAGES.zipMissing, "error");
    return;
  }
  if (!ensureValidForExport(project)) return;
  zipBusy = true;
  dom.exportZipBtn.disabled = true;
  dom.exportZipBtn.textContent = "Building ZIP…";
  dom.exportZipBtn.setAttribute("aria-busy", "true");
  try {
    const blob = await exportZIP(project);
    downloadBlob(blob, `${slugify(project.profile.name)}-website.zip`);
    announce("Static website ZIP downloaded.");
    toast("Static website ZIP downloaded.");
  } catch (error) {
    const message = errorMessageOf(error, "ZIP export failed.");
    announce(message);
    await showErrorModal("ZIP export failed", message);
  } finally {
    zipBusy = false;
    dom.exportZipBtn.removeAttribute("aria-busy");
    dom.exportZipBtn.textContent = "Download ZIP";
    updateChrome(state.project);
  }
}

function applyLoadedProject(project, { restored = false, imported = false } = {}) {
  cancelPreviewTimer();
  const generated = hasGenerated(project);
  forms.setData(project.profile, project.assets);
  forms.setGenerateLabel(generated ? "Regenerate story" : "Generate preview");
  forms.setStatus(
    imported
      ? "Project imported. Edits update the preview live."
      : restored
        ? generated
          ? "Draft restored. Edits update the preview live."
          : "Draft restored. Add details, then generate."
        : generated
          ? "Story generated. Edits update the preview live."
          : "Add a business name and phone number, then generate.",
    imported ? "success" : "info"
  );
  editor.setProject(project, { force: true });
  if (generated) renderPreview(project);
  else showPreviewEmpty();
  updateChrome(project);
  if (restored) {
    state.lastSaved = project.updatedAt || null;
    setSaveIndicator("saved", "Draft restored");
  } else if (imported) {
    state.lastSaved = null;
  }
}

function handleImportFile(file) {
  if (!file) return;
  const reader = new FileReader();
  reader.onerror = () => {
    showErrorModal("Import failed", ERROR_MESSAGES.importInvalid, ["The file could not be read."]);
  };
  reader.onload = () => {
    let imported;
    try {
      imported = importJSON(String(reader.result || ""));
    } catch (error) {
      announce(errorMessageOf(error, ERROR_MESSAGES.importInvalid));
      showErrorModal(
        "Import failed",
        errorMessageOf(error, ERROR_MESSAGES.importInvalid),
        error && Array.isArray(error.details) ? error.details : []
      );
      return;
    }
    clearStorage();
    cancelPreviewTimer();
    state.project = imported;
    state.dirty = true;
    state.lastSaved = null;
    scheduleAutosave(imported, onAutosave);
    setSaveIndicator("dirty", "Unsaved changes");
    applyLoadedProject(imported, { imported: true });
    announce("Project imported.");
    toast("Project imported.");
  };
  reader.readAsText(file);
}

async function handleNewProject() {
  const result = await showModal({
    title: "Start a new project?",
    body: "This clears the saved draft in this browser. Export a JSON copy first if you want to keep it.",
    actions: [
      { label: "Cancel", value: null, variant: "secondary" },
      { label: "Start new", value: "confirm", variant: "danger" },
    ],
  });
  if (result !== "confirm") return;
  cancelPreviewTimer();
  clearStorage();
  const fresh = createEmptyProject();
  state.project = fresh;
  state.dirty = false;
  state.lastSaved = null;
  autosaveErrorShown = false;
  forms.setData(fresh.profile, fresh.assets);
  forms.setGenerateLabel("Generate preview");
  forms.setStatus("Add a business name and phone number, then generate.", "info");
  editor.setProject(fresh, { force: true });
  showPreviewEmpty();
  updateChrome(fresh);
  setSaveIndicator("idle", "Ready");
  activateTab("content");
  announce("New project started.");
  toast("New project started.");
}

function activateTab(name, focus = false) {
  const isContent = name === "content";
  if (!dom.tabContent || !dom.tabDesign) return;
  dom.tabContent.setAttribute("aria-selected", String(isContent));
  dom.tabDesign.setAttribute("aria-selected", String(!isContent));
  dom.tabContent.tabIndex = isContent ? 0 : -1;
  dom.tabDesign.tabIndex = isContent ? -1 : 0;
  dom.panelContent.hidden = !isContent;
  dom.panelDesign.hidden = isContent;
  if (focus) (isContent ? dom.tabContent : dom.tabDesign).focus();
}

function setupTabs() {
  const tabs = [dom.tabContent, dom.tabDesign];
  dom.tabContent.addEventListener("click", () => activateTab("content"));
  dom.tabDesign.addEventListener("click", () => activateTab("design"));
  tabs.forEach((tab) => {
    tab.addEventListener("keydown", (event) => {
      const currentIndex = tabs.indexOf(tab);
      let nextIndex = null;
      if (event.key === "ArrowRight" || event.key === "ArrowDown") nextIndex = (currentIndex + 1) % tabs.length;
      else if (event.key === "ArrowLeft" || event.key === "ArrowUp") nextIndex = (currentIndex - 1 + tabs.length) % tabs.length;
      else if (event.key === "Home") nextIndex = 0;
      else if (event.key === "End") nextIndex = tabs.length - 1;
      if (nextIndex === null) return;
      event.preventDefault();
      activateTab(nextIndex === 0 ? "content" : "design", true);
    });
  });
}

function captureInstallPrompt(event) {
  event.preventDefault();
  installPrompt = event;
  const button = document.getElementById("btn-install");
  if (button) button.hidden = false;
}

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", captureInstallPrompt);
}

function setupInstallPrompt() {
  const button = $("btn-install");
  if (!button) return;
  if (installPrompt) button.hidden = false;
  button.addEventListener("click", () => {
    if (!installPrompt) return;
    const promptEvent = installPrompt;
    installPrompt = null;
    button.disabled = true;
    const fail = () => {
      button.hidden = false;
      button.disabled = false;
      toast("Could not open the install prompt. Use your browser menu to install.", "error");
    };
    try {
      const shown = promptEvent.prompt();
      if (shown && typeof shown.catch === "function") shown.catch(fail);
    } catch (error) {
      fail();
      return;
    }
    button.disabled = false;
    button.hidden = true;
    const choice = promptEvent.userChoice;
    if (choice && typeof choice.then === "function") {
      choice
        .then((result) => {
          if (result && result.outcome === "accepted") {
            announce("Install accepted. Local Edition will be added to your home screen.");
          } else if (result && result.outcome === "dismissed") {
            toast("Install cancelled. You can install later from the browser menu.");
          }
        })
        .catch(() => {});
    }
  });
  window.addEventListener("appinstalled", () => {
    installPrompt = null;
    button.hidden = true;
    button.disabled = false;
    announce("Local Edition is installed.");
    toast("Local Edition is installed.");
  });
}

function registerServiceWorker() {
  if (!("serviceWorker" in navigator)) return;
  const start = () => {
    const swUrl = new URL("../sw.js", import.meta.url);
    const scope = new URL("../", import.meta.url);
    navigator.serviceWorker
      .register(swUrl, { scope, updateViaCache: "none" })
      .catch((error) => {
        console.warn("Offline support could not start:", error);
      });
  };
  if (document.readyState === "complete") start();
  else window.addEventListener("load", start, { once: true });
}

export function initApp() {
  if (booted) return;
  booted = true;

  dom.saveState = $("save-state");
  dom.saveText = $("save-text");
  dom.importBtn = $("btn-import");
  dom.importFile = $("import-file");
  dom.exportJsonBtn = $("btn-export-json");
  dom.exportZipBtn = $("btn-export-zip");
  dom.newBtn = $("btn-new");
  dom.tabContent = $("tab-content");
  dom.tabDesign = $("tab-design");
  dom.panelContent = $("panel-content");
  dom.panelDesign = $("panel-design");
  dom.previewMeta = $("preview-meta");
  dom.statusLive = $("status-live");
  dom.toast = $("toast");

  zipReady = isZipAvailable();

  forms = initForms($("forms-root"), {
    onChange: handleFormChange,
    onGenerate: handleGenerate,
    onError: handleFormErrors,
  });
  editor = initEditor($("editor-root"), {
    onThemeChange: handleThemeChange,
    onOverrideChange: handleOverrideChange,
  });

  setupTabs();

  dom.importBtn.addEventListener("click", () => dom.importFile.click());
  dom.importFile.addEventListener("change", () => {
    const file = dom.importFile.files && dom.importFile.files[0];
    dom.importFile.value = "";
    if (file) handleImportFile(file);
  });
  dom.exportJsonBtn.addEventListener("click", handleExportJSON);
  dom.exportZipBtn.addEventListener("click", handleExportZIP);
  dom.newBtn.addEventListener("click", handleNewProject);

  window.addEventListener("beforeunload", () => {
    if (state.project && state.dirty) flushAutosave(state.project);
  });

  const stored = loadFromStorage();
  if (stored) {
    state.project = stored;
    state.dirty = false;
    state.lastSaved = stored.updatedAt || null;
    applyLoadedProject(stored, { restored: true });
  } else {
    const fresh = createEmptyProject();
    state.project = fresh;
    state.dirty = false;
    state.lastSaved = null;
    applyLoadedProject(fresh);
    setSaveIndicator("idle", "Ready");
  }

  if (!zipReady) {
    announce(ERROR_MESSAGES.zipMissing);
    toast(ERROR_MESSAGES.zipMissing, "error");
  } else if (stored) {
    toast("Draft restored from this browser.");
  }

  setupInstallPrompt();
  registerServiceWorker();
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initApp, { once: true });
} else {
  initApp();
}
