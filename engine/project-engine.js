import { CATEGORIES } from "../business/categories.js";
import { OVERRIDE_LIMITS, SCHEMA_VERSION } from "../business/validation.js";
import { getArchetype } from "../business/archetypes.js";
import { generateContent } from "./content-engine.js";

const THEME_NAMES = ["minimal", "comfort", "industrial"];
const HEX_RE = /^#[0-9a-fA-F]{6}$/;

export function createUuid() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function") {
    const bytes = crypto.getRandomValues(new Uint8Array(16));
    bytes[6] = (bytes[6] & 0x0f) | 0x40;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;
    const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
    return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function optionalString(value) {
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

function emptyGenerated() {
  return {
    hero: { eyebrow: "", headline: "", subheadline: "" },
    story: { problem: "", recognition: "", guide: "", transformation: "", pullQuote: "" },
    serviceDescriptions: {},
    faq: [],
  };
}

function normalizeProfile(profile) {
  const p = profile && typeof profile === "object" ? profile : {};
  const categoryValid = CATEGORIES.some((c) => c.id === p.categoryId);
  const out = {
    name: typeof p.name === "string" ? p.name.trim() : "",
    categoryId: categoryValid ? p.categoryId : "plumber",
    phone: typeof p.phone === "string" ? p.phone.trim() : "",
    services: Array.isArray(p.services)
      ? p.services.map((service, index) => {
          const s = service && typeof service === "object" ? service : {};
          const item = {
            id: typeof s.id === "string" && s.id ? s.id : createUuid(),
            title: typeof s.title === "string" ? s.title.trim() : "",
            order: index,
          };
          const description = optionalString(s.description);
          const priceNote = optionalString(s.priceNote);
          if (description !== undefined) item.description = description;
          if (priceNote !== undefined) item.priceNote = priceNote;
          return item;
        })
      : [],
    faq: Array.isArray(p.faq)
      ? p.faq
          .filter((item) => item && typeof item === "object")
          .map((item) => ({
            q: typeof item.q === "string" ? item.q.trim() : "",
            a: typeof item.a === "string" ? item.a.trim() : "",
          }))
          .filter((item) => item.q || item.a)
      : [],
  };

  const optionalFields = [
    "tagline",
    "email",
    "address",
    "serviceArea",
    "hours",
    "licenseNumber",
    "philosophy",
    "processNotes",
    "domain",
  ];
  optionalFields.forEach((field) => {
    const value = optionalString(p[field]);
    if (value !== undefined) out[field] = field === "domain" ? value.toLowerCase() : value;
  });
  if (typeof p.yearsInBusiness === "number" && Number.isFinite(p.yearsInBusiness)) {
    out.yearsInBusiness = p.yearsInBusiness;
  }
  return out;
}

function normalizeTheme(theme) {
  const t = theme && typeof theme === "object" ? theme : {};
  const out = { base: THEME_NAMES.includes(t.base) ? t.base : "minimal" };
  if (
    t.customColors &&
    typeof t.customColors === "object" &&
    HEX_RE.test(String(t.customColors.primary || "")) &&
    HEX_RE.test(String(t.customColors.accent || ""))
  ) {
    out.customColors = {
      primary: String(t.customColors.primary).toLowerCase(),
      accent: String(t.customColors.accent).toLowerCase(),
    };
  }
  return out;
}

function cloneAssets(assets) {
  return Array.isArray(assets) ? assets.map((asset) => ({ ...asset })) : [];
}

function cleanOverrides(overrides) {
  const out = {};
  if (!overrides || typeof overrides !== "object") return out;
  Object.keys(overrides).forEach((path) => {
    if (!(path in OVERRIDE_LIMITS)) return;
    const value = overrides[path];
    if (typeof value !== "string") return;
    const trimmed = value.trim();
    if (trimmed) out[path] = trimmed.slice(0, OVERRIDE_LIMITS[path]);
  });
  return out;
}

export function createEmptyProject() {
  const now = new Date().toISOString();
  return {
    schemaVersion: SCHEMA_VERSION,
    id: createUuid(),
    createdAt: now,
    updatedAt: now,
    profile: normalizeProfile({}),
    theme: { base: "minimal" },
    assets: [],
    generated: emptyGenerated(),
    overrides: {},
  };
}

export function generateProject(profile, theme, assets) {
  const normalizedProfile = normalizeProfile(profile);
  const normalizedTheme = normalizeTheme(theme);
  const normalizedAssets = cloneAssets(assets);
  const archetype = getArchetype(normalizedProfile.categoryId);
  const now = new Date().toISOString();
  return {
    schemaVersion: SCHEMA_VERSION,
    id: createUuid(),
    createdAt: now,
    updatedAt: now,
    profile: normalizedProfile,
    theme: normalizedTheme,
    assets: normalizedAssets,
    generated: generateContent(normalizedProfile, archetype),
    overrides: {},
  };
}

export function refreshProject(project, patch = {}) {
  const base = project || createEmptyProject();
  const profile = normalizeProfile(patch.profile || base.profile);
  const theme = normalizeTheme(patch.theme || base.theme);
  const assets = cloneAssets(patch.assets || base.assets);
  const archetype = getArchetype(profile.categoryId);
  return {
    schemaVersion: SCHEMA_VERSION,
    id: base.id || createUuid(),
    createdAt: base.createdAt || new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    profile,
    theme,
    assets,
    generated: generateContent(profile, archetype),
    overrides: cleanOverrides(base.overrides),
  };
}

export function applyOverride(project, path, value) {
  if (!(path in OVERRIDE_LIMITS)) {
    throw new Error(`Override path "${path}" is not allowed`);
  }
  if (typeof value !== "string") {
    throw new Error(`Override "${path}" must be text`);
  }
  const limit = OVERRIDE_LIMITS[path];
  const trimmed = value.trim();
  if (trimmed.length > limit) {
    throw new Error(`Override "${path}" exceeds ${limit} characters`);
  }
  const overrides = { ...(project.overrides || {}) };
  if (!trimmed) delete overrides[path];
  else overrides[path] = trimmed;
  return {
    ...project,
    overrides,
    updatedAt: new Date().toISOString(),
  };
}
