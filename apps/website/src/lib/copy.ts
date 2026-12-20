const RESET_MS = 2000;

const ICONS = {
  copy: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1"/>',
  check: '<path d="M4 12.5 9.5 18 20 6"/>',
  cross: '<path d="M6 6l12 12M18 6 6 18"/>',
};

/** Show the action label on the homepage and keep it accessible elsewhere. */
function show(
  button: HTMLButtonElement,
  icon: keyof typeof ICONS,
  name: string,
  visible = false,
): void {
  button.title = name;
  button.innerHTML = `<svg data-icon="${icon}" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[icon]}</svg><span class="${visible ? "label" : "sr-only"}">${name}</span>`;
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
    const prompt = block.hasAttribute("data-prompt");
    const reset = () =>
      show(button, "copy", prompt ? "Copy prompt" : "Copy", prompt);
    reset();
    // Announces the result to screen readers.
    button.setAttribute("aria-live", "polite");
    button.addEventListener("click", async () => {
      try {
        await clipboard.writeText((block.textContent ?? "").trim());
        show(button, "check", "Copied", prompt);
      } catch {
        show(
          button,
          "cross",
          prompt ? "Select the text to copy" : "Copy failed",
          prompt,
        );
      }
      setTimeout(reset, RESET_MS);
    });
    block.replaceWith(wrapper);
    wrapper.append(block, button);
  }
}
