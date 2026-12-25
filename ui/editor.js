import { OVERRIDE_LIMITS } from "../business/validation.js";
import { THEME_PRESETS, checkContrast, customColorMessage, extractColorsFromImage, normalizeHex, resolveTheme } from "../engine/theme-engine.js";

const OVERRIDE_FIELDS = [
  { path: "hero.eyebrow", label: "Hero eyebrow", hint: "The small label above the headline.", multiline: false, rows: 1 },
  { path: "hero.headline", label: "Hero headline", hint: "Lead with the visitor, not the business.", multiline: true, rows: 2 },
  { path: "hero.subheadline", label: "Hero subheadline", hint: "One or two calm sentences under the headline.", multiline: true, rows: 3 },
  { path: "story.problem", label: "Story · Problem", hint: "Start with the moment your visitor recognizes.", multiline: true, rows: 3 },
  { path: "story.recognition", label: "Story · Recognition", hint: "Show that you understand what they have tried.", multiline: true, rows: 3 },
  { path: "story.guide", label: "Story · Guide", hint: "Position the business as the calm guide.", multiline: true, rows: 3 },
  { path: "story.transformation", label: "Story · Transformation", hint: "Describe how life feels after the problem is handled.", multiline: true, rows: 3 },
  { path: "story.pullQuote", label: "Pull-quote", hint: "Shown in larger italic type. Leave blank to use your philosophy or the generated line.", multiline: true, rows: 2 },
];

const STATIC_EDITOR = `
<div class="editor-wrap">
  <div class="form-intro">
    <p class="overline">Design &amp; words</p>
    <h1 class="form-heading">Set the tone.</h1>
    <p class="form-sub">Switch a base theme, pull colors from a photo, or rewrite the lines that matter most.</p>
  </div>

  <section class="form-card" aria-labelledby="theme-title">
    <div class="form-card-head">
      <span class="form-step" aria-hidden="true">01</span>
      <div>
        <h2 id="theme-title">Base theme</h2>
        <p>Three editorial directions, all built on offline system fonts.</p>
      </div>
    </div>
    <fieldset class="theme-picker" id="theme-picker">
      <legend class="sr-only">Base theme</legend>
      <label class="theme-card theme-minimal" data-theme-card="minimal">
        <input type="radio" name="editor-theme-base" value="minimal" aria-label="Tomorrow Minimal">
        <span class="theme-card-body">
          <span class="theme-swatch" aria-hidden="true"><i></i><i></i><i></i><i></i></span>
          <span class="theme-card-name">Minimal</span>
          <span class="theme-card-note">Airy, editorial, quiet.</span>
        </span>
      </label>
      <label class="theme-card theme-comfort" data-theme-card="comfort">
        <input type="radio" name="editor-theme-base" value="comfort" aria-label="Tomorrow Comfort">
        <span class="theme-card-body">
          <span class="theme-swatch" aria-hidden="true"><i></i><i></i><i></i><i></i></span>
          <span class="theme-card-name">Comfort</span>
          <span class="theme-card-note">Warm, rounded, welcoming.</span>
        </span>
      </label>
      <label class="theme-card theme-industrial" data-theme-card="industrial">
        <input type="radio" name="editor-theme-base" value="industrial" aria-label="Tomorrow Industrial">
        <span class="theme-card-body">
          <span class="theme-swatch" aria-hidden="true"><i></i><i></i><i></i><i></i></span>
          <span class="theme-card-name">Industrial</span>
          <span class="theme-card-note">Bold, direct, high-contrast.</span>
        </span>
      </label>
    </fieldset>
  </section>

  <section class="form-card" aria-labelledby="colors-title">
    <div class="form-card-head">
      <span class="form-step" aria-hidden="true">02</span>
      <div>
        <h2 id="colors-title">Colour</h2>
        <p>Custom colors apply only when both reach 4.5:1 contrast against the page surface.</p>
      </div>
    </div>
    <div class="photo-pick-block">
      <h3 class="subhead">Pick colors from a photo</h3>
      <div id="editor-photos" class="photo-picker"></div>
      <p id="pick-status" class="hint" role="status" aria-live="polite"></p>
    </div>
    <div class="color-grid">
      <div class="color-field" data-color-field="primary">
        <label for="color-primary">Primary</label>
        <div class="color-input-row">
          <input type="color" id="color-primary" aria-label="Choose primary color">
          <input type="text" id="hex-primary" class="hex-input" maxlength="7" spellcheck="false" autocomplete="off" aria-label="Primary color hex value">
        </div>
        <span class="contrast-badge" id="ratio-primary"></span>
      </div>
      <div class="color-field" data-color-field="accent">
        <label for="color-accent">Accent</label>
        <div class="color-input-row">
          <input type="color" id="color-accent" aria-label="Choose accent color">
          <input type="text" id="hex-accent" class="hex-input" maxlength="7" spellcheck="false" autocomplete="off" aria-label="Accent color hex value">
        </div>
        <span class="contrast-badge" id="ratio-accent"></span>
      </div>
    </div>
    <p id="color-status" class="color-status" role="status" aria-live="polite"></p>
    <div class="color-actions">
      <button type="button" class="text-btn" id="btn-revert-colors">Revert edits</button>
      <button type="button" class="text-btn" id="btn-clear-colors">Use base theme colors</button>
    </div>
  </section>

  <section class="form-card" aria-labelledby="words-title">
    <div class="form-card-head">
      <span class="form-step" aria-hidden="true">03</span>
      <div>
        <h2 id="words-title">Words you control</h2>
        <p>Rewrite any line below. Reset a field to use the generated text again.</p>
      </div>
    </div>
    <p class="form-card-note" id="overrides-note">Generate a preview first, then rewrite these lines. Your edits are saved separately from the generated story.</p>
    <div id="overrides-list" class="override-list"></div>
  </section>
</div>
`;

