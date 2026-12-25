import { CATEGORIES } from "../business/categories.js";
import { validateImageFile } from "../business/validation.js";

const MAX_DIMENSION = 1600;
const IMAGE_QUALITY = 0.82;
const SINGLE_TYPES = new Set(["logo", "heroImage"]);

let formRoot = null;
let handlersRef = {};
let assets = [];
let pendingUploads = 0;
let generateLabel = "Generate preview";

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

function newId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") return crypto.randomUUID();
  return "id-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 10);
}

const STATIC_FORM = `
<form id="project-form" class="project-form" novalidate>
  <div class="form-intro">
    <p class="overline">Content</p>
    <h1 class="form-heading">Tell the local story.</h1>
    <p class="form-sub">Start with the facts. You can edit the words and look of the site at any time.</p>
  </div>

  <section class="form-card" aria-labelledby="biz-title">
    <div class="form-card-head">
      <span class="form-step" aria-hidden="true">01</span>
      <div>
        <h2 id="biz-title">Business facts</h2>
        <p>Only what you enter here goes on the site. We never invent ratings or badges.</p>
      </div>
    </div>
    <div class="field-grid">
      <div class="field">
        <label for="f-name">Business name <span class="req" aria-hidden="true">*</span></label>
        <input id="f-name" name="name" type="text" maxlength="80" required autocomplete="organization" placeholder="e.g. Riverbend Plumbing">
      </div>
      <div class="field">
        <label for="f-category">Category <span class="req" aria-hidden="true">*</span></label>
        <select id="f-category" name="categoryId" required></select>
      </div>
      <div class="field">
        <label for="f-phone">Phone <span class="req" aria-hidden="true">*</span></label>
        <input id="f-phone" name="phone" type="tel" maxlength="24" required autocomplete="tel" placeholder="e.g. (512) 555-0134">
      </div>
      <div class="field">
        <label for="f-email">Email <span class="optional">Optional</span></label>
        <input id="f-email" name="email" type="email" maxlength="254" autocomplete="email" placeholder="hello@yourbusiness.com">
      </div>
      <div class="field field-full">
        <label for="f-tagline">Tagline <span class="optional">Optional</span></label>
        <input id="f-tagline" name="tagline" type="text" maxlength="120" placeholder="One short line about what you do">
      </div>
      <div class="field">
        <label for="f-area">Service area <span class="optional">Optional</span></label>
        <input id="f-area" name="serviceArea" type="text" maxlength="120" placeholder="e.g. North Austin and Cedar Park">
      </div>
      <div class="field">
        <label for="f-address">Address <span class="optional">Optional</span></label>
        <input id="f-address" name="address" type="text" maxlength="200" autocomplete="street-address" placeholder="Street, city, state">
      </div>
      <div class="field">
        <label for="f-years">Years in business <span class="optional">Optional</span></label>
        <input id="f-years" name="yearsInBusiness" type="number" min="0" max="150" step="1" inputmode="numeric" placeholder="e.g. 12">
      </div>
      <div class="field">
        <label for="f-license">License number <span class="optional">Optional</span></label>
        <input id="f-license" name="licenseNumber" type="text" maxlength="40" placeholder="e.g. TX-MC-90412">
      </div>
      <div class="field field-full">
        <label for="f-hours">Hours <span class="optional">Optional</span></label>
        <textarea id="f-hours" name="hours" rows="2" maxlength="200" placeholder="e.g. Mon–Fri, 8am–6pm · Sat, 9am–1pm"></textarea>
      </div>
      <div class="field field-full">
        <label for="f-domain">Public domain <span class="optional">Optional</span></label>
        <input id="f-domain" name="domain" type="text" maxlength="253" inputmode="url" spellcheck="false" placeholder="yourbusiness.com" aria-describedby="f-domain-hint">
        <p class="hint" id="f-domain-hint">No https:// needed. When valid, the export adds robots.txt and sitemap.xml.</p>
      </div>
      <div class="field field-full">
        <label for="f-philosophy">Philosophy <span class="optional">Optional</span></label>
        <textarea id="f-philosophy" name="philosophy" rows="3" maxlength="280" placeholder="A sentence about how you work. It becomes the pull-quote in the story."></textarea>
      </div>
      <div class="field field-full">
        <label for="f-process">Process notes <span class="optional">Optional</span></label>
        <textarea id="f-process" name="processNotes" rows="3" maxlength="400" placeholder="How you work, step by step. Shown in the Proof section."></textarea>
      </div>
    </div>
  </section>

  <section class="form-card" aria-labelledby="services-title">
    <div class="form-card-head">
      <span class="form-step" aria-hidden="true">02</span>
      <div>
        <h2 id="services-title">Services, menu &amp; pricing</h2>
        <p>Each item becomes a numbered chapter, in the order shown here.</p>
      </div>
    </div>
    <p class="empty-inline" id="services-empty">No services yet. Add the work you offer, in the order you want it told.</p>
    <div class="repeat-list" id="services-list"></div>
    <button type="button" class="btn btn-soft btn-add" id="btn-add-service">+ Add service or menu item</button>
  </section>

  <section class="form-card" aria-labelledby="photos-title">
    <div class="form-card-head">
      <span class="form-step" aria-hidden="true">03</span>
      <div>
        <h2 id="photos-title">Photos</h2>
        <p>JPEG, PNG or WebP. Up to 10 MB each. Images are resized in your browser to 1600 px and kept inside this project.</p>
      </div>
    </div>
    <div class="uploader-grid">
      <div class="uploader">
        <div class="uploader-head">
          <div><h3>Logo</h3><p class="hint">PNG keeps transparency.</p></div>
          <label class="btn btn-soft btn-small upload-btn">Choose logo
            <input class="sr-only upload-input" id="upload-logo" type="file" accept="image/jpeg,image/png,image/webp" data-asset-type="logo">
          </label>
        </div>
        <div class="asset-list" id="assets-logo" data-kind="logo"></div>
      </div>
      <div class="uploader">
        <div class="uploader-head">
          <div><h3>Hero photo</h3><p class="hint">Shown under the headline.</p></div>
          <label class="btn btn-soft btn-small upload-btn">Choose photo
            <input class="sr-only upload-input" id="upload-hero" type="file" accept="image/jpeg,image/png,image/webp" data-asset-type="heroImage">
          </label>
        </div>
        <div class="asset-list" id="assets-heroImage" data-kind="heroImage"></div>
      </div>
      <div class="uploader uploader-wide">
        <div class="uploader-head">
          <div><h3>Gallery</h3><p class="hint">Your work, your place, your team.</p></div>
          <label class="btn btn-soft btn-small upload-btn">Add photos
            <input class="sr-only upload-input" id="upload-gallery" type="file" accept="image/jpeg,image/png,image/webp" data-asset-type="galleryImage" multiple>
          </label>
        </div>
        <div class="asset-list asset-grid" id="assets-galleryImage" data-kind="galleryImage"></div>
      </div>
      <div class="uploader">
        <div class="uploader-head">
          <div><h3>Before photos</h3><p class="hint">Paired with after photos by order.</p></div>
          <label class="btn btn-soft btn-small upload-btn">Add before photos
            <input class="sr-only upload-input" id="upload-before" type="file" accept="image/jpeg,image/png,image/webp" data-asset-type="beforeImage" multiple>
          </label>
        </div>
        <div class="asset-list" id="assets-beforeImage" data-kind="beforeImage"></div>
      </div>
      <div class="uploader">
        <div class="uploader-head">
          <div><h3>After photos</h3><p class="hint">Pairs with the before photos in order.</p></div>
          <label class="btn btn-soft btn-small upload-btn">Add after photos
            <input class="sr-only upload-input" id="upload-after" type="file" accept="image/jpeg,image/png,image/webp" data-asset-type="afterImage" multiple>
          </label>
        </div>
        <div class="asset-list" id="assets-afterImage" data-kind="afterImage"></div>
      </div>
    </div>
    <p class="hint photo-note">Every photo needs short alt text. It helps people who use screen readers and shows as a caption in the gallery.</p>
  </section>

  <section class="form-card" aria-labelledby="faq-title">
    <div class="form-card-head">
      <span class="form-step" aria-hidden="true">04</span>
      <div>
        <h2 id="faq-title">Questions</h2>
        <p>Up to 8. Leave this empty and we add a few questions from the facts you gave us.</p>
      </div>
    </div>
    <p class="empty-inline" id="faq-empty">No custom questions yet.</p>
    <div class="repeat-list" id="faq-list"></div>
    <button type="button" class="btn btn-soft btn-add" id="btn-add-faq">+ Add question</button>
  </section>

  <div class="form-sticky">
    <p class="form-status" id="form-status" role="status" aria-live="polite">Add a business name and phone number, then generate.</p>
    <button type="submit" class="btn btn-primary btn-generate" id="btn-generate">Generate preview</button>
  </div>
</form>
`;

