import { escapeAttr, escapeHtml } from "../business/validation.js";

function num(value) {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? Math.round(n) : "";
}

function img(asset, className, opts = {}) {
  if (!asset || !asset.src) return "";
  const loading = opts.eager ? 'loading="eager"' : 'loading="lazy"';
  const w = num(asset.width);
  const h = num(asset.height);
  return `<img class="${className}" src="${escapeAttr(asset.src)}" alt="${escapeAttr(asset.alt || "")}"${
    w ? ` width="${w}"` : ""
  }${h ? ` height="${h}"` : ""} ${loading} decoding="async">`;
}

function callButton(section, modifier = "") {
  if (!section.phoneHref) return "";
  return `<a class="button ${modifier}" href="${escapeAttr(section.phoneHref)}" aria-label="Call ${escapeAttr(
    section.businessName
  )} at ${escapeAttr(section.phone)}">Call ${escapeHtml(section.phone)}</a>`;
}

function head(section, title) {
  return `<div class="section-head reveal">
        <p class="kicker">${escapeHtml(section.chapterLabel)}</p>
        <h2 id="${escapeAttr(section.id)}-title" class="section-title">${escapeHtml(title)}</h2>
        <span class="soft-rule" aria-hidden="true"></span>
      </div>`;
}

function renderHero(section, assets) {
  const logo = section.logoId ? assets[section.logoId] : null;
  const image = section.imageId ? assets[section.imageId] : null;
  return `<header class="hero hero-comfort story-section" id="${escapeAttr(section.id)}" data-chapter="${escapeAttr(
    section.chapterLabel
  )}" data-section="hero">
    <div class="hero-inner">
      <div class="hero-brand reveal">${logo ? img(logo, "brand-logo", { eager: true }) : ""}<span class="brand-name">${escapeHtml(
        section.businessName
      )}</span></div>
      <p class="eyebrow reveal">${escapeHtml(section.eyebrow)}</p>
      <h1 id="${escapeAttr(section.id)}-title" class="hero-title reveal">${escapeHtml(section.headline)}</h1>
      ${section.subheadline ? `<p class="hero-lede reveal">${escapeHtml(section.subheadline)}</p>` : ""}
      <div class="hero-actions reveal">${callButton(section)}</div>
      ${
        image
          ? `<figure class="hero-figure reveal">${img(image, "hero-image", { eager: true })}</figure>`
          : ""
      }
    </div>
  </header>`;
}

function renderTrust(section) {
  const facts = Array.isArray(section.facts) ? section.facts : [];
  const body = facts.length
    ? `<dl class="fact-grid reveal">${facts
        .map(
          (fact) =>
            `<div class="fact-card"><dt>${escapeHtml(fact.label)}</dt><dd>${escapeHtml(fact.value)}</dd></div>`
        )
        .join("")}</dl>`
    : `<p class="section-note reveal">Call ${escapeHtml(section.businessName)} for current details${
        section.phoneHref
          ? ` at <a href="${escapeAttr(section.phoneHref)}">${escapeHtml(section.phone)}</a>`
          : ""
      }.</p>`;
  return `<section class="story-section trust-comfort" id="${escapeAttr(section.id)}" data-chapter="${escapeAttr(
    section.chapterLabel
  )}" data-section="trust" aria-labelledby="${escapeAttr(section.id)}-title">
      ${head(section, "The details that matter.")}
      ${body}
    </section>`;
}

function renderServices(section) {
  const items = Array.isArray(section.items) ? section.items : [];
  const body = items.length
    ? `<ol class="service-cards">${items
        .map(
          (item) => `<li class="service-card reveal">
          <div class="service-card-top">
            <span class="service-badge" aria-hidden="true">${escapeHtml(item.number)}</span>
            <h3 class="service-title">${escapeHtml(item.title)}</h3>
          </div>
          <p class="service-desc">${escapeHtml(item.description)}</p>
          ${item.priceNote ? `<p class="price-pill">${escapeHtml(item.priceNote)}</p>` : ""}
        </li>`
        )
        .join("")}</ol>`
    : `<p class="section-note reveal">Call ${escapeHtml(section.businessName)} to ask about ${escapeHtml(
        section.categoryLabel
      )} services${
        section.phoneHref ? ` at <a href="${escapeAttr(section.phoneHref)}">${escapeHtml(section.phone)}</a>` : ""
      }.</p>`;
  return `<section class="story-section services-comfort" id="${escapeAttr(section.id)}" data-chapter="${escapeAttr(
    section.chapterLabel
  )}" data-section="services" aria-labelledby="${escapeAttr(section.id)}-title">
      ${head(section, "How we can help.")}
      ${body}
    </section>`;
}

function renderStory(section) {
  const beats = [
    ["Problem", section.problem],
    ["Recognition", section.recognition],
    ["Guide", section.guide],
    ["Transformation", section.transformation],
  ].filter(([, text]) => text);
  const flow = beats.length
    ? `<div class="story-flow">${beats
        .map(
          ([label, text]) => `<div class="story-beat reveal">
          <span class="beat-label">${escapeHtml(label)}</span>
          <p>${escapeHtml(text)}</p>
        </div>`
        )
        .join("")}</div>`
    : "";
  const quote = section.pullQuote
    ? `<figure class="pull-quote reveal"><blockquote><p>${escapeHtml(section.pullQuote)}</p></blockquote></figure>`
    : "";
  return `<section class="story-section story-comfort" id="${escapeAttr(section.id)}" data-chapter="${escapeAttr(
    section.chapterLabel
  )}" data-section="story" aria-labelledby="${escapeAttr(section.id)}-title">
      ${head(section, "A story that starts with you.")}
      ${flow}
      ${quote}
    </section>`;
}

