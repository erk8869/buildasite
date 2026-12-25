import { escapeAttr, escapeHtml, hasPublicDomain } from "../business/validation.js";
import { getCategory } from "../business/categories.js";
import { buildStorySections, applyOverrides, phoneToTelHref } from "../engine/story-engine.js";
import { generateThemeCSS, resolveTheme } from "../engine/theme-engine.js";
import { renderSection as renderMinimal } from "../templates/minimal.js";
import { renderSection as renderComfort } from "../templates/comfort.js";
import { renderSection as renderIndustrial } from "../templates/industrial.js";

const TEMPLATES = {
  minimal: renderMinimal,
  comfort: renderComfort,
  industrial: renderIndustrial,
};

const FALLBACK_SITE_CSS = `
body{margin:0;font-family:system-ui,sans-serif;color:var(--color-text);background:var(--color-surface);line-height:1.6}
main,.hero,.site-footer{max-width:760px;margin:0 auto;padding:1.5rem}
.story-section{padding-block:4.5rem}
.reveal{opacity:1}
`;

async function loadBaseSiteCss() {
  const url = new URL("../styles/preview.css", import.meta.url);
  try {
    if (url.protocol === "file:") {
      const fs = await import("node:fs/promises");
      return await fs.readFile(url, "utf8");
    }
    if (typeof fetch === "function") {
      const response = await fetch(url);
      if (response.ok) return await response.text();
    }
  } catch {
    // Use the compact fallback below when CSS cannot be loaded.
  }
  return FALLBACK_SITE_CSS;
}

const BASE_SITE_CSS = await loadBaseSiteCss();

const PREFIXES = {
  logo: "logo",
  heroImage: "hero",
  galleryImage: "gallery",
  beforeImage: "before",
  afterImage: "after",
};

const EXTENSIONS = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export function getAssetFiles(project) {
  const assets = Array.isArray(project && project.assets) ? project.assets : [];
  const counters = {};
  return assets.map((asset) => {
    const prefix = PREFIXES[asset.type] || "asset";
    counters[prefix] = (counters[prefix] || 0) + 1;
    const ext = EXTENSIONS[asset.mime] || "bin";
    const filename = `${prefix}-${String(counters[prefix]).padStart(2, "0")}.${ext}`;
    return { path: `assets/${filename}`, mime: asset.mime, asset };
  });
}

function buildAssetLookup(project, inlineAssets) {
  const lookup = {};
  getAssetFiles(project).forEach((file) => {
    lookup[file.asset.id] = {
      src: inlineAssets ? file.asset.dataUrl : file.path,
      alt: file.asset.alt || "",
      width: file.asset.width,
      height: file.asset.height,
      type: file.asset.type,
    };
  });
  return lookup;
}

function oneLine(text) {
  return String(text || "").replace(/\s+/g, " ").trim();
}

function truncate(text, max) {
  if (text.length <= max) return text;
  return `${text.slice(0, max - 1).trimEnd()}…`;
}

function renderFooter(project) {
  const p = project.profile || {};
  const name = oneLine(p.name) || "Your business";
  const phone = oneLine(p.phone);
  const phoneHref = phoneToTelHref(phone);
  const address = typeof p.address === "string" ? p.address.trim() : "";
  const domain = hasPublicDomain(p.domain) ? p.domain.trim().toLowerCase() : "";
  return `<footer class="site-footer">
      <p class="footer-name">${escapeHtml(name)}</p>
      ${address ? `<p class="footer-address">${escapeHtml(address)}</p>` : ""}
      ${
        phone
          ? `<p class="footer-phone">${
              phoneHref
                ? `<a href="${escapeAttr(phoneHref)}" aria-label="Call ${escapeAttr(name)} at ${escapeAttr(phone)}">${escapeHtml(phone)}</a>`
                : escapeHtml(phone)
            }</p>`
          : ""
      }
      ${domain ? `<p class="footer-domain">${escapeHtml(domain)}</p>` : ""}
    </footer>`;
}