function $(id) {
  return formRoot ? formRoot.querySelector(`#${id}`) : null;
}

function setValue(id, value) {
  const el = $(id);
  if (el) el.value = value === undefined || value === null ? "" : String(value);
}

function fieldValue(id) {
  const el = $(id);
  return el ? String(el.value || "").trim() : "";
}

function optionalField(id) {
  const value = fieldValue(id);
  return value || undefined;
}

function updateCounts() {
  const count = (id) => (($(id) && $(id).children.length) || 0);
  const servicesEmpty = $("services-empty");
  if (servicesEmpty) servicesEmpty.hidden = count("services-list") > 0;
  const faqEmpty = $("faq-empty");
  if (faqEmpty) faqEmpty.hidden = count("faq-list") > 0;
  const faqList = $("faq-list");
  const faqBtn = $("btn-add-faq");
  if (faqBtn && faqList) {
    const full = faqList.children.length >= 8;
    faqBtn.disabled = full;
    faqBtn.textContent = full ? "8 questions is the limit" : "+ Add question";
  }
}

function renumberServices() {
  const list = $("services-list");
  if (!list) return;
  Array.from(list.children).forEach((row, index) => {
    const n = index + 1;
    const label = row.querySelector(".row-index");
    if (label) label.textContent = `Service ${String(n).padStart(2, "0")}`;
    const remove = row.querySelector('[data-action="remove-service"]');
    if (remove) remove.setAttribute("aria-label", `Remove service ${n}`);
  });
  updateCounts();
}

