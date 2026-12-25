let current = null;

function appendBody(container, body) {
  if (body === null || body === undefined || body === "") return;
  if (Array.isArray(body)) {
    body.forEach((item) => appendBody(container, item));
    return;
  }
  if (typeof body === "string") {
    const p = document.createElement("p");
    p.className = "modal-text";
    p.textContent = body;
    container.appendChild(p);
    return;
  }
  if (body instanceof Node) {
    container.appendChild(body);
  }
}

export function showModal({ title = "Notice", body = "", actions = [] } = {}) {
  return new Promise((resolve) => {
    if (current) current.close(null);

    const previousFocus = document.activeElement;
    const overlay = document.createElement("div");
    overlay.className = "modal-backdrop";

    const dialog = document.createElement("div");
    dialog.className = "modal";
    dialog.setAttribute("role", "dialog");
    dialog.setAttribute("aria-modal", "true");
    dialog.setAttribute("aria-labelledby", "modal-title");
    dialog.tabIndex = -1;

    const header = document.createElement("div");
    header.className = "modal-header";

    const titleEl = document.createElement("h2");
    titleEl.className = "modal-title";
    titleEl.id = "modal-title";
    titleEl.textContent = title;

    const closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "modal-close";
    closeBtn.setAttribute("aria-label", "Close dialog");
    closeBtn.textContent = "×";
    closeBtn.addEventListener("click", () => close(null));

    header.appendChild(titleEl);
    header.appendChild(closeBtn);

    const bodyEl = document.createElement("div");
    bodyEl.className = "modal-body";
    appendBody(bodyEl, body);

    const footer = document.createElement("div");
    footer.className = "modal-actions";

    const normalizedActions = actions && actions.length
      ? actions
      : [{ label: "Close", value: null, variant: "primary" }];

    let closed = false;
    const actionButtons = [];

    normalizedActions.forEach((action) => {
      const button = document.createElement("button");
      button.type = "button";
      const variant = action.variant || "secondary";
      button.className = `btn modal-action btn-${variant}`;
      button.textContent = action.label || "OK";
      button.addEventListener("click", async () => {
        if (closed) return;
        const before = action.value !== undefined ? action.value : action.label;
        if (typeof action.onClick === "function") {
          let result;
          try {
            result = await action.onClick();
          } catch (error) {
            result = undefined;
          }
          if (result === false) return;
        }
        if (action.close !== false) close(before);
      });
      actionButtons.push(button);
      footer.appendChild(button);
    });

    dialog.appendChild(header);
    dialog.appendChild(bodyEl);
    dialog.appendChild(footer);
    overlay.appendChild(dialog);

    function getFocusable() {
      return Array.from(
        dialog.querySelectorAll(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        )
      ).filter((el) => el.offsetParent !== null);
    }

    function onKeydown(event) {
      if (event.key === "Escape") {
        event.preventDefault();
        close(null);
        return;
      }
      if (event.key !== "Tab") return;
      const focusable = getFocusable();
      if (!focusable.length) {
        event.preventDefault();
        dialog.focus();
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && (document.activeElement === first || document.activeElement === dialog)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    function close(value) {
      if (closed) return;
      closed = true;
      document.removeEventListener("keydown", onKeydown, true);
      overlay.remove();
      if (current && current.overlay === overlay) current = null;
      if (previousFocus && typeof previousFocus.focus === "function" && document.contains(previousFocus)) {
        previousFocus.focus();
      }
      resolve(value);
    }

    overlay.addEventListener("mousedown", (event) => {
      if (event.target === overlay) close(null);
    });

    document.addEventListener("keydown", onKeydown, true);

    const mount = document.getElementById("modal-root") || document.body;
    mount.appendChild(overlay);
    current = { overlay, close };

    const preferred = actionButtons[0] || closeBtn;
    window.requestAnimationFrame(() => {
      if (closed) return;
      preferred.focus();
    });
  });
}