const SITE_SCRIPT = `(function () {
  var progress = document.getElementById("progress");
  var pill = document.getElementById("chapter-pill");
  var chapters = Array.prototype.slice.call(document.querySelectorAll("[data-chapter]"));
  var reveals = Array.prototype.slice.call(document.querySelectorAll(".reveal"));
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function setPill(text) {
    if (pill && text) pill.textContent = text;
  }

  function setProgress() {
    if (!progress) return;
    var doc = document.documentElement;
    var max = doc.scrollHeight - window.innerHeight;
    var y = window.pageYOffset || doc.scrollTop || 0;
    var ratio = max > 0 ? Math.min(1, Math.max(0, y / max)) : 0;
    progress.style.transform = "scaleX(" + ratio.toFixed(4) + ")";
  }

  if (reduce || !("IntersectionObserver" in window)) {
    reveals.forEach(function (el) {
      el.classList.add("revealed");
    });
  } else {
    var revealObserver = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("revealed");
            revealObserver.unobserve(entry.target);
          }
        });
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 }
    );
    reveals.forEach(function (el) {
      revealObserver.observe(el);
    });
  }

  if (chapters.length) {
    setPill(chapters[0].getAttribute("data-chapter"));
    if ("IntersectionObserver" in window) {
      var chapterObserver = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) {
              setPill(entry.target.getAttribute("data-chapter"));
            }
          });
        },
        { rootMargin: "-35% 0px -55% 0px", threshold: 0 }
      );
      chapters.forEach(function (el) {
        chapterObserver.observe(el);
      });
    }
  }

  function onScroll() {
    setProgress();
    if (chapters.length) {
      var y = window.pageYOffset || document.documentElement.scrollTop || 0;
      if (window.innerHeight + y >= document.documentElement.scrollHeight - 2) {
        setPill(chapters[chapters.length - 1].getAttribute("data-chapter"));
      }
    }
  }

  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll, { passive: true });
  onScroll();
})();`;

export function exportHTML(project, options = {}) {
  const inlineAssets = options.inlineAssets === true;
  const inlineCss = options.inlineCss === true;
  const resolved = resolveTheme(project.theme);
  const baseCss = `${generateThemeCSS(resolved)}\n\n${BASE_SITE_CSS}`;
  const sections = applyOverrides(buildStorySections(project), project.overrides);
  const template = TEMPLATES[resolved.base] || renderMinimal;
  const lookup = buildAssetLookup(project, inlineAssets);
  const rendered = sections.map((section) => template(section, resolved.tokens, lookup));
  const heroHtml = rendered[0] || "";
  const mainHtml = rendered.slice(1).join("\n");
  const footerHtml = renderFooter(project);

  const profile = project.profile || {};
  const category = getCategory(profile.categoryId);
  const name = oneLine(profile.name) || "Your business";
  const tagline = oneLine(profile.tagline);
  const title = `${name} — ${tagline || category.label}`;
  const description = truncate(
    tagline || oneLine(project.generated && project.generated.hero && project.generated.hero.subheadline) || `${name} — ${category.label}`,
    158
  );
  const themeColor = resolved.tokens["--color-surface"];
  const styleTag = inlineCss
    ? `<style>\n${baseCss}\n</style>`
    : `<link rel="stylesheet" href="styles.css">`;

  const html = `<!doctype html>
<html lang="en" data-theme="${escapeAttr(resolved.base)}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(title)}</title>
  <meta name="description" content="${escapeAttr(description)}">
  <meta name="theme-color" content="${escapeAttr(themeColor)}">
  ${styleTag}
  <noscript><style>.reveal{opacity:1 !important;transform:none !important;transition:none !important;}</style></noscript>
</head>
<body>
  <a class="skip-link" href="#main">Skip to content</a>
  <div class="progress" id="progress" aria-hidden="true"></div>
  <nav class="chapter-pill" aria-label="Story chapters"><span id="chapter-pill">${escapeHtml(sections[0].chapterLabel)}</span></nav>
  ${heroHtml}
  <main id="main">
${mainHtml}
  </main>
  ${footerHtml}
  <script>
${SITE_SCRIPT}
  </script>
</body>
</html>
`;

  return { html, css: baseCss };
}

export function getSiteBaseCss() {
  return BASE_SITE_CSS;
}
