export const FONT_STACK =
  'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';

export const THEME_PRESETS = {
  minimal: {
    label: "Tomorrow Minimal",
    tokens: {
      "--color-primary": "#1a1a1a",
      "--color-accent": "#0d6efd",
      "--color-surface": "#ffffff",
      "--color-surface-alt": "#f8f9fa",
      "--color-text": "#1a1a1a",
      "--color-text-muted": "#6c757d",
      "--color-border": "#e9ecef",
      "--font-display": FONT_STACK,
      "--radius": "4px",
      "--shadow": "0 1px 3px rgba(0,0,0,0.08)",
    },
    scheme: "light",
  },
  comfort: {
    label: "Tomorrow Comfort",
    tokens: {
      "--color-primary": "#2c3e50",
      "--color-accent": "#27ae60",
      "--color-surface": "#fdf6f0",
      "--color-surface-alt": "#f5ebe0",
      "--color-text": "#2c3e50",
      "--color-text-muted": "#7f8c8d",
      "--color-border": "#e8d5c4",
      "--font-display": FONT_STACK,
      "--radius": "12px",
      "--shadow": "0 4px 12px rgba(0,0,0,0.06)",
    },
    scheme: "light",
  },
  industrial: {
    label: "Tomorrow Industrial",
    tokens: {
      "--color-primary": "#111111",
      "--color-accent": "#f39c12",
      "--color-surface": "#1e1e1e",
      "--color-surface-alt": "#2a2a2a",
      "--color-text": "#f5f5f5",
      "--color-text-muted": "#a0a0a0",
      "--color-border": "#333333",
      "--font-display": FONT_STACK,
      "--radius": "0",
      "--shadow": "0 0 0 1px rgba(255,255,255,0.05)",
    },
    scheme: "dark",
  },
};

const HEX_RE = /^#[0-9a-fA-F]{6}$/;

export function normalizeHex(value) {
  if (typeof value !== "string") return null;
  const text = value.trim();
  if (HEX_RE.test(text)) return text.toLowerCase();
  if (/^#[0-9a-fA-F]{3}$/.test(text)) {
    return (
      "#" +
      text
        .slice(1)
        .split("")
        .map((c) => c + c)
        .join("")
        .toLowerCase()
    );
  }
  return null;
}

function hexToRgb(hex) {
  const normalized = normalizeHex(hex);
  if (!normalized) return null;
  return {
    r: parseInt(normalized.slice(1, 3), 16),
    g: parseInt(normalized.slice(3, 5), 16),
    b: parseInt(normalized.slice(5, 7), 16),
  };
}

function channelToLinear(value) {
  const c = value / 255;
  return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

function luminance(hex) {
  const rgb = hexToRgb(hex);
  if (!rgb) return null;
  return (
    0.2126 * channelToLinear(rgb.r) +
    0.7152 * channelToLinear(rgb.g) +
    0.0722 * channelToLinear(rgb.b)
  );
}

export function checkContrast(fg, bg) {
  const l1 = luminance(fg);
  const l2 = luminance(bg);
  if (l1 === null || l2 === null) return 0;
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

export function customColorMessage(key, ratio) {
  const label = key === "primary" ? "primary" : "accent";
  return `Custom ${label} color does not meet 4.5:1 contrast against the surface (${ratio.toFixed(2)}:1)`;
}

function bestTextOn(background, candidates) {
  let best = candidates[0];
  let bestRatio = -1;
  candidates.forEach((candidate) => {
    const ratio = checkContrast(background, candidate);
    if (ratio > bestRatio) {
      best = candidate;
      bestRatio = ratio;
    }
  });
  return { color: best, ratio: bestRatio };
}

function semanticTokens(tokens) {
  const surface = tokens["--color-surface"];
  const surfaceAlt = tokens["--color-surface-alt"];
  const text = tokens["--color-text"];
  const primary = tokens["--color-primary"];
  const accent = tokens["--color-accent"];
  const muted = tokens["--color-text-muted"];

  const heading = checkContrast(primary, surface) >= 4.5 ? primary : text;
  const subtle = checkContrast(muted, surface) >= 4.5 ? muted : text;
  let link = text;
  if (checkContrast(primary, surface) >= 4.5) link = primary;
  else if (checkContrast(accent, surface) >= 4.5) link = accent;

  let actionBg = primary;
  let action = bestTextOn(primary, [surface, text]);
  if (action.ratio < 4.5) {
    actionBg = text;
    action = { color: surface, ratio: checkContrast(text, surface) };
  }

  const accentText = bestTextOn(accent, [surface, text]);
  const accentAction =
    accentText.ratio >= 4.5
      ? { bg: accent, color: accentText.color }
      : { bg: actionBg, color: action.color };

  const accentInk = checkContrast(accent, surface) >= 4.5 ? accent : heading;
  const altText = checkContrast(text, surfaceAlt) >= 4.5 ? text : surface;

  return {
    "--color-heading": heading,
    "--color-subtle": subtle,
    "--color-link": link,
    "--color-action-bg": actionBg,
    "--color-action-text": action.color,
    "--color-accent-action-bg": accentAction.bg,
    "--color-accent-action-text": accentAction.color,
    "--color-accent-ink": accentInk,
    "--color-on-surface-alt": altText,
  };
}

export function resolveTheme(theme) {
  const base = theme && THEME_PRESETS[theme.base] ? theme.base : "minimal";
  const preset = THEME_PRESETS[base];
  const tokens = { ...preset.tokens };
  const checks = [];
  const rejected = [];
  const appliedCustomColors = {};

  const custom = theme && theme.customColors;
  if (custom && typeof custom === "object") {
    ["primary", "accent"].forEach((key) => {
      if (custom[key] === undefined || custom[key] === null || custom[key] === "") return;
      const hex = normalizeHex(custom[key]);
      const tokenName = key === "primary" ? "--color-primary" : "--color-accent";
      if (!hex) {
        const message = `Custom ${key} color must be a #rrggbb hex value`;
        rejected.push({ key, value: String(custom[key]), ratio: 0, passed: false, message });
        checks.push({ key, value: String(custom[key]), ratio: 0, passed: false, message });
        return;
      }
      const ratio = checkContrast(hex, preset.tokens["--color-surface"]);
      const passed = ratio >= 4.5;
      const check = {
        key,
        value: hex,
        ratio,
        passed,
        message: passed ? "" : customColorMessage(key, ratio),
      };
      checks.push(check);
      if (passed) {
        tokens[tokenName] = hex;
        appliedCustomColors[key] = hex;
      } else {
        rejected.push(check);
      }
    });
  }

  Object.assign(tokens, semanticTokens(tokens));
  tokens["--font-body"] = FONT_STACK;
  tokens["--font-mono"] =
    'ui-monospace, "SFMono-Regular", "Cascadia Mono", "Segoe UI Mono", Menlo, Consolas, monospace';

  return {
    base,
    label: preset.label,
    scheme: preset.scheme,
    tokens,
    checks,
    rejected,
    appliedCustomColors: Object.keys(appliedCustomColors).length ? appliedCustomColors : null,
    hasCustomColors: Boolean(theme && theme.customColors),
  };
}

export function generateThemeCSS(resolved) {
  const theme = resolved && resolved.tokens ? resolved : resolveTheme(resolved || {});
  const lines = Object.entries(theme.tokens).map(([name, value]) => `  ${name}: ${value};`);
  const scheme = theme.scheme === "dark" ? "dark" : "light";
  return `:root {\n  color-scheme: ${scheme};\n${lines.join("\n")}\n}`;
}

function loadImage(dataUrl) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Could not read this image"));
    img.src = dataUrl;
  });
}

