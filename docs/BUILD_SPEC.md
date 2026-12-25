# Build Spec — Local Business Static Website Generator (V1)

Schema version: `site-project-v1` (`schemaVersion: 1`).  
Constraint: vanilla HTML, CSS, and JavaScript only. No backend, no build step, no CDN, no remote fonts, no analytics, no external API calls. JSZip 3.10.1 is vendored unmodified at `vendor/jszip.min.js`.

## Milestone 1 — Scaffold & State

- [x] Create the directory tree from SDD §2: `styles/`, `js/`, `business/`, `engine/`, `templates/`, `export/`, `ui/`, `vendor/`, `docs/`, `assets/`.
- [x] `index.html`: loads `styles/app.css` and `styles/themes.css`; contains `#app`, `#forms-root`, `#editor-root`, `#preview-root`, `#status-live`. No inline scripts or inline event handlers. JSZip classic script precedes `<script type="module" src="js/app.js">`.
- [x] `js/state.js`: `state`, `getProject`, `setProject`, `updateProject`, `subscribe`.
- [x] `business/categories.js`: 13 categories with the exact IDs, labels, and archetypes from SDD §4.2.
- [x] `engine/project-engine.js`: `createEmptyProject()`, `generateProject(profile, theme, assets)`, `refreshProject(project, patch)`, `applyOverride(project, path, value)`.
- [x] `generated.hero`, `generated.story`, `generated.serviceDescriptions`, and `generated.faq` exist in every project, including empty projects.
- [x] Empty project: `schemaVersion: 1`, UUID `id`, ISO `createdAt` / `updatedAt`, empty profile (default category `plumber`), theme `{ base: "minimal" }`, empty assets, empty overrides.

**Gate 1:** `createEmptyProject()` returns an object with `schemaVersion === 1`, a UUID v4 `id`, ISO timestamps, and the required keys.

## Milestone 2 — Forms & Validation

- [x] `business/validation.js`: `validateProject`, `validateDomain`, `validateImageFile`, `validateAltText`, `escapeHtml`, `escapeAttr`, `escapeXml`, exact error message constants.
- [x] `business/validation.js`: domain validator matches SDD §4.5 and blocks `example.com`, `localhost`, `127.0.0.1`, and `0.0.0.0` (including subdomains of blocked values).
- [x] `ui/forms.js`: `initForms(root)`, `getFormData()`, `getAssets()`; business facts, services/menu/pricing rows, FAQ rows (max 8), image uploaders, alt text fields.
- [x] `ui/modal.js`: `showModal({ title, body, actions })`; focus is moved into the dialog, Tab is trapped, Escape and backdrop close it, and focus returns to the trigger.
- [x] Exact messages implemented: domain, 10 MB image limit, 8000 px side limit, JPEG/PNG/WebP only, SVG/GIF rejected, alt text over 200 characters, schema version mismatch, JSZip missing, import aborted.
- [x] Services keep entered order (`01`, `02`, …). Empty optional fields are omitted from the profile.

**Gate 2:** `validateDomain("example.com") === false`; invalid domain produces the exact domain message; `validateImageFile` produces the exact size, side, type, and SVG/GIF messages; alt text over 200 characters produces the exact alt message.

## Milestone 3 — Image Pipeline

- [x] Accept only `image/jpeg`, `image/png`, `image/webp`; reject SVG, GIF, files over 10 MB, and sides over 8000 px after decode.
- [x] Canvas resize to a maximum dimension of 1600 px, aspect preserved.
- [x] JPEG/WebP quality 0.82. PNG kept only for logos (transparency preserved); other PNG input is encoded as JPEG with a white matte.
- [x] Iterative quality/size reduction until the data URL is under 2 MB. If it still fails, the file is rejected.
- [x] Each asset stores: `id`, `type`, `dataUrl`, `alt`, `width`, `height`, `mime`. Types: `logo`, `heroImage`, `galleryImage`, `beforeImage`, `afterImage`.
- [x] Alt text defaults from the asset label and can be edited; blank alt text blocks generation with `"Alt text is required for every image"` via validation.

**Gate 3:** A 12 MP PNG passed through the uploader produces a data URL under 2 MB; a transparent PNG logo keeps `image/png` and alpha transparency; oversized/typed-invalid files are rejected with exact messages.

## Milestone 4 — Content & Story Engines