function renumberFaq() {
  const list = $("faq-list");
  if (!list) return;
  Array.from(list.children).forEach((row, index) => {
    const n = index + 1;
    const label = row.querySelector(".row-index");
    if (label) label.textContent = `Question ${String(n).padStart(2, "0")}`;
    const remove = row.querySelector('[data-action="remove-faq"]');
    if (remove) remove.setAttribute("aria-label", `Remove question ${n}`);
  });
  updateCounts();
}

function createServiceRow(service = {}) {
  const id = service.id || newId();
  const titleId = `svc-${id}-title`;
  const row = h("div", { class: "repeat-row", dataset: { id } });
  row.appendChild(
    h(
      "div",
      { class: "repeat-row-head" },
      h("span", { class: "row-index", text: "Service 01" }),
      h("button", {
        type: "button",
        class: "text-btn text-btn-danger",
        "data-action": "remove-service",
        "aria-label": "Remove service",
        text: "Remove",
      })
    )
  );
  const grid = h("div", { class: "field-grid" });

  const titleField = h(
    "div",
    { class: "field field-full" },
    h("label", { for: titleId }, "Title ", h("span", { class: "req", "aria-hidden": "true", text: "*" })),
    h("input", {
      id: titleId,
      type: "text",
      "data-field": "title",
      maxlength: "80",
      placeholder: "e.g. Emergency leak repair",
      value: service.title || "",
    })
  );
  const descInput = h("textarea", {
    id: `${titleId}-desc`,
    "data-field": "description",
    rows: "2",
    maxlength: "280",
    placeholder: "What does this include? Leave blank and we write a short line for you.",
  });
  descInput.value = service.description || "";
  const descField = h(
    "div",
    { class: "field field-full" },
    h("label", { for: `${titleId}-desc` }, "Description ", h("span", { class: "optional", text: "Optional" })),
    descInput
  );
  const priceField = h(
    "div",
    { class: "field field-full" },
    h("label", { for: `${titleId}-price` }, "Pricing or menu note ", h("span", { class: "optional", text: "Optional" })),
    h("input", {
      id: `${titleId}-price`,
      type: "text",
      "data-field": "priceNote",
      maxlength: "120",
      placeholder: "Plain text, e.g. From $120 · Free estimates",
      value: service.priceNote || "",
    })
  );
  grid.append(titleField, descField, priceField);
  row.appendChild(grid);
  return row;
}

