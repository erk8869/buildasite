# Test Plan — Local Business Static Website Generator (V1)

This plan covers unit rules, the operator workflow, import/export round-trips, ZIP integrity, accessibility, reduced motion, theme switching, and offline install (PWA). All checks run against the static app served from the project root (no build step), plus Node-based module checks for pure logic.

## 0. Test Environment

- App served over local HTTP: `python3 -m http.server 3000` from the project root.
- Browser: current Chromium or Firefox with DevTools. Offline mode available.
- Local storage cleared before a fresh workflow test: `localStorage.removeItem("lbs-generator-v1")`.
- Node 24 can import the pure ES modules for engine checks when they are run from a copy of the project that has a `package.json` containing `{"type":"module"}` (the browser app itself needs no package.json or build step). `export/html-export.js` reads `styles/preview.css` from disk in Node and via `fetch` in the browser. In Node, load the vendored JSZip with `require("./vendor/jszip.min.js")` for its UMD side effect that defines `globalThis.JSZip`.

## 1. Unit Gates

### 1.1 Categories and archetypes

| Assertion | Expected |
|---|---|
| `CATEGORIES.length` | `13` |
| `CATEGORIES.map(c => c.id)` | exact SDD order, `plumber` first, `restaurant` last |
| `getArchetype("plumber").id` | `"protection"` |
| `getArchetype("cleaning").id` | `"relief"` |
| `getArchetype("auto-repair").id` | `"confidence"` |
| `getArchetype("personal-training").id` | `"aspiration"` |
| `getArchetype("restaurant").id` | `"experience"` |
| `ARCHETYPE_MAP["pest-control"]` | `"protection"` |
| `getPhraseBank("confidence")` | object with headline, story, quote, service, CTA arrays |
| `getArchetype("unknown").id` | falls back to `"protection"` |

### 1.2 Exact error messages

| Call | Exact message |
|---|---|
| `validateDomain("example.com")` | returns `false`; `validateProject` error: `Domain must be a valid public hostname (no example.com, localhost, or IP)` |
| `validateDomain("localhost")`, `"127.0.0.1"`, `"0.0.0.0"`, `"foo.example.com"`, `"https://shop.test"` | `false` |
| `validateDomain("")`, `undefined` | `true` (optional domain) |
| `validateDomain("riverbendplumbing.com")` | `true` |
| `validateImageFile({type:"image/jpeg", size: 11*1024*1024})` | `{ ok:false, error:"Image exceeds 10 MB limit" }` |
| `validateImageFile({type:"image/png", size: 100, width: 8001, height: 10})` | `{ ok:false, error:"Image side exceeds 8000 px" }` |
| `validateImageFile({type:"image/bmp", size: 100})` | `{ ok:false, error:"Only JPEG, PNG, WebP allowed" }` |
| `validateImageFile({type:"image/svg+xml", size: 100})` | `{ ok:false, error:"SVG and GIF are rejected" }` |
| `validateImageFile({type:"image/gif", size: 100})` | `{ ok:false, error:"SVG and GIF are rejected" }` |
| `validateAltText("a".repeat(201))` | `{ ok:false, error:"Alt text exceeds 200 characters" }` |
| `validateProject({...project, schemaVersion: 2}).errors` | includes `Schema version mismatch; expected 1` |
| `exportZIP(project)` with `window.JSZip` undefined | rejects with `JSZip library missing – ZIP export disabled` |
| `importJSON("not json")` / invalid project | throws `Project schema invalid – import aborted` (details list attached) |

Note the en dash (`–`, U+2013) in the JSZip and import messages.

### 1.3 Escaping

- `escapeHtml('<script>alert("x")</script>')` contains no raw `<`, `>`, or `"`. Output: `&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;`.
- `escapeAttr('a" onmouseover="x')` escapes the quote and cannot break out of a quoted attribute.
- `escapeXml("a & b <c>")` → `a &amp; b &lt;c&gt;`.
- Rendering a profile with `name: '<img src=x onerror=alert(1)>'` places only escaped text in `index.html`; no user-supplied element or handler appears.