function renderProof(section, assets) {
  const gallery = Array.isArray(section.gallery) ? section.gallery : [];
  const pairs = Array.isArray(section.beforeAfter) ? section.beforeAfter : [];
  const galleryHtml = gallery.length
    ? `<div class="proof-gallery">${gallery
        .map((ref) => {
          const asset = assets[ref.assetId];
          if (!asset) return "";
          return `<figure class="gallery-item reveal">${img(asset, "gallery-image")}${
            asset.alt ? `<figcaption>${escapeHtml(asset.alt)}</figcaption>` : ""
          }</figure>`;
        })
        .join("")}</div>`
    : "";
  const pairsHtml = pairs.length
    ? `<div class="ba-list">${pairs
        .map((pair) => {
          const before = assets[pair.beforeId];
          const after = assets[pair.afterId];
          if (!before || !after) return "";
          const card = (asset, label) =>
            `<figure class="ba-card reveal">${img(asset, "ba-image")}<figcaption><span class="ba-label">${label}</span>${
              asset.alt ? `<span class="ba-caption">${escapeHtml(asset.alt)}</span>` : ""
            }</figcaption></figure>`;
          return `<div class="ba-pair">${card(before, "Before")}${card(after, "After")}</div>`;
        })
        .join("")}</div>`
    : "";
  const notes = section.processNotes
    ? `<div class="process-note reveal"><p class="process-label">How the work happens</p><p>${escapeHtml(
        section.processNotes
      )}</p></div>`
    : "";
  const isEmpty = !galleryHtml && !pairsHtml && !notes;
  const fallback = isEmpty
    ? `<p class="section-note reveal">Call ${escapeHtml(section.businessName)} to ask about our work${
        section.phoneHref ? ` at <a href="${escapeAttr(section.phoneHref)}">${escapeHtml(section.phone)}</a>` : ""
      }.</p>`
    : "";
  return `<section class="story-section proof-comfort" id="${escapeAttr(section.id)}" data-chapter="${escapeAttr(
    section.chapterLabel
  )}" data-section="proof" aria-labelledby="${escapeAttr(section.id)}-title">
      ${head(section, "Practice, shown with care.")}
      ${galleryHtml}
      ${pairsHtml}
      ${notes}
      ${fallback}
    </section>`;
}

function renderFaq(section) {
  const items = Array.isArray(section.items) ? section.items : [];
  const body = items.length
    ? `<div class="faq-list">${items
        .map(
          (item) => `<details class="faq-item reveal">
          <summary>${escapeHtml(item.q)}</summary>
          <div class="faq-answer"><p>${escapeHtml(item.a)}</p></div>
        </details>`
        )
        .join("")}</div>`
    : `<p class="section-note reveal">Call ${escapeHtml(section.businessName || "us")} with your questions.</p>`;
  return `<section class="story-section faq-comfort" id="${escapeAttr(section.id)}" data-chapter="${escapeAttr(
    section.chapterLabel
  )}" data-section="faq" aria-labelledby="${escapeAttr(section.id)}-title">
      ${head(section, "Questions, answered with care.")}
      ${body}
    </section>`;
}

function renderContact(section) {
  const rows = [];
  if (section.phone) {
    rows.push({
      label: "Phone",
      html: section.phoneHref
        ? `<a href="${escapeAttr(section.phoneHref)}">${escapeHtml(section.phone)}</a>`
        : escapeHtml(section.phone),
    });
  }
  if (section.email) {
    rows.push({
      label: "Email",
      html: section.emailHref
        ? `<a href="${escapeAttr(section.emailHref)}">${escapeHtml(section.email)}</a>`
        : escapeHtml(section.email),
    });
  }
  if (section.address) rows.push({ label: "Address", html: escapeHtml(section.address) });
  if (section.hours) rows.push({ label: "Hours", html: escapeHtml(section.hours) });
  if (section.serviceArea) rows.push({ label: "Service area", html: escapeHtml(section.serviceArea) });
  return `<section class="story-section contact-comfort" id="${escapeAttr(section.id)}" data-chapter="${escapeAttr(
    section.chapterLabel
  )}" data-section="contact" aria-labelledby="${escapeAttr(section.id)}-title">
      ${head(section, "Reach out when you are ready.")}
      ${
        rows.length
          ? `<dl class="contact-card reveal">${rows
              .map((row) => `<div class="contact-row"><dt>${escapeHtml(row.label)}</dt><dd class="pre-line">${row.html}</dd></div>`)
              .join("")}</dl>`
          : ""
      }
    </section>`;
}

function renderCta(section) {
  return `<section class="story-section cta-comfort" id="${escapeAttr(section.id)}" data-chapter="${escapeAttr(
    section.chapterLabel
  )}" data-section="cta" aria-labelledby="${escapeAttr(section.id)}-title">
      <div class="cta-panel reveal">
        <p class="kicker">${escapeHtml(section.chapterLabel)}</p>
        <h2 id="${escapeAttr(section.id)}-title" class="section-title">Take the next step when you are ready.</h2>
        <p class="cta-closing">${escapeHtml(section.closing)}</p>
        <div class="hero-actions">${callButton(section)}</div>
      </div>
    </section>`;
}

export function renderSection(section, themeTokens, assets) {
  const map = assets || {};
  switch (section.type) {
    case "hero":
      return renderHero(section, map);
    case "trust":
      return renderTrust(section);
    case "services":
      return renderServices(section);
    case "story":
      return renderStory(section);
    case "proof":
      return renderProof(section, map);
    case "faq":
      return renderFaq(section);
    case "contact":
      return renderContact(section);
    case "cta":
      return renderCta(section);
    default:
      return "";
  }
}