function createFaqRow(item = {}) {
  const id = item.id || newId();
  const row = h("div", { class: "repeat-row", dataset: { id } });
  row.appendChild(
    h(
      "div",
      { class: "repeat-row-head" },
      h("span", { class: "row-index", text: "Question 01" }),
      h("button", {
        type: "button",
        class: "text-btn text-btn-danger",
        "data-action": "remove-faq",
        "aria-label": "Remove question",
        text: "Remove",
      })
    )
  );
  const grid = h("div", { class: "field-grid" });
  const answerInput = h("textarea", {
    id: `faq-${id}-a`,
    "data-field": "a",
    rows: "2",
    maxlength: "600",
    placeholder: "Use only facts you can stand behind.",
  });
  answerInput.value = item.a || "";
  grid.append(
    h(
      "div",
      { class: "field field-full" },
      h("label", { for: `faq-${id}-q` }, "Question ", h("span", { class: "req", "aria-hidden": "true", text: "*" })),
      h("input", {
        id: `faq-${id}-q`,
        type: "text",
        "data-field": "q",
        maxlength: "200",
        placeholder: "e.g. Do you offer weekend appointments?",
        value: item.q || "",
      })
    ),
    h(
      "div",
      { class: "field field-full" },
      h("label", { for: `faq-${id}-a` }, "Answer ", h("span", { class: "req", "aria-hidden": "true", text: "*" })),
      answerInput
    )
  );
  row.appendChild(grid);
  return row;
}

