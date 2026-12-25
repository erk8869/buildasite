import { CATEGORIES } from "./categories.js";

export const SCHEMA_VERSION = 1;
export const MAX_ALT_LENGTH = 200;
export const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
export const MAX_IMAGE_SIDE = 8000;
export const MAX_ASSET_DATA_URL = 2 * 1024 * 1024;

export const ERROR_MESSAGES = Object.freeze({
  domain: "Domain must be a valid public hostname (no example.com, localhost, or IP)",
  imageSize: "Image exceeds 10 MB limit",
  imageSide: "Image side exceeds 8000 px",
  imageType: "Only JPEG, PNG, WebP allowed",
  imageSvgGif: "SVG and GIF are rejected",
  altLong: "Alt text exceeds 200 characters",
  schemaVersion: "Schema version mismatch; expected 1",
  zipMissing: "JSZip library missing – ZIP export disabled",
  importInvalid: "Project schema invalid – import aborted",
});

export const OVERRIDE_LIMITS = Object.freeze({
  "hero.eyebrow": 80,
  "hero.headline": 160,
  "hero.subheadline": 280,
  "story.problem": 500,
  "story.recognition": 500,
  "story.guide": 500,
  "story.transformation": 500,
  "story.pullQuote": 280,
});

const ALLOWED_MIMES = ["image/jpeg", "image/png", "image/webp"];
const THEMES = ["minimal", "comfort", "industrial"];
const ASSET_TYPES = ["logo", "heroImage", "galleryImage", "beforeImage", "afterImage"];
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^\+?[0-9 ().-]{7,24}$/;
const HEX_RE = /^#[0-9a-fA-F]{6}$/;

const BLOCKED_DOMAINS = ["example.com", "localhost", "127.0.0.1", "0.0.0.0"];

export function validateDomain(domain) {
  if (!domain) return true;
  const d = String(domain).trim();
  if (!d || d.length > 253) return false;
  const re = /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}$/i;
  if (!re.test(d)) return false;
  return !BLOCKED_DOMAINS.some((b) => d.toLowerCase().endsWith(b));
}

export function hasPublicDomain(domain) {
  return typeof domain === "string" && domain.trim().length > 0 && validateDomain(domain);
}

function isObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function isString(value) {
  return typeof value === "string";
}

export function validateImageFile(file) {
  if (!file) return { ok: false, error: ERROR_MESSAGES.imageType };
  const type = String(file.type || "").toLowerCase();
  const name = String(file.name || "").toLowerCase();
  if (type === "image/svg+xml" || type === "image/gif" || /\.(svg|gif)$/.test(name)) {
    return { ok: false, error: ERROR_MESSAGES.imageSvgGif };
  }
  if (!ALLOWED_MIMES.includes(type)) {
    return { ok: false, error: ERROR_MESSAGES.imageType };
  }
  if (typeof file.size === "number" && file.size > MAX_IMAGE_BYTES) {
    return { ok: false, error: ERROR_MESSAGES.imageSize };
  }
  if (
    (typeof file.width === "number" && file.width > MAX_IMAGE_SIDE) ||
    (typeof file.height === "number" && file.height > MAX_IMAGE_SIDE)
  ) {
    return { ok: false, error: ERROR_MESSAGES.imageSide };
  }
  return { ok: true };
}

export function validateAltText(alt) {
  if (!isString(alt) || alt.trim().length === 0) return { ok: false, error: "Alt text is required" };
  if (alt.length > MAX_ALT_LENGTH) return { ok: false, error: ERROR_MESSAGES.altLong };
  return { ok: true };
}

export function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function escapeAttr(str) {
  return escapeHtml(str).replace(/\r/g, "&#13;").replace(/\n/g, "&#10;");
}

