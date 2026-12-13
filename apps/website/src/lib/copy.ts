const RESET_MS = 2000;

const ICONS = {
  copy: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1"/>',
  check: '<path d="M4 12.5 9.5 18 20 6"/>',
  cross: '<path d="M6 6l12 12M18 6 6 18"/>',
};

/** The icon carries the meaning on screen; the hidden text names it. */
function show(
  button: HTMLButtonElement,
  icon: keyof typeof ICONS,
  name: string,
): void {
  button.title = name;
  button.innerHTML = `<svg data-icon="${icon}" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[icon]}</svg><span class="sr-only">${name}</span>`;
}

/**
 * Puts a copy button on every code block. It runs in the browser, so without
 * scripts there is no button that would do nothing.
 */
export function addCopyButtons(
  root: Pick<Document, "querySelectorAll" | "createElement">,
  clipboard: Pick<Clipboard, "writeText">,
): void {
  for (const block of root.querySelectorAll("pre")) {
    const wrapper = root.createElement("div");
    wrapper.className = "copyable";
    const button = root.createElement("button");
    button.type = "button";
    show(button, "copy", "Copy");
    // Announces the result to screen readers.
    button.setAttribute("aria-live", "polite");
    button.addEventListener("click", async () => {
      try {
        await clipboard.writeText((block.textContent ?? "").trim());
        show(button, "check", "Copied");
      } catch {
        show(button, "cross", "Copy failed");
      }
      setTimeout(() => show(button, "copy", "Copy"), RESET_MS);
    });
    block.replaceWith(wrapper);
    wrapper.append(block, button);
  }
}