function assetKindLabel(kind) {
  switch (kind) {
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

function assetDefaultAlt(kind, index) {
  if (kind === "logo") return "Business logo";
  if (kind === "heroImage") return "Hero photo";
  return `${assetKindLabel(kind)} ${index + 1}`;
}

function createAssetItem(asset, index) {
  const kind = assetKindLabel(asset.type);
  const label = `${kind} ${index + 1}`;
  const altId = `alt-${asset.id}`;
  const altInput = h("input", {
    id: altId,
    class: "asset-alt",
    type: "text",
    maxlength: "200",
    "data-action": "asset-alt",
    placeholder: "Describe this photo for screen readers",
    value: asset.alt || "",
    "aria-label": `Alt text for ${label}`,
  });
  const warning = h("p", { class: "asset-warning", text: "Alt text is needed." });
  warning.hidden = Boolean(asset.alt && asset.alt.trim());
  const removeBtn = h("button", {
    type: "button",
    class: "text-btn text-btn-danger",
    "data-action": "remove-asset",
    dataset: { id: asset.id },
    "aria-label": `Remove ${label}`,
    text: "Remove",
  });
  const item = h(
    "div",
    { class: "asset-item", dataset: { id: asset.id } },
    h("div", { class: "asset-thumb" }, h("img", { src: asset.dataUrl, alt: "" })),
    h(
      "div",
      { class: "asset-meta" },
      h("div", { class: "asset-meta-head" }, h("span", { class: "asset-tag", text: label }), removeBtn),
      altInput,
      warning
    )
  );
  if (!asset.alt || !asset.alt.trim()) altInput.classList.add("is-invalid");
  return item;
}

function renderAssets() {
  const containers = {
    logo: $("assets-logo"),
    heroImage: $("assets-heroImage"),
    galleryImage: $("assets-galleryImage"),
    beforeImage: $("assets-beforeImage"),
    afterImage: $("assets-afterImage"),
  };
  Object.entries(containers).forEach(([type, container]) => {
    if (!container) return;
    container.textContent = "";
    assets
      .filter((asset) => asset.type === type)
      .forEach((asset, index) => container.appendChild(createAssetItem(asset, index)));
  });
}

function renderServices(services) {
  const list = $("services-list");
  if (!list) return;
  list.textContent = "";
  (services || []).forEach((service) => list.appendChild(createServiceRow(service)));
  renumberServices();
}

function renderFaq(faq) {
  const list = $("faq-list");
  if (!list) return;
  list.textContent = "";
  (faq || []).forEach((item) => list.appendChild(createFaqRow(item)));
  renumberFaq();
}

export function getFormData() {
  const yearsRaw = fieldValue("f-years");
  let yearsInBusiness;
  if (yearsRaw !== "") {
    const parsed = Number(yearsRaw);
    yearsInBusiness = Number.isFinite(parsed) ? parsed : undefined;
  }
  const servicesList = $("services-list");
  const services = [];
  if (servicesList) {
    Array.from(servicesList.children).forEach((row) => {
      const field = (name) => {
        const el = row.querySelector(`[data-field="${name}"]`);
        return el ? String(el.value || "").trim() : "";
      };
      const title = field("title");
      const description = field("description");
      const priceNote = field("priceNote");
      if (!title && !description && !priceNote) return;
      const item = { id: row.dataset.id || newId(), title, order: services.length };
      if (description) item.description = description;
      if (priceNote) item.priceNote = priceNote;
      services.push(item);
    });
  }
  const faqList = $("faq-list");
  const faq = [];
  if (faqList) {
    Array.from(faqList.children).forEach((row) => {
      const qEl = row.querySelector('[data-field="q"]');
      const aEl = row.querySelector('[data-field="a"]');
      const q = qEl ? String(qEl.value || "").trim() : "";
      const a = aEl ? String(aEl.value || "").trim() : "";
      if (!q && !a) return;
      faq.push({ q, a });
    });
  }
  const categoryEl = $("f-category");
  const profile = {
    name: fieldValue("f-name"),
    categoryId: categoryEl && categoryEl.value ? categoryEl.value : "plumber",
    phone: fieldValue("f-phone"),
    services,
    faq,
  };
  const optionalMap = {
    tagline: "f-tagline",
    email: "f-email",
    address: "f-address",
    serviceArea: "f-area",
    hours: "f-hours",
    licenseNumber: "f-license",
    philosophy: "f-philosophy",
    processNotes: "f-process",
    domain: "f-domain",
  };
  Object.entries(optionalMap).forEach(([key, id]) => {
    const value = optionalField(id);
    if (value !== undefined) profile[key] = key === "domain" ? value.toLowerCase() : value;
  });
  if (yearsInBusiness !== undefined) profile.yearsInBusiness = yearsInBusiness;
  return profile;
}

export function getAssets() {
  return assets.map((asset) => ({ ...asset }));
}

function updateGenerateButton() {
  const btn = $("btn-generate");
  if (!btn) return;
  btn.disabled = pendingUploads > 0;
  btn.textContent = pendingUploads > 0 ? "Processing photo…" : generateLabel;
}

function emitChange() {
  if (typeof handlersRef.onChange === "function") {
    handlersRef.onChange({ profile: getFormData(), assets: getAssets() });
  }
}

function reportErrors(errors) {
  if (!errors.length) return;
  if (typeof handlersRef.onError === "function") {
    handlersRef.onError(errors);
  }
}

function loadImageFile(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => resolve({ img, url });
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Image could not be read"));
    };
    img.src = url;
  });
}