export function escapeXml(str) {
  return String(str ?? "")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function push(errors, condition, message) {
  if (condition) errors.push(message);
}

function validateGenerated(generated, errors) {
  if (!isObject(generated)) {
    errors.push("Generated content is missing");
    return;
  }
  const hero = generated.hero;
  const story = generated.story;
  if (!isObject(hero) || !["eyebrow", "headline", "subheadline"].every((k) => isString(hero[k]))) {
    errors.push("Generated hero content is invalid");
  }
  if (
    !isObject(story) ||
    !["problem", "recognition", "guide", "transformation", "pullQuote"].every((k) => isString(story[k]))
  ) {
    errors.push("Generated story content is invalid");
  }
  if (!isObject(generated.serviceDescriptions)) {
    errors.push("Generated service descriptions are invalid");
  }
  if (!Array.isArray(generated.faq)) {
    errors.push("Generated FAQ is invalid");
  }
}

export function validateProject(project, options = {}) {
  const allowIncomplete = options.allowIncomplete === true;
  const errors = [];
  if (!isObject(project)) return { ok: false, errors: ["Project must be an object"] };
  if (project.schemaVersion !== SCHEMA_VERSION) {
    errors.push(ERROR_MESSAGES.schemaVersion);
  }
  if (!isString(project.id) || !project.id.trim()) errors.push("Project id is required");
  if (!isString(project.createdAt)) errors.push("Creation date is required");
  if (!isString(project.updatedAt)) errors.push("Update date is required");

  const profile = project.profile;
  if (!isObject(profile)) {
    errors.push("Business profile is missing");
  } else if (allowIncomplete) {
    // Saved drafts may be incomplete or temporarily invalid while the operator types.
    if (!Array.isArray(profile.services)) errors.push("Services must be a list");
    if (!Array.isArray(profile.faq)) errors.push("FAQ must be a list");
  } else {
    const name = isString(profile.name) ? profile.name.trim() : "";
    if (!name) errors.push("Business name is required");
    push(errors, name.length > 80, "Business name exceeds 80 characters");
    if (!CATEGORIES.some((c) => c.id === profile.categoryId)) errors.push("Category is invalid");
    if (profile.tagline !== undefined) {
      push(errors, !isString(profile.tagline), "Tagline is invalid");
      push(errors, isString(profile.tagline) && profile.tagline.length > 120, "Tagline exceeds 120 characters");
    }
    if (profile.yearsInBusiness !== undefined && profile.yearsInBusiness !== null) {
      push(
        errors,
        !Number.isInteger(profile.yearsInBusiness) || profile.yearsInBusiness < 0 || profile.yearsInBusiness > 150,
        "Years in business must be a whole number from 0 to 150"
      );
    }
    if (profile.licenseNumber !== undefined) {
      push(errors, !isString(profile.licenseNumber), "License number is invalid");
      push(errors, isString(profile.licenseNumber) && profile.licenseNumber.length > 40, "License number exceeds 40 characters");
    }
    const phone = isString(profile.phone) ? profile.phone.trim() : "";
    if (!phone) errors.push("Phone number is required");
    else if (!PHONE_RE.test(phone)) errors.push("Enter a valid phone number");
    if (isString(profile.email) && profile.email.trim() && !EMAIL_RE.test(profile.email.trim())) {
      errors.push("Enter a valid email address");
    }
    if (profile.address !== undefined && !isString(profile.address)) errors.push("Address is invalid");
    if (profile.serviceArea !== undefined && !isString(profile.serviceArea)) errors.push("Service area is invalid");
    if (profile.hours !== undefined) {
      push(errors, !isString(profile.hours), "Hours are invalid");
      push(errors, isString(profile.hours) && profile.hours.length > 200, "Hours exceed 200 characters");
    }
    if (profile.domain !== undefined && profile.domain !== null) {
      if (!isString(profile.domain)) errors.push(ERROR_MESSAGES.domain);
      else if (profile.domain.trim() && !validateDomain(profile.domain)) errors.push(ERROR_MESSAGES.domain);
    }
    if (profile.philosophy !== undefined) {
      push(errors, !isString(profile.philosophy), "Philosophy is invalid");
      push(errors, isString(profile.philosophy) && profile.philosophy.length > 280, "Philosophy exceeds 280 characters");
    }
    if (profile.processNotes !== undefined) {
      push(errors, !isString(profile.processNotes), "Process notes are invalid");
      push(errors, isString(profile.processNotes) && profile.processNotes.length > 400, "Process notes exceed 400 characters");
    }
    if (!Array.isArray(profile.services)) {
      errors.push("Services must be a list");
    } else {
      profile.services.forEach((service, i) => {
        const n = i + 1;
        if (!isObject(service)) {
          errors.push(`Service ${n} is invalid`);
          return;
        }
        if (!isString(service.id) || !service.id) errors.push(`Service ${n} needs an id`);
        const title = isString(service.title) ? service.title.trim() : "";
        if (!title) errors.push(`Service ${n} title is required`);
        push(errors, title.length > 80, `Service ${n} title exceeds 80 characters`);
        if (service.description !== undefined) {
          push(errors, !isString(service.description), `Service ${n} description is invalid`);
          push(errors, isString(service.description) && service.description.length > 280, `Service ${n} description exceeds 280 characters`);
        }
        if (service.priceNote !== undefined) {
          push(errors, !isString(service.priceNote), `Service ${n} price note is invalid`);
          push(errors, isString(service.priceNote) && service.priceNote.length > 120, `Service ${n} price note exceeds 120 characters`);
        }
        if (service.order !== undefined && (typeof service.order !== "number" || !Number.isFinite(service.order))) {
          errors.push(`Service ${n} order is invalid`);
        }
      });
    }
    if (!Array.isArray(profile.faq)) {
      errors.push("FAQ must be a list");
    } else {
      push(errors, profile.faq.length > 8, "FAQ can have at most 8 entries");
      profile.faq.forEach((item, i) => {
        if (!isObject(item) || !isString(item.q) || !isString(item.a)) {
          errors.push(`FAQ ${i + 1} is invalid`);
          return;
        }
        if (!item.q.trim() || !item.a.trim()) {
          errors.push(`FAQ ${i + 1} needs both a question and an answer`);
        }
      });
    }
  }

  const theme = project.theme;
  if (!isObject(theme)) {
    errors.push("Theme is missing");
  } else {
    push(errors, !THEMES.includes(theme.base), "Theme base is invalid");
    if (theme.customColors !== undefined) {
      if (!isObject(theme.customColors)) {
        errors.push("Custom colors are invalid");
      } else {
        push(errors, !HEX_RE.test(String(theme.customColors.primary || "")), "Custom primary color must be a #rrggbb hex value");
        push(errors, !HEX_RE.test(String(theme.customColors.accent || "")), "Custom accent color must be a #rrggbb hex value");
      }
    }
  }

  if (!Array.isArray(project.assets)) {
    errors.push("Assets must be a list");
  } else {
    project.assets.forEach((asset, i) => {
      const n = i + 1;
      if (!isObject(asset)) {
        errors.push(`Image ${n} is invalid`);
        return;
      }
      if (!isString(asset.id) || !asset.id) errors.push(`Image ${n} needs an id`);
      push(errors, !ASSET_TYPES.includes(asset.type), `Image ${n} has an invalid type`);
      push(errors, !ALLOWED_MIMES.includes(asset.mime), `Image ${n} must be JPEG, PNG, or WebP`);
      if (!isString(asset.dataUrl) || !asset.dataUrl.startsWith(`data:${asset.mime};base64,`)) {
        errors.push(`Image ${n} data is invalid`);
      } else if (asset.dataUrl.length >= MAX_ASSET_DATA_URL) {
        errors.push(`Image ${n} exceeds the 2 MB data limit`);
      }
      if (!Number.isFinite(asset.width) || asset.width <= 0 || !Number.isFinite(asset.height) || asset.height <= 0) {
        errors.push(`Image ${n} dimensions are invalid`);
      }
      if (!isString(asset.alt)) errors.push(`Image ${n} alt text is required`);
      else if (asset.alt.length > MAX_ALT_LENGTH) errors.push(ERROR_MESSAGES.altLong);
      else if (!allowIncomplete && !asset.alt.trim()) errors.push(`Image ${n} alt text is required`);
    });
  }

  validateGenerated(project.generated, errors);

  if (!isObject(project.overrides)) {
    errors.push("Overrides must be an object");
  } else {
    Object.keys(project.overrides).forEach((path) => {
      if (!(path in OVERRIDE_LIMITS)) {
        errors.push(`Override path "${path}" is not allowed`);
        return;
      }
      const value = project.overrides[path];
      if (!isString(value)) errors.push(`Override "${path}" must be text`);
      else if (value.length > OVERRIDE_LIMITS[path]) errors.push(`Override "${path}" exceeds ${OVERRIDE_LIMITS[path]} characters`);
    });
  }

  return { ok: errors.length === 0, errors };
}
