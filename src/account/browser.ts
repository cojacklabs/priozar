import { spawn } from "node:child_process";

/**
 * An address a terminal can open on Cmd+click or Ctrl+click (the OSC 8
 * hyperlink). Terminals without it show the address alone. Only pass a checked
 * address with no control characters.
 */
export function link(
  url: string,
  terminal = Boolean(process.stdout.isTTY),
): string {
  return terminal ? `\x1b]8;;${url}\x1b\\${url}\x1b]8;;\x1b\\` : url;
}

/**
 * Opens a page in the default browser. The address is one argument to a fixed
 * program, never part of a shell command.
 */
export function openInBrowser(url: string): void {
  const [program, args] =
    process.platform === "darwin"
      ? ["open", [url]]
      : process.platform === "win32"
        ? ["rundll32", ["url.dll,FileProtocolHandler", url]]
        : ["xdg-open", [url]];
  const child = spawn(program as string, args as string[], {
    stdio: "ignore",
    detached: true,
  });
  // The link is already printed, so a missing browser is not an error.
  child.on("error", () => {});
  child.unref();
}

/**
 * Opens the page when Enter is pressed, only at a real terminal. Returns how to
 * stop waiting, or null when there is no terminal to press Enter in.
 */
export function openOnEnter(url: string): (() => void) | null {
  if (!process.stdin.isTTY || !process.stdout.isTTY) return null;
  const open = () => openInBrowser(url);
  process.stdin.once("data", open);
  return () => {
    process.stdin.off("data", open);
    process.stdin.pause();
  };
}

/**
 * For a command with nothing else to wait for: opens the page once Enter is
 * pressed, then lets the command end. Null when there is no terminal.
 */
export function openAfterEnter(url: string): Promise<void> | null {
  if (!process.stdin.isTTY || !process.stdout.isTTY) return null;
  return new Promise((resolve) => {
    const finish = (pressed: boolean) => {
      process.stdin.off("data", onData);
      process.stdin.off("end", onEnd);
      process.stdin.pause();
      if (pressed) openInBrowser(url);
      resolve();
    };
    const onData = () => finish(true);
    const onEnd = () => finish(false);
    process.stdin.on("data", onData);
    process.stdin.on("end", onEnd);
    process.stdin.resume();
  });
}