- [x] `business/archetypes.js`: `ARCHETYPE_MAP` (13 categories → 5 archetypes), `getArchetype`, `getPhraseBank`, `getNeedPhrase`.
- [x] `engine/content-engine.js`: `generateContent(profile, archetype)`; deterministic hash-based phrase selection from local banks only.
- [x] Visitor-centered hero; second-person story progression Problem → Recognition → Guide → Transformation; philosophy used as pull-quote when supplied.
- [x] Service descriptions use the operator's text when given, otherwise an archetype-tailored generated line.
- [x] FAQ merges supplied items first, then only fact-derived questions (services, years, license, hours, service area, contact, first step); max 8; no invented prices, reviews, ratings, or advice.
- [x] `engine/story-engine.js`: `buildStorySections(project)` returns the fixed 8 sections; `applyOverrides(sections, overrides)` clones and applies allowlisted fields.
- [x] Allowlist: `hero.eyebrow`, `hero.headline`, `hero.subheadline`, `story.problem`, `story.recognition`, `story.guide`, `story.transformation`, `story.pullQuote`.
- [x] Trust ledger never invents badges, ratings, or seals. Proof never fabricates reviews, testimonials, client counts, or guarantees. Before/after pairs are explicitly captioned “Before” and “After”.

**Gate 4:** Given a fixed profile and archetype, repeated `generateContent` calls return deep-equal output. `buildStorySections` always returns 8 sections in chapter order `I. Opening` → `VIII. Next Step`.

## Milestone 5 — Theme Engine + Color Picker

- [x] `engine/theme-engine.js`: `THEME_PRESETS` for `minimal`, `comfort`, `industrial` with the exact SDD token values.
- [x] `resolveTheme(theme)` returns `{ base, label, scheme, tokens, checks, rejected, appliedCustomColors, hasCustomColors }`.
- [x] Custom `primary` and `accent` override `--color-primary` / `--color-accent` only when each reaches WCAG contrast ≥ 4.5:1 against the base `--color-surface`. Failing colors are rejected with a message and keep the base token.
- [x] Derived semantic tokens (`--color-heading`, `--color-subtle`, `--color-link`, `--color-action-bg`, `--color-action-text`, `--color-accent-action-bg`, `--color-accent-action-text`, `--color-accent-ink`, `--color-on-surface-alt`) guarantee readable text on surface and surface-alt.
- [x] `checkContrast(fg, bg)` returns the WCAG ratio (21 for black on white, 1 for identical colors).
- [x] `generateThemeCSS(resolved)` emits a `:root` block with all resolved tokens plus `color-scheme`.
- [x] `extractColorsFromImage(dataUrl)` draws the photo to a 100×100 canvas, samples a 5×5 grid of pixels with `getImageData`, runs k-means (k=2), and returns `{ primary, accent }` hex colors.
- [x] `ui/editor.js`: theme picker, photo thumbnail picker, `<input type="color">` + hex fields, live contrast badges, rejection messages, clear/revert actions.
- [x] Custom colors are saved only when both candidates pass; extraction fills the candidates and applies automatically when both pass, otherwise the operator refines them.

**Gate 5:** A custom primary failing 4.5:1 is rejected with `"Custom primary color does not meet 4.5:1 contrast against the surface (x.xx:1)"`; custom values meeting 4.5:1 appear in resolved tokens and generated CSS.

## Milestone 6 — Preview Renderer

- [x] `templates/minimal.js`, `templates/comfort.js`, `templates/industrial.js`: each exports `renderSection(section, themeTokens, assets)` and returns a pure HTML string with all user text escaped.
- [x] `export/html-export.js`: `exportHTML(project, options?)` returns `{ html, css }`; default HTML uses `<link rel="stylesheet" href="styles.css">`; preview options inline CSS and asset data URLs.
- [x] `ui/preview.js`: `renderPreview(project)`, `updatePreview(project)`, `showPreviewEmpty()`; renders inside a sandboxed iframe in `#preview-root`; empty state lists the 8 chapters.
- [x] `styles/preview.css`: max-width 760 px column, `padding-block: 4.5rem` sections, fixed 2 px `#progress` hairline with `scaleX`, floating chapter pill, desktop `main::before` thread line (1 px, opacity 0.15), reveal classes driven by IntersectionObserver, offline system fonts.
- [x] Chapter pill updates via IntersectionObserver with a bottom-of-page fallback. Reveals use IntersectionObserver and are disabled under `prefers-reduced-motion`.
- [x] 8-section sequence: Hero/Opening, Trust/Grounding, Services/How We Help, Story/Narrative, Proof/Practice & Proof, FAQ/Questions, Contact/Reach Out, CTA/Next Step. Footer is rendered by `html-export.js`.
- [x] Landmarks: `<header>`, `<main>`, `<footer>`, `<nav>`; skip link; native `<details>/<summary>`; no embedded maps or widgets.

**Gate 6:** Preview contains all 8 `[data-section]` blocks and 8 `[data-chapter]` labels; pill text starts at `I. Opening`; reduced-motion emulation leaves reveals visible with no transition durations; all interactive text tokens pass 4.5:1.

## Milestone 7 — Export Path

