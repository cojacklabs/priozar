const RESET_MS = 2000;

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
    button.textContent = "Copy";
    // Announces the result to screen readers.
    button.setAttribute("aria-live", "polite");
    button.addEventListener("click", async () => {
      try {
        await clipboard.writeText((block.textContent ?? "").trim());
        button.textContent = "Copied";
      } catch {
        button.textContent = "Copy failed";
      }
      setTimeout(() => (button.textContent = "Copy"), RESET_MS);
    });
    block.replaceWith(wrapper);
    wrapper.append(block, button);
  }
}