function rgbToHex({ r, g, b }) {
  const toHex = (v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0");
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function saturation({ r, g, b }) {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  if (max === min) return 0;
  const l = (max + min) / 510;
  const d = (max - min) / 255;
  return d / (1 - Math.abs(2 * l - 1) || 1);
}

function distance(a, b) {
  return (a.r - b.r) ** 2 + (a.g - b.g) ** 2 + (a.b - b.b) ** 2;
}

function average(points) {
  const sum = points.reduce((acc, p) => ({ r: acc.r + p.r, g: acc.g + p.g, b: acc.b + p.b }), {
    r: 0,
    g: 0,
    b: 0,
  });
  return { r: sum.r / points.length, g: sum.g / points.length, b: sum.b / points.length };
}

export async function extractColorsFromImage(dataUrl) {
  if (typeof document === "undefined") {
    throw new Error("Color extraction needs a browser canvas");
  }
  const img = await loadImage(dataUrl);
  const work = document.createElement("canvas");
  work.width = 100;
  work.height = 100;
  const wctx = work.getContext("2d", { willReadFrequently: true });
  if (!wctx) throw new Error("Canvas is not available");
  wctx.imageSmoothingEnabled = true;
  wctx.imageSmoothingQuality = "high";
  wctx.drawImage(img, 0, 0, 100, 100);

  const samples = [];
  for (let row = 0; row < 5; row += 1) {
    for (let col = 0; col < 5; col += 1) {
      const x = col * 20 + 10;
      const y = row * 20 + 10;
      const px = wctx.getImageData(x, y, 1, 1).data;
      if (px[3] >= 16) samples.push({ r: px[0], g: px[1], b: px[2] });
    }
  }
  if (!samples.length) throw new Error("No colors found in this image");

  if (samples.length === 1) {
    const hex = rgbToHex(samples[0]);
    return { primary: hex, accent: hex };
  }

  let c1 = samples.reduce((best, p) => (saturation(p) > saturation(best) ? p : best), samples[0]);
  let c2 = samples.reduce((far, p) => (distance(p, c1) > distance(far, c1) ? p : far), samples[0]);
  const centroids = [
    { ...c1 },
    { ...c2 },
  ];

  for (let iter = 0; iter < 8; iter += 1) {
    const groups = [[], []];
    samples.forEach((p) => {
      const g = distance(p, centroids[0]) <= distance(p, centroids[1]) ? 0 : 1;
      groups[g].push(p);
    });
    groups.forEach((group, i) => {
      if (group.length) centroids[i] = average(group);
    });
  }

  const groups = [[], []];
  samples.forEach((p) => {
    const g = distance(p, centroids[0]) <= distance(p, centroids[1]) ? 0 : 1;
    groups[g].push(p);
  });
  const clusters = centroids
    .map((centroid, i) => ({
      centroid,
      count: groups[i].length,
      sat: saturation(centroid),
      lum: luminance(rgbToHex(centroid)) ?? 0,
    }))
    .sort((a, b) => b.count - a.count);

  let primaryCluster = clusters[0];
  let accentCluster = clusters[1];
  if (Math.abs(clusters[0].sat - clusters[1].sat) > 0.05) {
    accentCluster = clusters[0].sat > clusters[1].sat ? clusters[0] : clusters[1];
    primaryCluster = accentCluster === clusters[0] ? clusters[1] : clusters[0];
  }
  const primary = rgbToHex(primaryCluster.centroid);
  let accent = rgbToHex(accentCluster.centroid);
  if (accent === primary) {
    const other = primaryCluster.lum > accentCluster.lum ? clusters[0] : clusters[1];
    accent = rgbToHex(other.centroid);
  }
  return { primary, accent };
}
