import { getCategory } from "../business/categories.js";
import { getArchetype, getPhraseBank } from "../business/archetypes.js";
import { hasPublicDomain, OVERRIDE_LIMITS } from "../business/validation.js";

export const CHAPTERS = Object.freeze([
  { key: "hero", id: "opening", label: "I. Opening" },
  { key: "trust", id: "grounding", label: "II. Grounding" },
  { key: "services", id: "how-we-help", label: "III. How We Help" },
  { key: "story", id: "narrative", label: "IV. The Narrative" },
  { key: "proof", id: "proof", label: "V. Practice & Proof" },
  { key: "faq", id: "questions", label: "VI. Questions" },
  { key: "contact", id: "reach-out", label: "VII. Reach Out" },
  { key: "cta", id: "next-step", label: "VIII. Next Step" },
]);

export function phoneToTelHref(phone) {
  if (typeof phone !== "string") return "";
  const digits = phone.replace(/[^\d+]/g, "").replace(/(?!^)\+/g, "");
  return digits.replace(/\D/g, "").length >= 7 ? `tel:${digits}` : "";
}

function trimmed(value) {
  return typeof value === "string" ? value.trim() : "";
}

function buildTrustFacts(profile) {
  const facts = [];
  if (typeof profile.yearsInBusiness === "number" && Number.isFinite(profile.yearsInBusiness)) {
    facts.push({ label: "Years in business", value: String(profile.yearsInBusiness) });
  }
  if (trimmed(profile.licenseNumber)) {
    facts.push({ label: "License number", value: trimmed(profile.licenseNumber) });
  }
  if (trimmed(profile.hours)) facts.push({ label: "Hours", value: trimmed(profile.hours) });
  if (trimmed(profile.serviceArea)) facts.push({ label: "Service area", value: trimmed(profile.serviceArea) });
  if (trimmed(profile.address)) facts.push({ label: "Address", value: trimmed(profile.address) });
  return facts;
}

function buildProof(profile, assets) {
  const safeAssets = Array.isArray(assets) ? assets : [];
  const gallery = safeAssets
    .filter((asset) => asset && asset.type === "galleryImage")
    .map((asset) => ({ assetId: asset.id }));
  const befores = safeAssets.filter((asset) => asset && asset.type === "beforeImage");
  const afters = safeAssets.filter((asset) => asset && asset.type === "afterImage");
  const pairCount = Math.min(befores.length, afters.length);
  const beforeAfter = [];
  for (let i = 0; i < pairCount; i += 1) {
    beforeAfter.push({ beforeId: befores[i].id, afterId: afters[i].id });
  }
  return { gallery, beforeAfter, processNotes: trimmed(profile.processNotes) };
}

