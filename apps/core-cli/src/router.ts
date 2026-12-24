import { EXIT_CODE, type ExitCode } from "../../../src/core/errors.js";
import type { LogWriter } from "../../../src/core/logger.js";
import { PRIOZAR_HELP, PRIOZAR_OVERVIEW } from "./help.js";
import { findCommand, helpFor, wantsHelp } from "./help/index.js";

export type CliOutput = LogWriter;

export interface CliDependencies {
  output: CliOutput;
  version: string;
  launchAgent?(args: readonly string[]): Promise<ExitCode | undefined>;
  commands: {
    add(args: readonly string[]): Promise<ExitCode>;
    login?(args: readonly string[]): Promise<ExitCode>;
    logout?(args: readonly string[]): Promise<ExitCode>;
    whoami?(args: readonly string[]): Promise<ExitCode>;
    cloud?(args: readonly string[]): Promise<ExitCode>;
    artifact?(args: readonly string[]): Promise<ExitCode>;
    check(args: readonly string[]): Promise<ExitCode>;
    context(args: readonly string[]): Promise<ExitCode>;
    decide(args: readonly string[]): Promise<ExitCode>;
    design(args: readonly string[]): Promise<ExitCode>;
    doctrine(args: readonly string[]): Promise<ExitCode>;
    doctor(args: readonly string[]): Promise<ExitCode>;
    done(args: readonly string[]): Promise<ExitCode>;
    gate(args: readonly string[]): Promise<ExitCode>;
    init(args: readonly string[]): Promise<ExitCode>;
    intent?(args: readonly string[]): Promise<ExitCode>;
    research?(args: readonly string[]): Promise<ExitCode>;
    knowledge?(args: readonly string[]): Promise<ExitCode>;
    planning?(args: readonly string[]): Promise<ExitCode>;
    workflow?(args: readonly string[]): Promise<ExitCode>;
    orchestrate?(args: readonly string[]): Promise<ExitCode>;
    pause?(args: readonly string[]): Promise<ExitCode>;
    schemas?(args: readonly string[]): Promise<ExitCode>;
    contract?(args: readonly string[]): Promise<ExitCode>;
    projects?(args: readonly string[]): Promise<ExitCode>;
    attach?(args: readonly string[]): Promise<ExitCode>;
    detach?(args: readonly string[]): Promise<ExitCode>;
    agents?(args: readonly string[]): Promise<ExitCode>;
    assets?(args: readonly string[]): Promise<ExitCode>;
    bootstrap?(args: readonly string[]): Promise<ExitCode>;
    constitution?(args: readonly string[]): Promise<ExitCode>;
    profile?(args: readonly string[]): Promise<ExitCode>;
    audit?(args: readonly string[]): Promise<ExitCode>;
    domain?(args: readonly string[]): Promise<ExitCode>;
    changelog?(args: readonly string[]): Promise<ExitCode>;
    upgrade?(args: readonly string[]): Promise<ExitCode>;
    onboard?(args: readonly string[]): Promise<ExitCode>;
    handoff?(args: readonly string[]): Promise<ExitCode>;
    memory?(args: readonly string[]): Promise<ExitCode>;
    learning?(args: readonly string[]): Promise<ExitCode>;
    strategy?(args: readonly string[]): Promise<ExitCode>;
    update?(args: readonly string[]): Promise<ExitCode>;
    trace?(args: readonly string[]): Promise<ExitCode>;
    evidence?(args: readonly string[]): Promise<ExitCode>;
    twin?(args: readonly string[]): Promise<ExitCode>;
    recap(args: readonly string[]): Promise<ExitCode>;
    resume?(args: readonly string[]): Promise<ExitCode>;
    start(args: readonly string[]): Promise<ExitCode>;
    status(args: readonly string[]): Promise<ExitCode>;
    tui(args: readonly string[]): Promise<ExitCode>;
    why(args: readonly string[]): Promise<ExitCode>;
  };
}

function rejectUnexpectedArguments(
  command: string,
  args: readonly string[],
  output: CliOutput,
): ExitCode | undefined {
  if (args.length === 0) {
    return undefined;
  }

  output.stderr(`Command "${command}" does not accept arguments.`);
  return EXIT_CODE.usage;
}