async function processImageFile(file, options = {}) {
  const firstCheck = validateImageFile(file);
  if (!firstCheck.ok) throw new Error(firstCheck.error);

  const { img, url } = await loadImageFile(file);
  try {
    const width = img.naturalWidth || img.width;
    const height = img.naturalHeight || img.height;
    const dimsCheck = validateImageFile({ type: file.type, size: file.size, width, height });
    if (!dimsCheck.ok) throw new Error(dimsCheck.error);

    const preservePng = options.preservePng === true && file.type === "image/png";
    let outMime = preservePng ? "image/png" : file.type === "image/webp" ? "image/webp" : "image/jpeg";
    const scale = Math.min(1, MAX_DIMENSION / Math.max(width, height));
    let cw = Math.max(1, Math.round(width * scale));
    let ch = Math.max(1, Math.round(height * scale));
    let quality = IMAGE_QUALITY;

    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas is not available");

    let dataUrl = "";
    for (let attempt = 0; attempt < 12; attempt += 1) {
      canvas.width = cw;
      canvas.height = ch;
      ctx.clearRect(0, 0, cw, ch);
      if (outMime === "image/jpeg") {
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, cw, ch);
      }
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(img, 0, 0, cw, ch);
      let candidate;
      try {
        candidate = outMime === "image/png" ? canvas.toDataURL("image/png") : canvas.toDataURL(outMime, quality);
      } catch {
        throw new Error("Image could not be processed");
      }
      if (outMime === "image/webp" && !candidate.startsWith("data:image/webp;")) {
        outMime = "image/jpeg";
        quality = IMAGE_QUALITY;
        continue;
      }
      dataUrl = candidate;
      if (dataUrl.length < 2 * 1024 * 1024) break;
      if (outMime !== "image/png" && quality > 0.55) {
        quality = Math.max(0.5, quality - 0.1);
      } else {
        cw = Math.max(1, Math.round(cw * 0.82));
        ch = Math.max(1, Math.round(ch * 0.82));
      }
    }
    if (!dataUrl || dataUrl.length >= 2 * 1024 * 1024) {
      throw new Error("Image is too large to compress below 2 MB");
    }
    const mime = dataUrl.slice(5, dataUrl.indexOf(";"));
    return { dataUrl, mime, width: cw, height: ch };
  } finally {
    URL.revokeObjectURL(url);
  }
}

async function handleFiles(type, fileList) {
  const files = Array.from(fileList || []);
  const uploadInput = formRoot.querySelector(`.upload-input[data-asset-type="${type}"]`);
  if (!files.length) return;

  pendingUploads += 1;
  updateGenerateButton();
  const errors = [];
  let changed = false;
  if (typeof handlersRef.onBusy === "function") handlersRef.onBusy(true);

  try {
    for (const file of files) {
      const check = validateImageFile(file);
      if (!check.ok) {
        errors.push(check.error);
        continue;
      }
      try {
        const processed = await processImageFile(file, { preservePng: type === "logo" });
        if (SINGLE_TYPES.has(type)) {
          assets = assets.filter((asset) => asset.type !== type);
        }
        const sameKindCount = assets.filter((asset) => asset.type === type).length;
        assets.push({
          id: newId(),
          type,
          dataUrl: processed.dataUrl,
          alt: assetDefaultAlt(type, sameKindCount),
          width: processed.width,
          height: processed.height,
          mime: processed.mime,
        });
        changed = true;
      } catch (error) {
        errors.push(error && error.message ? error.message : "Image could not be processed");
      }
    }
    if (changed) {
      renderAssets();
      emitChange();
    }
    reportErrors(errors);
  } finally {
    pendingUploads = Math.max(0, pendingUploads - 1);
    updateGenerateButton();
    if (typeof handlersRef.onBusy === "function") handlersRef.onBusy(false);
    if (uploadInput) uploadInput.value = "";
  }
}

