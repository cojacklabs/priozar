/**
 * ChatGPT reads the start of the server instructions first, so the opening 512
 * characters are self-contained: what this is, that it is read-only, and where
 * to begin.
 */
export const SERVER_INSTRUCTIONS = [
  "Priozar is a framework that gives AI coding agents persistent project memory, scoped context, decisions and validation.",
  "This server is read-only. It never changes files or stores anything you send.",
  "Start with priozar_about, then list_doctrines, get_setup_guide and get_cli_reference to learn how to use Priozar. For upgrades call get_upgrade_guide. If unavailable, use get_cli_reference with section upgrading, or /upgrade.md on the Priozar guide site.",
].join(" ");

/** For the local server, which runs a project on the user's machine. */
export const LOCAL_SERVER_INSTRUCTIONS = [
  "Priozar keeps this project's plan, decisions and work scope in its repository.",
  "These tools run the project on the user's machine and some of them change files.",
  "Start with project_status. If the project is not attached, ask the user, then run project_attach.",
  "Before editing: add_work if needed, start_work, build_context, and check_path for each file.",
  "After: quality_gate, record_decision naming the work in relatedWork, then finish_work.",
  "Where a tool's output names a priozar command, use the matching tool instead.",
].join(" ");