### 1.4 Determinism and story structure

- Call `generateContent(profile, getArchetype(profile.categoryId))` twice for the same profile; both objects must be deep-equal.
- Change only the name or category and confirm at least one selected phrase may change while the API shape stays identical.
- `generated.hero` has `eyebrow`, `headline`, `subheadline`; `generated.story` has `problem`, `recognition`, `guide`, `transformation`, `pullQuote`.
- Story text uses second person (`you` / `your`) in all four beats.
- `Object.keys(generated.serviceDescriptions)` equals the service IDs, in the same order.
- `generated.faq.length <= 8`. Every generated question is derived only from supplied facts. When `philosophy` is supplied, `pullQuote` equals it.
- `buildStorySections(project)` returns 8 entries with types `hero, trust, services, story, proof, faq, contact, cta` and labels `I. Opening`, `II. Grounding`, `III. How We Help`, `IV. The Narrative`, `V. Practice & Proof`, `VI. Questions`, `VII. Reach Out`, `VIII. Next Step`.
- Trust facts appear only for supplied fields. No facts, badges, ratings, or seals are added when fields are absent.
- `applyOverrides(sections, {"hero.headline":"A new line"})` changes only the hero headline and does not mutate the input array.
- `applyOverride(project, "profile.name", "x")` throws `Override path "profile.name" is not allowed`.
- `applyOverride(project, "hero.headline", "")` removes the override and falls back to the generated line.

### 1.5 Theme engine

- `checkContrast("#000000", "#ffffff") === 21`; `checkContrast("#777777", "#777777") === 1`.
- `resolveTheme({base:"minimal"}).tokens["--color-accent"] === "#0d6efd"`.
- `resolveTheme({base:"comfort"}).tokens["--radius"] === "12px"`.
- `resolveTheme({base:"industrial"}).tokens["--shadow"] === "0 0 0 1px rgba(255,255,255,0.05)"`.
- Custom primary `#777777` on minimal: `checkContrast("#777777", "#ffffff")` is below 4.5 → `resolved.tokens["--color-primary"] === "#1a1a1a"`; `resolved.rejected` contains `Custom primary color does not meet 4.5:1 contrast against the surface (4.48:1)`.
- Custom colors `{ primary:"#0b3d2e", accent:"#8a2f12" }` on minimal: both pass → both appear in tokens; `generateThemeCSS(resolved)` contains `--color-primary: #0b3d2e;` and `--color-accent: #8a2f12;`.
- `generateThemeCSS(resolved)` always contains all 9 base tokens plus derived semantic tokens, with no network `url(...)` and no `@import`.
- Derived tokens ensure body text, headings, labels, links, and buttons use pairs with contrast ≥ 4.5:1. Check every theme with base tokens and with passing custom colors.

### 1.6 Image pipeline (browser)

- Create a 4000×3000 PNG in a canvas, convert it to a `File`, upload as gallery image:
  - accepted;
  - `asset.width === 1600`, `asset.height === 1200`;
  - `asset.dataUrl.length < 2 * 1024 * 1024`;
  - `asset.mime === "image/jpeg"` (non-logo PNG is matted and encoded as JPEG).
- Create a transparent 800×800 PNG logo:
  - `asset.mime === "image/png"`;
  - `asset.dataUrl.startsWith("data:image/png;base64,")`;
  - alpha stays transparent (test corner pixel after decoding).
- File with type `image/svg+xml` or `image/gif`: rejected with `SVG and GIF are rejected`; no asset is added.
- File with type `text/plain`: rejected with `Only JPEG, PNG, WebP allowed`.
- File with size 10 MB + 1 byte: rejected with `Image exceeds 10 MB limit`.
- A PNG/JPEG whose natural width or height is 8001 px: rejected with `Image side exceeds 8000 px`.
- Clearing an alt field then generating: modal lists `Alt text is required for every image`.
- Hero and logo slots keep only one asset each; gallery and before/after lists keep all uploads in upload order.

### 1.7 Color picker (browser)