export function initForms(root, handlers = {}) {
  formRoot = root;
  handlersRef = handlers || {};
  assets = [];
  pendingUploads = 0;

  root.innerHTML = STATIC_FORM;

  const categorySelect = $("f-category");
  CATEGORIES.forEach((category) => {
    categorySelect.appendChild(h("option", { value: category.id, text: category.label }));
  });

  const form = $("project-form");
  form.addEventListener("input", (event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    if (target.classList.contains("asset-alt")) {
      const item = target.closest(".asset-item");
      if (item) {
        const asset = assets.find((a) => a.id === item.dataset.id);
        if (asset) asset.alt = target.value;
        const warning = item.querySelector(".asset-warning");
        const empty = !target.value.trim();
        target.classList.toggle("is-invalid", empty);
        if (warning) warning.hidden = !empty;
      }
    }
    emitChange();
  });

  form.addEventListener("click", (event) => {
    const target = event.target instanceof Element ? event.target.closest("[data-action]") : null;
    if (!target) return;
    const action = target.getAttribute("data-action");
    if (action === "remove-service") {
      const row = target.closest(".repeat-row");
      if (row) row.remove();
      renumberServices();
      emitChange();
    } else if (action === "remove-faq") {
      const row = target.closest(".repeat-row");
      if (row) row.remove();
      renumberFaq();
      emitChange();
    } else if (action === "remove-asset") {
      const id = target.getAttribute("data-id");
      assets = assets.filter((asset) => asset.id !== id);
      renderAssets();
      emitChange();
    }
  });

  $("btn-add-service").addEventListener("click", () => {
    const list = $("services-list");
    const row = createServiceRow({});
    list.appendChild(row);
    renumberServices();
    const input = row.querySelector("input");
    if (input) input.focus();
  });

  $("btn-add-faq").addEventListener("click", () => {
    const list = $("faq-list");
    if (list.children.length >= 8) return;
    const row = createFaqRow({});
    list.appendChild(row);
    renumberFaq();
    const input = row.querySelector("input");
    if (input) input.focus();
  });

  root.querySelectorAll(".upload-input").forEach((input) => {
    input.addEventListener("change", () => {
      handleFiles(input.dataset.assetType, input.files);
    });
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (pendingUploads > 0) return;
    if (typeof handlersRef.onGenerate === "function") {
      handlersRef.onGenerate(getFormData(), getAssets());
    }
  });

  updateCounts();
  updateGenerateButton();

  function setData(profile, nextAssets) {
    const p = profile || {};
    setValue("f-name", p.name || "");
    categorySelect.value = CATEGORIES.some((c) => c.id === p.categoryId) ? p.categoryId : "plumber";
    setValue("f-phone", p.phone || "");
    setValue("f-email", p.email || "");
    setValue("f-tagline", p.tagline || "");
    setValue("f-area", p.serviceArea || "");
    setValue("f-address", p.address || "");
    setValue("f-years", p.yearsInBusiness === undefined || p.yearsInBusiness === null ? "" : p.yearsInBusiness);
    setValue("f-license", p.licenseNumber || "");
    setValue("f-hours", p.hours || "");
    setValue("f-domain", p.domain || "");
    setValue("f-philosophy", p.philosophy || "");
    setValue("f-process", p.processNotes || "");
    renderServices(Array.isArray(p.services) ? p.services : []);
    renderFaq(Array.isArray(p.faq) ? p.faq : []);
    assets = Array.isArray(nextAssets) ? nextAssets.map((asset) => ({ ...asset })) : [];
    renderAssets();
  }

  return {
    setData,
    setGenerateLabel(label) {
      generateLabel = label || "Generate preview";
      updateGenerateButton();
    },
    setStatus(message, tone = "info") {
      const el = $("form-status");
      if (!el) return;
      el.textContent = message;
      el.dataset.tone = tone;
    },
    refreshAssets() {
      renderAssets();
    },
    focusName() {
      const el = $("f-name");
      if (el) el.focus();
    },
  };
}