function h(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  Object.entries(props || {}).forEach(([key, value]) => {
    if (value === null || value === undefined || value === false) return;
    if (key === "class") node.className = value;
    else if (key === "text") node.textContent = value;
    else if (key === "dataset") Object.assign(node.dataset, value);
    else if (key.startsWith("on") && typeof value === "function") {
      node.addEventListener(key.slice(2).toLowerCase(), value);
    } else if (value === true) node.setAttribute(key, "");
    else node.setAttribute(key, String(value));
  });
  children
    .flat(Infinity)
    .forEach((child) => {
      if (child === null || child === undefined || child === false) return;
      node.appendChild(typeof child === "string" || typeof child === "number" ? document.createTextNode(String(child)) : child);
    });
  return node;
}

function assetTypeLabel(type) {
  switch (type) {
    case "logo":
      return "Logo";
    case "heroImage":
      return "Hero photo";
    case "galleryImage":
      return "Gallery photo";
    case "beforeImage":
      return "Before photo";
    case "afterImage":
      return "After photo";
    default:
      return "Photo";
  }
}

function generatedValue(project, path) {
  const [section, field] = path.split(".");
  const source = project && project.generated && project.generated[section];
  return source && typeof source[field] === "string" ? source[field] : "";
}

function hasGenerated(project) {
  return Boolean(project && project.generated && project.generated.hero && project.generated.hero.headline);
}

