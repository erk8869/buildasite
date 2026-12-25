import { validateProject, ERROR_MESSAGES } from "../business/validation.js";

export function serializeProject(project) {
  return JSON.stringify(project, null, 2);
}

export function deserializeProject(json) {
  let parsed;
  try {
    parsed = JSON.parse(json);
  } catch {
    const error = new Error(ERROR_MESSAGES.importInvalid);
    error.details = ["The file is not valid JSON."];
    throw error;
  }
  const result = validateProject(parsed);
  if (!result.ok) {
    const error = new Error(ERROR_MESSAGES.importInvalid);
    error.details = result.errors;
    throw error;
  }
  return parsed;
}