- Upload a photo with a clear red/orange area and a blue area; click its chip in Design → Colour.
- A 5×5 sample is read via `getImageData`; result is two valid `#rrggbb` values.
- Contrast badges show `Contrast X.XX:1 · Pass/Fail` live while dragging the color input.
- With comfort theme (default accent fails 4.5:1), changing only primary does not write `customColors` until accent also passes; the status shows the exact failing accent message.
- When both pass, `theme.customColors` is written, preview CSS updates, and the status reads `Custom colors applied. Both meet the 4.5:1 contrast rule.`
- `Use base theme colors` removes `customColors`; preview returns to base tokens.
- Theme switch while custom colors exist keeps `customColors`; any custom color failing against the new surface is rejected and reported, and the base token is used for it.

## 2. Operator Workflow Gate

Target: empty form → ZIP download in under 30 seconds on a mid-range laptop (no photo uploads required).

1. Open `index.html` via the local server. Header shows `Ready`, preview shows the empty state with chapters I–VIII, Export buttons are disabled.
2. Enter:
   - Name: `Riverbend Plumbing`
   - Category: `Plumber`
   - Phone: `(512) 555-0134`
   - Email: `hello@riverbendplumbing.example` (replaced with a real-looking email such as `hello@riverbendplumbing.com` for export tests)
   - Service area: `North Austin`
   - Years: `12`
   - License: `TX-MP-90412`
   - Hours: `Mon–Fri, 8am–6pm`
   - Address: `1400 River Road, Austin, TX 78701`
   - Philosophy: `Peace of mind is not a luxury. It is the point.`
   - Process notes: `We listen first. Then we explain the options before any work begins.`
3. Add services in this order: `Emergency leak repair`, `Water heater service`, `Fixture installation`; price notes `From $120`, `Free estimate`, leave blank.
4. Add FAQ: `Do you offer weekend appointments?` / `Weekend visits are available by phone request.`
5. Click **Generate preview**. Assert:
   - preview iframe appears; 8 `[data-section]` blocks exist in order;
   - `#chapter-pill` starts at `I. Opening`; scrolling changes it through later chapters;
   - hero CTA uses `tel:5125550134`;
   - services show `01`, `02`, `03` in entered order;
   - trust ledger lists Years 12, License, Hours, Service area, Address only;
   - FAQ includes the supplied item and fact-derived items;
   - footer shows the name, address, and phone; no fabricated reviews/ratings/seals.
6. Time from step 1 click to final ZIP download is below 30 s.
7. Status text switches `Unsaved changes` → `Saved HH:MM` within ~500 ms after each pause.

## 3. Autosave, Import/Export Gate

### 3.1 Autosave

- After any edit, `localStorage.getItem("lbs-generator-v1")` is unchanged before 500 ms and updated after ~500 ms.
- Reload the page: form fields, services, FAQ, theme, overrides, and assets are restored. Status shows `Draft restored`; unsaved indicator is not shown.
- Before first generation, typing a draft and waiting 500 ms then reloading restores the form and keeps the preview in the empty state. Drafts with partial rows or temporarily invalid optional fields (for example an unanswered FAQ item, invalid email, or `example.com` domain) are restored as typed; **Generate preview** is still strict and lists every issue in the validation modal.

### 3.2 JSON round-trip

1. Generate, add 2+ photos, set a valid custom palette, add overrides for `hero.headline` and `story.pullQuote`, pick theme `comfort`.
2. Click **Export JSON** → `riverbend-plumbing-project.json` downloads.
3. Clear storage with **New → Start new**.
4. Click **Import JSON**, choose the exported file. Assert:
   - all profile fields, services order/ids, FAQ, theme base, `customColors`, assets (id, type, alt, width, height, mime, dataUrl), generated content, overrides are deep-equal to the exported project;
   - preview and form match pre-clear state;
   - Export ZIP from the imported project yields identical `index.html` and `styles.css` strings as the original project (compare both via `exportHTML` or unzip and diff).
