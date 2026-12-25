import { getCategory } from "../business/categories.js";
import { getArchetype, getArchetypeForId, getNeedPhrase, getPhraseBank } from "../business/archetypes.js";

function hashString(text) {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function pick(list, seed, salt) {
  const index = hashString(`${seed}|${salt}`) % list.length;
  return list[index];
}

function interpolate(template, vars) {
  return String(template).replace(/\{(\w+)\}/g, (match, key) =>
    Object.prototype.hasOwnProperty.call(vars, key) ? String(vars[key]) : ""
  );
}

function buildFaq(profile, displayName) {
  const items = [];
  const supplied = Array.isArray(profile.faq) ? profile.faq : [];
  supplied.forEach((item) => {
    if (item && typeof item.q === "string" && typeof item.a === "string" && item.q.trim() && item.a.trim()) {
      items.push({ q: item.q.trim(), a: item.a.trim() });
    }
  });

  const services = Array.isArray(profile.services) ? profile.services : [];
  const titles = services.map((s) => (s && typeof s.title === "string" ? s.title.trim() : "")).filter(Boolean);
  const candidates = [];
  if (titles.length) {
    candidates.push({
      q: `What services does ${displayName} offer?`,
      a: `Services listed: ${titles.join(", ")}.`,
    });
  }
  const years = profile.yearsInBusiness;
  if (typeof years === "number" && Number.isFinite(years)) {
    candidates.push({
      q: `How long has ${displayName} been in business?`,
      a: `${displayName} reports ${years} ${years === 1 ? "year" : "years"} in business.`,
    });
  }
  if (typeof profile.licenseNumber === "string" && profile.licenseNumber.trim()) {
    candidates.push({
      q: `What is the license number for ${displayName}?`,
      a: `License number: ${profile.licenseNumber.trim()}.`,
    });
  }
  if (typeof profile.hours === "string" && profile.hours.trim()) {
    candidates.push({ q: `When is ${displayName} open?`, a: `Hours: ${profile.hours.trim()}.` });
  }
  if (typeof profile.serviceArea === "string" && profile.serviceArea.trim()) {
    candidates.push({
      q: `Which areas does ${displayName} serve?`,
      a: `Service area: ${profile.serviceArea.trim()}.`,
    });
  }
  if (typeof profile.phone === "string" && profile.phone.trim()) {
    const email = typeof profile.email === "string" ? profile.email.trim() : "";
    candidates.push({
      q: `How can I contact ${displayName}?`,
      a: `Call ${profile.phone.trim()}${email ? ` or email ${email}` : ""}.`,
    });
    candidates.push({
      q: `How do I get started with ${displayName}?`,
      a: `Call ${profile.phone.trim()} to describe what you need.`,
    });
  }

  for (const candidate of candidates) {
    if (items.length >= 8) break;
    const duplicate = items.some(
      (item) => item.q.toLowerCase() === candidate.q.toLowerCase()
    );
    if (!duplicate) items.push(candidate);
  }
  return items.slice(0, 8);
}

export function generateContent(profile, archetype) {
  const safeProfile = profile || {};
  const category = getCategory(safeProfile.categoryId);
  const arch = archetype
    ? typeof archetype === "string"
      ? getArchetypeForId(archetype)
      : archetype
    : getArchetype(category.id);
  const bank = getPhraseBank(arch.id);
  const name = String(safeProfile.name || "").trim() || "Your business";
  const area = String(safeProfile.serviceArea || "").trim();
  const seed = [category.id, name, area, String(safeProfile.phone || ""), arch.id].join("|");
  const vars = {
    name,
    area: area || "your area",
    areaClause: area ? ` in ${area}` : "",
    need: getNeedPhrase(category.id),
  };
  const fill = (text) => interpolate(text, vars);
  const categoryLabel = String(safeProfile.categoryId || "") === category.id ? category.label : category.label;

  const hero = {
    eyebrow: area ? `${categoryLabel} · ${area}` : categoryLabel,
    headline: fill(pick(bank.heroHeadlines, seed, "hero-headline")),
    subheadline: fill(pick(bank.heroSubheadlines, seed, "hero-subheadline")),
  };

  const story = {
    problem: fill(pick(bank.problem, seed, "story-problem")),
    recognition: fill(pick(bank.recognition, seed, "story-recognition")),
    guide: fill(pick(bank.guide, seed, "story-guide")),
    transformation: fill(pick(bank.transformation, seed, "story-transformation")),
    pullQuote:
      typeof safeProfile.philosophy === "string" && safeProfile.philosophy.trim()
        ? safeProfile.philosophy.trim()
        : fill(pick(bank.pullQuotes, seed, "story-quote")),
  };

  const serviceDescriptions = {};
  const services = Array.isArray(safeProfile.services) ? safeProfile.services : [];
  services.forEach((service, index) => {
    if (!service) return;
    const key = service.id || `service-${index}`;
    const title = String(service.title || "").trim() || "This service";
    const own = typeof service.description === "string" ? service.description.trim() : "";
    if (own) {
      serviceDescriptions[key] = own;
    } else {
      const template = pick(bank.serviceDescriptions, seed, `service-${index}-${title}`);
      serviceDescriptions[key] = interpolate(template, { ...vars, title });
    }
  });

  return {
    hero,
    story,
    serviceDescriptions,
    faq: buildFaq(safeProfile, name),
  };
}
