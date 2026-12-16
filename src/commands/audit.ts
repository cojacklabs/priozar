import { EXIT_CODE, PriozarError, type ExitCode } from "../core/errors.js";
import type { LogWriter } from "../core/logger.js";
import { discoverProjectRoot } from "../core/project.js";
import { checkProjectProfile } from "../profile/check.js";

export interface AuditCommandOptions {
  args: readonly string[];
  output: LogWriter;
  startDirectory: string;
}

export async function runAuditCommand(
  options: AuditCommandOptions,
): Promise<ExitCode> {
  const { args, output } = options;
  const json = args.length === 1 && args[0] === "--json";
  if (args.length > 0 && !json) {
    output.stderr("Usage: priozar audit [--json]");
    return EXIT_CODE.usage;
  }
  const project = await discoverProjectRoot({
    startDirectory: options.startDirectory,
  });
  let results;
  try {
    results = await checkProjectProfile(project.path);
  } catch (error) {
    if (!(error instanceof PriozarError)) throw error;
    output.stderr(error.message);
    return error.exitCode;
  }
  if (!results) {
    output.stderr("This project has no profile. Run `priozar profile apply`.");
    return EXIT_CODE.notFound;
  }
  output.stdout(
    json
      ? JSON.stringify(results, null, 2)
      : results
          .map(
            (item) =>
              `[${item.result.toUpperCase()}] ${item.ruleId} (${item.level}): ${item.reason}`,
          )
          .join("\n") || "The profile has no rules to check.",
  );
  return results.some((item) => item.result === "fail")
    ? EXIT_CODE.conflict
    : EXIT_CODE.success;
}
