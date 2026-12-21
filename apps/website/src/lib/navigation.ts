import { addCopyButtons } from "./copy.js";

// Astro keeps document alive across visits and swaps in a new body.
// Repeated events for the same body must not duplicate controls or listeners.
const initialized = new WeakSet<HTMLElement>();

export function enhancePage(
  root: Document,
  clipboard: Pick<Clipboard, "writeText">,
) {
  if (initialized.has(root.body)) return;
  initialized.add(root.body);

  // Let the browser open raw guides directly, including links from Markdown.
  for (const link of root.querySelectorAll<HTMLAnchorElement>("a[href]")) {
    if (/\.(md|txt)$/i.test(link.pathname))
      link.setAttribute("data-astro-reload", "");
  }
  addCopyButtons(root, clipboard);

  for (const group of root.querySelectorAll<HTMLElement>(
    "#connect, .install-options",
  )) {
    const panels = Array.from(group.querySelectorAll<HTMLElement>(".client"));
    if (!panels.length) continue;
    let tabs = group.querySelector<HTMLElement>(".tabs");
    if (!tabs) {
      // Quickstart is also distributed as plain Markdown.
      tabs = root.createElement("div");
      tabs.className = "tabs";
      tabs.setAttribute("role", "group");
      tabs.setAttribute("aria-label", "Package manager");
      for (const panel of panels) {
        const button = root.createElement("button");
        button.type = "button";
        button.textContent = panel.querySelector("h3")!.textContent;
        tabs.append(button);
      }
      panels[0]!.before(tabs);
    }
    const buttons = tabs.querySelectorAll("button");
    if (buttons.length !== panels.length) continue;
    const select = (index: number) => {
      buttons.forEach((button, i) =>
        button.setAttribute("aria-pressed", String(i === index)),
      );
      panels.forEach((panel, i) => {
        panel.hidden = i !== index;
      });
    };
    buttons.forEach((button, i) =>
      button.addEventListener("click", () => select(i)),
    );
    select(0);
    group.classList.add("enhanced");
  }
}