export async function runCli(
  args: readonly string[],
  dependencies: CliDependencies,
): Promise<ExitCode> {
  const [command, ...commandArgs] = args;

  if (command === "help" && commandArgs.length > 0 && !wantsHelp(commandArgs)) {
    const [topic, ...rest] = commandArgs;
    if (topic === "--all" && rest.length === 0) {
      dependencies.output.stdout(PRIOZAR_HELP);
      return EXIT_CODE.success;
    }
    const text = topic ? helpFor(topic, rest) : undefined;
    if (text !== undefined) {
      dependencies.output.stdout(text);
      return EXIT_CODE.success;
    }
    dependencies.output.stderr(`No help for "${commandArgs.join(" ")}".`);
    dependencies.output.stderr('Run "priozar help" for the command list.');
    return EXIT_CODE.usage;
  }

  const entry = command ? findCommand(command) : undefined;
  if (entry && command && wantsHelp(commandArgs, entry)) {
    dependencies.output.stdout(helpFor(command, commandArgs) ?? "");
    return EXIT_CODE.success;
  }

  switch (command) {
    case "help":
    case "-h":
    case "--help": {
      const rejected = rejectUnexpectedArguments(
        command ?? "help",
        commandArgs,
        dependencies.output,
      );
      if (rejected !== undefined) {
        return rejected;
      }

      dependencies.output.stdout(PRIOZAR_OVERVIEW);
      return EXIT_CODE.success;
    }

    case undefined: {
      const launched = await dependencies.launchAgent?.([]);
      return launched ?? dependencies.commands.status([]);
    }

    case "credentials": {
      const launched = await dependencies.launchAgent?.([
        "credentials",
        ...commandArgs,
      ]);
      if (launched !== undefined) return launched;
      dependencies.output.stderr(
        "Priozar Agent is unavailable. Install @cojacklabs/priozar-agent to use credentials.",
      );
      return EXIT_CODE.invalidState;
    }

    case "version":
    case "-v":
    case "--version": {
      const rejected = rejectUnexpectedArguments(
        command,
        commandArgs,
        dependencies.output,
      );
      if (rejected !== undefined) {
        return rejected;
      }

      dependencies.output.stdout(`Priozar ${dependencies.version}`);
      return EXIT_CODE.success;
    }

    case "init":
      return dependencies.commands.init(commandArgs);

    case "intent":
      return dependencies.commands.intent
        ? dependencies.commands.intent(commandArgs)
        : EXIT_CODE.usage;

    case "artifact":
      return dependencies.commands.artifact
        ? dependencies.commands.artifact(commandArgs)
        : EXIT_CODE.usage;

    case "research":
      return dependencies.commands.research
        ? dependencies.commands.research(commandArgs)
        : EXIT_CODE.usage;

    case "knowledge":
      return dependencies.commands.knowledge
        ? dependencies.commands.knowledge(commandArgs)
        : EXIT_CODE.usage;

    case "constitution":
      return dependencies.commands.constitution
        ? dependencies.commands.constitution(commandArgs)
        : EXIT_CODE.usage;

    case "profile":
      return dependencies.commands.profile
        ? dependencies.commands.profile(commandArgs)
        : EXIT_CODE.usage;

    case "audit":
      return dependencies.commands.audit
        ? dependencies.commands.audit(commandArgs)
        : EXIT_CODE.usage;

    case "domain":
      return dependencies.commands.domain
        ? dependencies.commands.domain(commandArgs)
        : EXIT_CODE.usage;

    case "changelog":
      return dependencies.commands.changelog
        ? dependencies.commands.changelog(commandArgs)
        : EXIT_CODE.usage;

    case "upgrade":
      return dependencies.commands.upgrade
        ? dependencies.commands.upgrade(commandArgs)
        : EXIT_CODE.usage;

    case "onboard":
      return dependencies.commands.onboard
        ? dependencies.commands.onboard(commandArgs)
        : EXIT_CODE.usage;

    case "handoff":
      return dependencies.commands.handoff
        ? dependencies.commands.handoff(commandArgs)
        : EXIT_CODE.usage;

    case "memory":
      return dependencies.commands.memory
        ? dependencies.commands.memory(commandArgs)
        : EXIT_CODE.usage;

    case "learning":
      return dependencies.commands.learning
        ? dependencies.commands.learning(commandArgs)
        : EXIT_CODE.usage;

    case "strategy":
      return dependencies.commands.strategy
        ? dependencies.commands.strategy(commandArgs)
        : EXIT_CODE.usage;

    case "update":
      return dependencies.commands.update
        ? dependencies.commands.update(commandArgs)
        : EXIT_CODE.usage;

    case "trace":
      return dependencies.commands.trace
        ? dependencies.commands.trace(commandArgs)
        : EXIT_CODE.usage;

    case "evidence":
      return dependencies.commands.evidence
        ? dependencies.commands.evidence(commandArgs)
        : EXIT_CODE.usage;

    case "twin":
      return dependencies.commands.twin
        ? dependencies.commands.twin(commandArgs)
        : EXIT_CODE.usage;

    case "workflow":
      return dependencies.commands.workflow
        ? dependencies.commands.workflow(commandArgs)
        : EXIT_CODE.usage;

    case "orchestrate":
      return dependencies.commands.orchestrate
        ? dependencies.commands.orchestrate(commandArgs)
        : EXIT_CODE.usage;

    case "schemas":
      return dependencies.commands.schemas
        ? dependencies.commands.schemas(commandArgs)
        : EXIT_CODE.usage;

    case "contract":
      return dependencies.commands.contract
        ? dependencies.commands.contract(commandArgs)
        : EXIT_CODE.usage;

    case "projects":
      return dependencies.commands.projects
        ? dependencies.commands.projects(commandArgs)
        : EXIT_CODE.usage;

    case "attach":
      return dependencies.commands.attach
        ? dependencies.commands.attach(commandArgs)
        : EXIT_CODE.usage;

    case "detach":
      return dependencies.commands.detach
        ? dependencies.commands.detach(commandArgs)
        : EXIT_CODE.usage;

    case "agents":
      return dependencies.commands.agents
        ? dependencies.commands.agents(commandArgs)
        : EXIT_CODE.usage;

    case "assets":
      return dependencies.commands.assets
        ? dependencies.commands.assets(commandArgs)
        : EXIT_CODE.usage;

    case "bootstrap":
      return dependencies.commands.bootstrap
        ? dependencies.commands.bootstrap(commandArgs)
        : EXIT_CODE.usage;

    case "planning":
      return dependencies.commands.planning
        ? dependencies.commands.planning(commandArgs)
        : EXIT_CODE.usage;

    case "login":
    case "logout":
    case "whoami":
    case "cloud":
      return dependencies.commands[command]
        ? dependencies.commands[command](commandArgs)
        : EXIT_CODE.usage;

    case "add":
      return dependencies.commands.add(commandArgs);

    case "check":
      return dependencies.commands.check(commandArgs);

    case "context":
      return dependencies.commands.context(commandArgs);

    case "decide":
      return dependencies.commands.decide(commandArgs);

    case "design":
      return dependencies.commands.design(commandArgs);

    case "doctrine":
      return dependencies.commands.doctrine(commandArgs);

    case "start":
      return dependencies.commands.start(commandArgs);

    case "pause":
      return dependencies.commands.pause
        ? dependencies.commands.pause(commandArgs)
        : EXIT_CODE.usage;

    case "resume":
      return dependencies.commands.resume
        ? dependencies.commands.resume(commandArgs)
        : EXIT_CODE.usage;

    case "status":
      return dependencies.commands.status(commandArgs);

    case "recap":
      return dependencies.commands.recap(commandArgs);

    case "tui":
      return dependencies.commands.tui(commandArgs);

    case "why":
      return dependencies.commands.why(commandArgs);

    case "doctor":
      return dependencies.commands.doctor(commandArgs);

    case "done":
      return dependencies.commands.done(commandArgs);

    case "gate":
      return dependencies.commands.gate(commandArgs);

    default:
      dependencies.output.stderr(`Unknown command: ${command}`);
      dependencies.output.stderr('Run "priozar help" for usage.');
      return EXIT_CODE.usage;
  }
}