- [x] `export/html-export.js`: `getAssetFiles(project)` maps assets to deterministic relative paths under `assets/` (`logo-01`, `hero-01`, `gallery-01`, `before-01`, `after-01`).
- [x] `export/zip-export.js`: `exportZIP(project)` uses `window.JSZip`; adds `index.html`, `styles.css`, every `assets/...` file from base64; adds `robots.txt` and `sitemap.xml` only when a non-empty domain passes `validateDomain`.
- [x] ZIP MIME: `application/zip`; DEFLATE level 6.
- [x] `robots.txt` includes `Sitemap: https://<domain>/sitemap.xml`; `sitemap.xml` uses `escapeXml`, `<loc>https://<domain>/</loc>`, and `lastmod` from the project timestamp.
- [x] Generated `index.html` has no external stylesheets, fonts, scripts, images, or API calls. All asset URLs are relative `assets/...` paths.
- [x] Missing JSZip: `exportZIP` throws `"JSZip library missing – ZIP export disabled"`; app disables only the ZIP button and shows the message.
- [x] `export/project-export.js`: `serializeProject(project)` pretty JSON; `deserializeProject(json)` validates and returns the project or throws `"Project schema invalid – import aborted"` with `.details`.

**Gate 7:** ZIP lists exactly `index.html`, `styles.css`, referenced `assets/*`, and (only with a valid public domain) `robots.txt` + `sitemap.xml`. `example.com` never emits robots/sitemap. Extracted site opens from `file://` and makes zero network requests.

## Milestone 8 — Persistence & Polish

- [x] `js/storage.js`: key `lbs-generator-v1`; `loadFromStorage`, `saveToStorage`, `scheduleAutosave` (500 ms debounce), `flushAutosave`, `clearStorage`, `exportJSON`, `importJSON`.
- [x] `js/app.js`: `initApp()`; bootstraps forms, editor, preview, tabs, autosave, import/export, new-project confirmation, ARIA live announcements, toasts, unsaved/saved/error indicator.
- [x] Autosave runs 500 ms after every mutation; best-effort `beforeunload` flush. Storage failures keep dirty state, show `Autosave failed`, and point to Export JSON.
- [x] Import is atomic: JSON parse → strict `validateProject` → replace whole project, or reject with the existing project untouched.
- [x] ARIA: tablist with arrow/Home/End support, modal focus trap and restore, `role="status"` live region `#status-live`, visible focus rings, reduced-motion fallbacks.
- [x] Workspace edge cases: incomplete drafts before first generation; live refresh after first generation; export buttons disabled while invalid; colour candidates kept separate from applied colours until both pass.

**Gate 8:** Generate → edit overrides → change theme/colors → Export JSON → import → Export ZIP gives byte-identical `index.html` and `styles.css` from the imported project.

## Milestone 9 — Offline Install (PWA)

- [x] `manifest.webmanifest`: name, short name, description, `id`/`start_url`/`scope` `./`, standalone display, colors `#f4f1ea`, and 192 px, 512 px, and maskable 512 px icons.
- [x] `icons/icon-192.png`, `icons/icon-512.png`, `icons/icon-maskable-512.png`, and `icons/apple-touch-icon.png` (180 px).
- [x] `index.html`: manifest link, icon links, Apple touch icon, and mobile web-app meta tags.
- [x] `sw.js`: precaches the full app shell (HTML, CSS, JS modules, manifest, icons, JSZip) under `local-edition-shell-v4`; network-first navigation with cached `index.html` fallback; cache-first same-origin assets; old shell caches removed on activate.
- [x] `js/app.js`: registers `sw.js` on load with scope at the app root; registration failure only logs a warning and does not stop the app.
- [x] Android install button: a top-level `beforeinstallprompt` listener shows `#btn-install` ("Install app") in the header when Chrome offers installation. Clicking it opens the native install prompt, then hides the button. `appinstalled` hides it and announces success.
- [x] After the first online load, the app opens offline at its start URL, generates previews, switches themes, exports ZIP/JSON, and restores drafts.
- [x] Maintenance rule: bump `CACHE_NAME` in `sw.js` whenever a precached file changes, and add any new app file to `PRECACHE_PATHS`.

**Gate 9:** Chromium reports no manifest or installability errors; `#btn-install` appears when `beforeinstallprompt` fires; with the network offline, reopening the start URL loads the app from cache, generates a full preview, exports a valid ZIP, and restores the saved draft.

## Definition of Done

- All files from SDD §2 exist with the specified exports, plus `manifest.webmanifest`, `sw.js`, and `icons/` for offline install.
- All 9 gates pass, plus the acceptance tests in `docs/TEST_PLAN.md`.
- No TODOs, no inline event handlers, no `eval`, no external requests, no untrusted `innerHTML`.
- `vendor/jszip.min.js` is unmodified and documented in `vendor/README.md`.