export function initEditor(root, handlers = {}) {
  const handlersRef = handlers || {};
  root.innerHTML = STATIC_EDITOR;

  const $ = (selector) => root.querySelector(selector);
  const themeRadios = Array.from(root.querySelectorAll('input[name="editor-theme-base"]'));
  const themeCards = Array.from(root.querySelectorAll("[data-theme-card]"));
  const photoContainer = $("#editor-photos");
  const pickStatus = $("#pick-status");
  const colorStatus = $("#color-status");
  const colorInputs = {
    primary: { color: $("#color-primary"), hex: $("#hex-primary"), ratio: $("#ratio-primary") },
    accent: { color: $("#color-accent"), hex: $("#hex-accent"), ratio: $("#ratio-accent") },
  };

  const overrideRefs = {};
  const overridesList = $("#overrides-list");
  OVERRIDE_FIELDS.forEach((config) => {
    const id = `override-${config.path.replace(".", "-")}`;
    const badge = h("span", { class: "edit-badge", text: "Your edit" });
    badge.hidden = true;
    const resetBtn = h("button", {
      type: "button",
      class: "text-btn",
      text: "Reset to generated",
      "aria-label": `Reset ${config.label} to the generated text`,
    });
    resetBtn.hidden = true;
    const input = config.multiline
      ? h("textarea", {
          id,
          rows: String(config.rows),
          maxlength: String(OVERRIDE_LIMITS[config.path]),
          "data-override-path": config.path,
        })
      : h("input", {
          id,
          type: "text",
          maxlength: String(OVERRIDE_LIMITS[config.path]),
          "data-override-path": config.path,
        });
    const field = h(
      "div",
      { class: "override-field", dataset: { path: config.path } },
      h(
        "div",
        { class: "override-head" },
        h("label", { for: id, text: config.label }),
        h("div", { class: "override-tools" }, badge, resetBtn)
      ),
      input,
      h("p", { class: "hint", text: config.hint })
    );
    overridesList.appendChild(field);
    overrideRefs[config.path] = { input, badge, resetBtn, field };
  });

  let project = null;
  let resolved = resolveTheme({ base: "minimal" });
  let candidates = { primary: "#1a1a1a", accent: "#0d6efd" };
  let candidatesDirty = false;
  let applying = false;
  let pickBusy = false;
  let photoSignature = "";

  function syncColorInputs() {
    ["primary", "accent"].forEach((key) => {
      const value = candidates[key];
      colorInputs[key].color.value = value;
      colorInputs[key].hex.value = value;
      colorInputs[key].hex.classList.remove("is-invalid");
    });
  }

  function updateColorUI() {
    const surface = resolved.tokens["--color-surface"];
    const basePrimary = THEME_PRESETS[resolved.base].tokens["--color-primary"];
    const baseAccent = THEME_PRESETS[resolved.base].tokens["--color-accent"];
    const checks = {};
    const failing = [];
    ["primary", "accent"].forEach((key) => {
      const hex = normalizeHex(candidates[key]) || THEME_PRESETS[resolved.base].tokens[key === "primary" ? "--color-primary" : "--color-accent"];
      const ratio = checkContrast(hex, surface);
      const passed = ratio >= 4.5;
      checks[key] = { hex, ratio, passed };
      const badge = colorInputs[key].ratio;
      badge.textContent = `Contrast ${ratio.toFixed(2)}:1 · ${passed ? "Pass" : "Fail"}`;
      badge.classList.toggle("is-pass", passed);
      badge.classList.toggle("is-fail", !passed);
      if (!passed) failing.push(customColorMessage(key, ratio));
    });

    const hasCustom = Boolean(project && project.theme && project.theme.customColors);
    const matchesBase = candidates.primary === basePrimary && candidates.accent === baseAccent;

    colorStatus.classList.remove("is-error", "is-success");
    if (!project) {
      colorStatus.textContent = "";
    } else if (failing.length) {
      colorStatus.classList.add("is-error");
      if (!hasCustom && matchesBase) {
        colorStatus.textContent =
          "Base theme colors are active. To use custom colors, both colors must reach 4.5:1 contrast against the surface.";
      } else {
        colorStatus.textContent = failing.join(" ");
      }
    } else {
      colorStatus.classList.add("is-success");
      const applied = project.theme && project.theme.customColors;
      if (applied && applied.primary === candidates.primary && applied.accent === candidates.accent) {
        colorStatus.textContent = "Custom colors applied. Both meet the 4.5:1 contrast rule.";
      } else {
        colorStatus.textContent = "Both colors meet the 4.5:1 contrast rule.";
      }
    }
  }

  function evaluateAndApply() {
    if (!project) return;
    const surface = resolved.tokens["--color-surface"];
    const primaryRatio = checkContrast(candidates.primary, surface);
    const accentRatio = checkContrast(candidates.accent, surface);
    const bothPass = primaryRatio >= 4.5 && accentRatio >= 4.5;
    if (bothPass) {
      const applied = project.theme && project.theme.customColors;
      const same =
        applied &&
        applied.primary === candidates.primary &&
        applied.accent === candidates.accent;
      candidatesDirty = false;
      if (!same && !applying && typeof handlersRef.onThemeChange === "function") {
        applying = true;
        try {
          handlersRef.onThemeChange({
            base: project.theme.base,
            customColors: { primary: candidates.primary, accent: candidates.accent },
          });
        } finally {
          applying = false;
        }
      }
    }
    updateColorUI();
  }

  function setCandidates(primary, accent) {
    const p = normalizeHex(primary);
    const a = normalizeHex(accent);
    if (!p || !a) return;
    candidates = { primary: p, accent: a };
    candidatesDirty = true;
    syncColorInputs();
    evaluateAndApply();
  }

  function applyCandidate(key, raw, source = "manual") {
    const hex = normalizeHex(raw);
    if (!hex) {
      if (source !== "hex") syncColorInputs();
      return;
    }
    candidates[key] = hex;
    candidatesDirty = true;
    ["primary", "accent"].forEach((k) => {
      colorInputs[k].color.value = candidates[k];
      if (k !== key || source !== "hex") colorInputs[k].hex.value = candidates[k];
      colorInputs[k].hex.classList.remove("is-invalid");
    });
    evaluateAndApply();
  }

  function renderPhotos(nextProject) {
    const assets = Array.isArray(nextProject.assets) ? nextProject.assets : [];
    const signature = assets.map((asset) => asset.id).join("|");
    if (signature === photoSignature && photoContainer.children.length) return;
    photoSignature = signature;
    photoContainer.textContent = "";
    if (!assets.length) {
      photoContainer.appendChild(h("p", { class: "hint photo-empty", text: "Upload photos in Content to pick colors from them." }));
      return;
    }
    const counters = {};
    assets.forEach((asset) => {
      const prefix = assetTypeLabel(asset.type);
      counters[prefix] = (counters[prefix] || 0) + 1;
      const label = `${prefix} ${counters[prefix]}`;
      const button = h(
        "button",
        {
          type: "button",
          class: "photo-chip",
          "aria-label": `Pick colors from ${label}`,
          title: `Pick colors from ${label}`,
        },
        h("img", { src: asset.dataUrl, alt: "" }),
        h("span", { text: label })
      );
      button.addEventListener("click", () => pickFromAsset(asset));
      photoContainer.appendChild(button);
    });
  }

  async function pickFromAsset(asset) {
    if (pickBusy) return;
    pickBusy = true;
    photoContainer.classList.add("is-busy");
    pickStatus.classList.remove("is-error");
    pickStatus.textContent = "Sampling colors from your photo…";
    try {
      const result = await extractColorsFromImage(asset.dataUrl);
      pickStatus.textContent = "Sampled a 5 × 5 pixel grid. Refine the colors below if needed.";
      setCandidates(result.primary, result.accent);
    } catch (error) {
      pickStatus.classList.add("is-error");
      pickStatus.textContent = error && error.message ? error.message : "Could not read colors from this photo.";
    } finally {
      pickBusy = false;
      photoContainer.classList.remove("is-busy");
    }
  }

  function syncOverrides(force) {
    if (!project) return;
    const enabled = hasGenerated(project);
    const note = $("#overrides-note");
    note.textContent = enabled
      ? "Rewrite any line below. Clear a field or choose Reset to use the generated text again."
      : "Generate a preview first, then rewrite these lines. Your edits are saved separately from the generated story.";
    OVERRIDE_FIELDS.forEach((config) => {
      const ref = overrideRefs[config.path];
      const override = project.overrides && typeof project.overrides[config.path] === "string" ? project.overrides[config.path] : "";
      const generated = generatedValue(project, config.path);
      const hasOverride = Boolean(override);
      ref.input.disabled = !enabled;
      if (force || document.activeElement !== ref.input) {
        ref.input.value = hasOverride ? override : generated;
      }
      ref.badge.hidden = !hasOverride;
      ref.resetBtn.hidden = !hasOverride;
      ref.resetBtn.disabled = !hasOverride;
      ref.field.classList.toggle("is-overridden", hasOverride);
    });
  }

  function resetCandidatesToApplied() {
    candidates = {
      primary: resolved.tokens["--color-primary"],
      accent: resolved.tokens["--color-accent"],
    };
    candidatesDirty = false;
    syncColorInputs();
    updateColorUI();
  }

  function setProject(nextProject, options = {}) {
    const force = options.force === true;
    project = nextProject;
    resolved = resolveTheme(project.theme);
    themeRadios.forEach((radio) => {
      radio.checked = radio.value === project.theme.base;
    });
    themeCards.forEach((card) => {
      card.classList.toggle("is-active", card.dataset.themeCard === project.theme.base);
    });
    renderPhotos(project);
    if (force || !candidatesDirty) {
      const custom = project.theme.customColors;
      candidates = custom
        ? { primary: custom.primary, accent: custom.accent }
        : {
            primary: resolved.tokens["--color-primary"],
            accent: resolved.tokens["--color-accent"],
          };
      candidatesDirty = false;
      syncColorInputs();
    }
    syncOverrides(force);
    updateColorUI();
  }

  themeRadios.forEach((radio) => {
    radio.addEventListener("change", () => {
      if (!radio.checked || !project) return;
      candidatesDirty = false;
      const custom = project.theme.customColors ? { ...project.theme.customColors } : undefined;
      if (typeof handlersRef.onThemeChange === "function") {
        handlersRef.onThemeChange({ base: radio.value, ...(custom ? { customColors: custom } : {}) });
      }
    });
  });

  ["primary", "accent"].forEach((key) => {
    const refs = colorInputs[key];
    refs.color.addEventListener("input", () => applyCandidate(key, refs.color.value, "color"));
    refs.hex.addEventListener("input", () => {
      const hex = normalizeHex(refs.hex.value);
      if (hex) applyCandidate(key, hex, "hex");
      else refs.hex.classList.add("is-invalid");
    });
    refs.hex.addEventListener("blur", () => {
      if (!normalizeHex(refs.hex.value)) syncColorInputs();
      else syncColorInputs();
    });
  });

  $("#btn-clear-colors").addEventListener("click", () => {
    if (!project) return;
    candidates = {
      primary: THEME_PRESETS[project.theme.base].tokens["--color-primary"],
      accent: THEME_PRESETS[project.theme.base].tokens["--color-accent"],
    };
    candidatesDirty = false;
    syncColorInputs();
    if (typeof handlersRef.onThemeChange === "function") {
      handlersRef.onThemeChange({ base: project.theme.base });
    } else {
      updateColorUI();
    }
  });

  $("#btn-revert-colors").addEventListener("click", resetCandidatesToApplied);

  OVERRIDE_FIELDS.forEach((config) => {
    const ref = overrideRefs[config.path];
    ref.input.addEventListener("input", () => {
      if (!project) return;
      const value = ref.input.value;
      const hasOverride = Boolean(value.trim());
      ref.badge.hidden = !hasOverride;
      ref.resetBtn.hidden = !hasOverride;
      ref.resetBtn.disabled = !hasOverride;
      ref.field.classList.toggle("is-overridden", hasOverride);
      if (typeof handlersRef.onOverrideChange === "function") {
        const ok = handlersRef.onOverrideChange(config.path, value);
        if (ok === false) syncOverrides(true);
      }
    });
    ref.input.addEventListener("blur", () => {
      if (!project) return;
      if (!ref.input.value.trim()) {
        ref.input.value = generatedValue(project, config.path);
        ref.badge.hidden = true;
        ref.resetBtn.hidden = true;
        ref.field.classList.remove("is-overridden");
      }
    });
    ref.resetBtn.addEventListener("click", () => {
      if (!project) return;
      ref.input.value = generatedValue(project, config.path);
      ref.badge.hidden = true;
      ref.resetBtn.hidden = true;
      ref.resetBtn.disabled = true;
      ref.field.classList.remove("is-overridden");
      if (typeof handlersRef.onOverrideChange === "function") {
        handlersRef.onOverrideChange(config.path, "");
      }
      ref.input.focus();
    });
  });

  return {
    setProject,
    getCandidates() {
      return { ...candidates };
    },
  };
}