export function buildStorySections(project) {
  const p = project && project.profile ? project.profile : {};
  const generated = project && project.generated ? project.generated : {};
  const hero = generated.hero || {};
  const story = generated.story || {};
  const category = getCategory(p.categoryId);
  const name = trimmed(p.name) || "Your business";
  const phone = trimmed(p.phone);
  const phoneHref = phoneToTelHref(phone);
  const email = trimmed(p.email).replace(/[\r\n]/g, "");
  const emailHref = email ? `mailto:${email}` : "";
  const serviceArea = trimmed(p.serviceArea);
  const address = trimmed(p.address);
  const domain = hasPublicDomain(p.domain) ? trimmed(p.domain).toLowerCase() : "";
  const assets = Array.isArray(project && project.assets) ? project.assets : [];
  const heroImage = assets.find((asset) => asset && asset.type === "heroImage");
  const logo = assets.find((asset) => asset && asset.type === "logo");
  const services = Array.isArray(p.services) ? p.services : [];
  const descriptions = generated.serviceDescriptions || {};

  const serviceItems = services.map((service, index) => {
    const own = trimmed(service.description);
    const fromEngine = trimmed(descriptions[service.id]);
    return {
      id: service.id,
      number: String(index + 1).padStart(2, "0"),
      title: trimmed(service.title) || "Service",
      description: own || fromEngine || `Call ${name} to ask about ${trimmed(service.title) || "this service"}.`,
      priceNote: trimmed(service.priceNote),
    };
  });

  const faqSource =
    Array.isArray(generated.faq) && generated.faq.length ? generated.faq : Array.isArray(p.faq) ? p.faq : [];
  const faqItems = faqSource
    .filter((item) => item && trimmed(item.q) && trimmed(item.a))
    .slice(0, 8)
    .map((item) => ({ q: trimmed(item.q), a: trimmed(item.a) }));

  const archetype = getArchetype(p.categoryId);
  const bank = getPhraseBank(archetype.id);
  const closingTemplate = bank.ctaClosings[0] || "Call {name} when you are ready to take the next step.";
  const closing = closingTemplate.replace(/\{name\}/g, name);

  return [
    {
      type: "hero",
      key: "hero",
      id: CHAPTERS[0].id,
      chapterLabel: CHAPTERS[0].label,
      eyebrow: trimmed(hero.eyebrow) || category.label,
      headline: trimmed(hero.headline) || "A clear next step starts here.",
      subheadline: trimmed(hero.subheadline) || "",
      businessName: name,
      categoryLabel: category.label,
      phone,
      phoneHref,
      serviceArea,
      imageId: heroImage ? heroImage.id : "",
      logoId: logo ? logo.id : "",
    },
    {
      type: "trust",
      key: "trust",
      id: CHAPTERS[1].id,
      chapterLabel: CHAPTERS[1].label,
      businessName: name,
      phone,
      phoneHref,
      facts: buildTrustFacts(p),
    },
    {
      type: "services",
      key: "services",
      id: CHAPTERS[2].id,
      chapterLabel: CHAPTERS[2].label,
      businessName: name,
      categoryLabel: category.label,
      phone,
      phoneHref,
      items: serviceItems,
    },
    {
      type: "story",
      key: "story",
      id: CHAPTERS[3].id,
      chapterLabel: CHAPTERS[3].label,
      businessName: name,
      problem: trimmed(story.problem),
      recognition: trimmed(story.recognition),
      guide: trimmed(story.guide),
      transformation: trimmed(story.transformation),
      pullQuote: trimmed(story.pullQuote),
    },
    {
      type: "proof",
      key: "proof",
      id: CHAPTERS[4].id,
      chapterLabel: CHAPTERS[4].label,
      businessName: name,
      phone,
      phoneHref,
      ...buildProof(p, assets),
    },
    {
      type: "faq",
      key: "faq",
      id: CHAPTERS[5].id,
      chapterLabel: CHAPTERS[5].label,
      items: faqItems,
    },
    {
      type: "contact",
      key: "contact",
      id: CHAPTERS[6].id,
      chapterLabel: CHAPTERS[6].label,
      businessName: name,
      phone,
      phoneHref,
      email,
      emailHref,
      address,
      hours: trimmed(p.hours),
      serviceArea,
    },
    {
      type: "cta",
      key: "cta",
      id: CHAPTERS[7].id,
      chapterLabel: CHAPTERS[7].label,
      businessName: name,
      phone,
      phoneHref,
      address,
      serviceArea,
      domain,
      closing,
    },
  ];
}

const OVERRIDE_TARGETS = {
  "hero.eyebrow": ["hero", "eyebrow"],
  "hero.headline": ["hero", "headline"],
  "hero.subheadline": ["hero", "subheadline"],
  "story.problem": ["story", "problem"],
  "story.recognition": ["story", "recognition"],
  "story.guide": ["story", "guide"],
  "story.transformation": ["story", "transformation"],
  "story.pullQuote": ["story", "pullQuote"],
};

export function applyOverrides(sections, overrides) {
  const safeSections = Array.isArray(sections)
    ? sections.map((section) => ({
        ...section,
        ...(section.items ? { items: section.items.map((item) => ({ ...item })) } : {}),
        ...(section.facts ? { facts: section.facts.map((fact) => ({ ...fact })) } : {}),
      }))
    : [];
  if (!overrides || typeof overrides !== "object") return safeSections;
  Object.keys(overrides).forEach((path) => {
    if (!(path in OVERRIDE_LIMITS) || !(path in OVERRIDE_TARGETS)) return;
    const value = overrides[path];
    if (typeof value !== "string") return;
    const cleaned = value.trim();
    if (!cleaned) return;
    const [sectionKey, field] = OVERRIDE_TARGETS[path];
    const section = safeSections.find((item) => item.key === sectionKey);
    if (section) section[field] = cleaned.slice(0, OVERRIDE_LIMITS[path]);
  });
  return safeSections;
}