5. Import invalid JSON, schemaVersion 2, an asset with 201-character alt, and a project with `overrides: {"profile.name": "x"}`. Each must show `Project schema invalid – import aborted` with details, and the current project must stay unchanged (atomic rejection).

### 3.3 Theme switch

- Switching base theme regenerates CSS tokens: minimal (`--color-surface: #ffffff`, radius `4px`), comfort (`#fdf6f0`, radius `12px`), industrial (`#1e1e1e`, radius `0`).
- With custom colors passing against the active surface, tokens and exported `styles.css` use the custom primary/accent.
- Switching from a light theme with dark custom primary to industrial rejects the dark primary (contrast against `#1e1e1e` < 4.5) and keeps `#111111`; the editor shows the rejection message.
- Preview updates within ~140 ms debounce; editor card `is-active` and radio selection match.

## 4. ZIP Integrity Gate

1. Generate a valid project **without** a domain. Download ZIP.
2. Unzip to a clean folder. Assert the file list is exactly:
   - `index.html`
   - `styles.css`
   - `assets/...` for every project asset (e.g. `hero-01.jpg`, `gallery-01.jpg`, `logo-01.png`, `before-01.jpg`, `after-01.jpg`)
   - no `robots.txt`, no `sitemap.xml`, no extra files or folder records. Asset entries use `createFolders: false`, so the ZIP has no explicit `assets/` directory entry; extraction creates the folder from the file paths.
3. `index.html` references only relative `styles.css` and `assets/...`; no `http://`, `https://`, `//cdn`, `@import`, or remote font/script. `tel:` and `mailto:` links are allowed. Inline script is fixed (no project data interpolated into script).
4. Set domain to `example.com` and try to generate/export: blocked by validation with the exact domain message; no ZIP with robots/sitemap.
5. Set domain to `riverbendplumbing.com`, generate, download ZIP. File list adds `robots.txt` and `sitemap.xml`.
   - `robots.txt` contains `Sitemap: https://riverbendplumbing.com/sitemap.xml`.
   - `sitemap.xml` parses as XML and contains `<loc>https://riverbendplumbing.com/</loc>`.
6. Open unzipped `index.html` from `file://` with DevTools Network throttled to Offline:
   - page renders fully with styles, images, themes;
   - Network panel shows zero external requests and zero failed requests;
   - chapter pill updates on scroll; progress bar scales; FAQ details open; `tel:`/`mailto:` links are present.
7. Disable JSZip by serving a page where `window.JSZip` is `undefined` (or remove the vendor script temporarily in DevTools):
   - Download ZIP button is disabled with title/message `JSZip library missing – ZIP export disabled`;
   - Export JSON, import, preview, autosave, theme switches still work.

## 5. Accessibility Gate (WCAG 2.1 AA)

Run axe-core on the generated page (served or `file://`) for each base theme and one passing custom palette.

- Zero critical or serious violations.
- Landmarks present: banner (`header`), main, contentinfo (`footer`), navigation (`nav.chapter-pill`).
- Exactly one `h1`; heading levels do not skip.
- All images have non-empty `alt` (or are intentionally empty thumbnails only in app UI, not generated page content).
- Native `details` / `summary` keyboard operable with Space/Enter.
- Contrast checks: body text, headings, eyebrow/labels, muted captions, links, button labels, footer, before/after tags, and text inside surface-alt panels all ≥ 4.5:1.
- Visible focus indicator on links, buttons, and summaries.
- App checks:
  - Modal opens with focus inside, traps Tab/Shift+Tab, Escape closes, focus returns to the trigger.
  - Tabs support Left/Right/Home/End and expose `aria-selected`, `aria-controls`, `role="tabpanel"`.
  - `#status-live` announces generate, regenerate, export, import, reset, and errors.
  - Every form control has a programmatic label; upload inputs are wrapped in focusable labels.
- Reduced motion: emulate `prefers-reduced-motion: reduce` reloading the generated preview. All `.reveal` elements are visible (`opacity: 1`, `transform: none`), transition duration is `0s`/`0.001ms`, `scroll-behavior: auto`, and no reveal animations fire. App UI transitions are also neutralized.

