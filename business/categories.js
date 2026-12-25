export const CATEGORIES = [
  { id: "plumber", label: "Plumber", archetype: "protection" },
  { id: "electrician", label: "Electrician", archetype: "protection" },
  { id: "hvac", label: "HVAC", archetype: "protection" },
  { id: "locksmith", label: "Locksmith", archetype: "protection" },
  { id: "pest-control", label: "Pest Control", archetype: "protection" },
  { id: "cleaning", label: "Cleaning Service", archetype: "relief" },
  { id: "landscaping", label: "Landscaping", archetype: "relief" },
  { id: "auto-repair", label: "Auto Repair", archetype: "confidence" },
  { id: "dental", label: "Dental", archetype: "confidence" },
  { id: "legal", label: "Legal Services", archetype: "confidence" },
  { id: "personal-training", label: "Personal Training", archetype: "aspiration" },
  { id: "spa-wellness", label: "Spa & Wellness", archetype: "aspiration" },
  { id: "restaurant", label: "Restaurant / Café", archetype: "experience" },
];

export function getCategory(categoryId) {
  return CATEGORIES.find((c) => c.id === categoryId) || CATEGORIES[0];
}
