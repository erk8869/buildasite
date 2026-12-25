import { exportHTML } from "../export/html-export.js";

let rootEl = null;
let emptyEl = null;
let viewportEl = null;
let frameEl = null;

const ROMAN = [
  "I. Opening",
  "II. Grounding",
  "III. How We Help",
  "IV. The Narrative",
  "V. Practice & Proof",
  "VI. Questions",
  "VII. Reach Out",
  "VIII. Next Step",
];

function buildSkeleton(root) {
  root.textContent = "";
  root.classList.add("preview-root-ready");

  emptyEl = document.createElement("div");
  emptyEl.className = "preview-empty";
  emptyEl.id = "preview-empty";

  const badge = document.createElement("span");
  badge.className = "preview-empty-badge";
  badge.textContent = "Preview";

  const title = document.createElement("h2");
  title.className = "preview-empty-title";
  title.textContent = "Your story starts here.";

  const text = document.createElement("p");
  text.className = "preview-empty-text";
  text.textContent =
    "Fill in the business details, then choose Generate preview. Your live, scroll-driven website will appear in this frame.";

  const list = document.createElement("ol");
  list.className = "preview-chapters";
  list.setAttribute("aria-label", "The eight story chapters");
  ROMAN.forEach((label) => {
    const li = document.createElement("li");
    li.textContent = label;
    list.appendChild(li);
  });

  emptyEl.appendChild(badge);
  emptyEl.appendChild(title);
  emptyEl.appendChild(text);
  emptyEl.appendChild(list);

  viewportEl = document.createElement("div");
  viewportEl.className = "preview-viewport";
  viewportEl.hidden = true;

  frameEl = document.createElement("iframe");
  frameEl.className = "preview-frame";
  frameEl.title = "Live preview of the generated website";
  frameEl.setAttribute("sandbox", "allow-scripts allow-same-origin");
  viewportEl.appendChild(frameEl);

  root.appendChild(emptyEl);
  root.appendChild(viewportEl);
}

function ensureSkeleton() {
  const root = document.getElementById("preview-root");
  if (!root) return false;
  if (!rootEl || rootEl !== root || !frameEl || !frameEl.isConnected) {
    rootEl = root;
    buildSkeleton(root);
  }
  return true;
}

function hasGenerated(project) {
  return Boolean(project && project.generated && project.generated.hero && project.generated.hero.headline);
}

export function showPreviewEmpty() {
  if (!ensureSkeleton()) return;
  emptyEl.hidden = false;
  viewportEl.hidden = true;
  try {
    frameEl.srcdoc = "";
  } catch {
    // Ignore frame reset errors.
  }
}

export function renderPreview(project) {
  if (!ensureSkeleton()) return;
  if (!hasGenerated(project)) {
    showPreviewEmpty();
    return;
  }
  const { html } = exportHTML(project, { inlineAssets: true, inlineCss: true });
  emptyEl.hidden = true;
  viewportEl.hidden = false;
  frameEl.onload = () => {
    try {
      frameEl.contentWindow.scrollTo(0, 0);
    } catch {
      // The preview remains usable even when scroll access is blocked.
    }
  };
  frameEl.srcdoc = html;
}

export function updatePreview(project) {
  if (!ensureSkeleton()) return;
  if (!hasGenerated(project)) {
    showPreviewEmpty();
    return;
  }
  let targetY = 0;
  try {
    targetY = frameEl.contentWindow ? frameEl.contentWindow.scrollY || 0 : 0;
  } catch {
    targetY = 0;
  }
  const { html } = exportHTML(project, { inlineAssets: true, inlineCss: true });
  emptyEl.hidden = true;
  viewportEl.hidden = false;
  frameEl.onload = () => {
    try {
      frameEl.contentWindow.scrollTo(0, targetY);
    } catch {
      // Ignore when scroll access is blocked.
    }
  };
  frameEl.srcdoc = html;
}