## 6. Security & Static Checks

- `rg -n "eval\\(|new Function|innerHTML\\s*=\\s*[^\"'\`]" js business engine templates export ui` returns no hits with untrusted data. (Static templates in `ui/forms.js` and `ui/editor.js` contain only fixed markup.)
- No inline `on*=` attributes in `index.html` or generated HTML (outside fixed `<script>` logic).
- No `http://` or `https://` resource loads in `index.html`, `styles/*.css`, `js/*.js`, `ui/*.js` except XML namespace strings in `sitemap.xml` and documentation URLs; app fetch is limited to local `styles/preview.css`.
- `vendor/jszip.min.js` SHA-256 matches `vendor/README.md`; file is unmodified.
- Run `rg -n "TODO|FIXME"` → no hits.

## 7. Offline Install Gate (PWA)

1. Serve over HTTPS or localhost (127.0.0.1). Open the app online once and wait for the page to finish loading.
2. Manifest: `link[rel="manifest"]` exists; `manifest.webmanifest` returns 200 with `application/manifest+json`; `display` is `standalone`; `start_url` and `scope` are `./`; 192 px, 512 px, and maskable 512 px icons all return 200 `image/png` with the stated dimensions; `icons/apple-touch-icon.png` is 180×180; `theme-color` matches `theme_color`.
3. Installability: Chromium DevTools → Application → Manifest shows no manifest errors or installability errors. Via CDP, `Page.getAppManifest` returns `errors: []` and `Page.getInstallabilityErrors` returns `installabilityErrors: []`.
4. Install button (Android Chrome): when Chrome fires `beforeinstallprompt`, the header shows `#btn-install` ("Install app") without causing horizontal overflow at 360–1440 px. Clicking it opens the install prompt and then hides the button. The button stays hidden on browsers that do not fire the event (for example iOS Safari).
5. Service worker: `navigator.serviceWorker.ready` resolves; active script is `sw.js` at the app root; scope is the app root; `navigator.serviceWorker.controller` is set; `caches.open("local-edition-shell-v4")` contains every path in `PRECACHE_PATHS` (30 entries at V1), and older `local-edition-shell-*` caches are gone.
6. Offline reopen: set the network to Offline and navigate to the start URL `/` (or close and reopen the installed app). The app opens from cache with no page errors; `JSZip` is available; no request reaches the server while offline.
7. Offline workflow: fill the form and Generate preview. Assert 8 sections and full preview CSS: `nav.chapter-pill` is `position: fixed`, `.progress` is fixed with height 2 px, `main` has max-width 760 px. Switch to the industrial theme and confirm tokens change. Export ZIP and confirm a valid `PK` archive with `index.html` and `styles.css`; Export JSON is enabled.
8. Offline reload: reload while still offline. The draft restores (`Draft restored`), the preview rebuilds with the chosen theme, and all 8 sections render.
9. A request to a non-precached URL while offline fails. Back online, reloading works normally.
10. Real phone check (not replaceable by desktop emulation): on Android Chrome tap **Install app** (or menu → Install app / Add to Home screen); on iOS Safari use **Share → Add to Home Screen**. Open once online, enable airplane mode, then reopen from the home screen icon. The app must open offline.
11. Maintenance: after editing any precached file, bump `CACHE_NAME` in `sw.js`; after adding an app file, add it to `PRECACHE_PATHS`.

## 8. V1 Ship Checklist

- [ ] Unit gates 1.1–1.7 pass.
- [ ] Workflow gate passes under 30 seconds.
- [ ] Autosave, JSON round-trip, atomic import, and theme switch pass.
- [ ] ZIP file list, domain guard, offline zero-request check, and missing-JSZip fallback pass.
- [ ] axe-core: zero critical/serious across all three themes; reduced motion passes.
- [ ] Offline install gate passes in Chromium (manifest, installability, service worker, offline reload, preview, ZIP, draft restore).
- [ ] Real phone install checked in airplane mode.
- [ ] Docs and vendor notice match the shipped files.
