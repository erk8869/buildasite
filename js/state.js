export const state = { project: null, dirty: false, lastSaved: null };

const listeners = new Set();

function notify(meta = {}) {
  listeners.forEach((listener) => {
    try {
      listener(state, meta);
    } catch (error) {
      console.error("State listener failed", error);
    }
  });
}

export function getProject() {
  return state.project;
}

export function setProject(project) {
  state.project = project;
  state.dirty = true;
  notify({ type: "set" });
}

export function updateProject(partial) {
  if (!state.project) return;
  state.project = {
    ...state.project,
    ...(partial || {}),
    updatedAt: new Date().toISOString(),
  };
  state.dirty = true;
  notify({ type: "update" });
}

export function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
