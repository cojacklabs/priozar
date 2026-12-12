/**
 * ChatGPT reads the start of the server instructions first, so the opening 512
 * characters are self-contained: what this is, that it is read-only, and where
 * to begin.
 */
export const SERVER_INSTRUCTIONS = [
  "Priozar is a framework that gives AI coding agents persistent project memory, scoped context, decisions and validation.",
  "This server is read-only. It never changes files or stores anything you send.",
  "Start with priozar_about, then list_doctrines, get_setup_guide and get_cli_reference to learn how to use Priozar.",
].join(" ");
