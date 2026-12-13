import { Ajv2020 } from "ajv/dist/2020.js";
import { z } from "zod";

import { names, type ContentBundle } from "./content.js";
import { defineTool, type ToolDefinition } from "./tools.js";

/**
 * Limits on caller-supplied input (threat model rows 2 and 3). The hosted
 * service also caps the request body; these protect every deployment.
 */
export const INPUT_LIMITS = {
  depth: 16,
  stringBytes: 32 * 1024,
  totalBytes: 64 * 1024,
} as const;

const STRUCTURE_NOTE =
  "Checks structure only. The priozar CLI also applies cross-field rules and checks against your project's state.";

/** Walks the value without recursion so hostile nesting cannot blow the stack. */
function assertWithinLimits(value: unknown): void {
  const pending: { value: unknown; depth: number }[] = [{ value, depth: 1 }];
  let bytes = 0;
  const count = (text: string) => {
    const size = Buffer.byteLength(text, "utf8");
    if (size > INPUT_LIMITS.stringBytes) {
      throw new Error(
        `A string exceeds ${INPUT_LIMITS.stringBytes} bytes. Nothing was validated.`,
      );
    }
    bytes += size;
  };
  let next = pending.pop();
  while (next) {
    if (next.depth > INPUT_LIMITS.depth) {
      throw new Error(
        `Input nests deeper than ${INPUT_LIMITS.depth} levels. Nothing was validated.`,
      );
    }
    if (typeof next.value === "string") {
      count(next.value);
    } else if (next.value !== null && typeof next.value === "object") {
      for (const [key, child] of Object.entries(next.value)) {
        count(key);
        pending.push({ value: child, depth: next.depth + 1 });
      }
    } else {
      bytes += 8;
    }
    if (bytes > INPUT_LIMITS.totalBytes) {
      throw new Error(
        `Input exceeds ${INPUT_LIMITS.totalBytes} bytes. Nothing was validated.`,
      );
    }
    next = pending.pop();
  }
}

export function createInputTools(bundle: ContentBundle): ToolDefinition[] {
  // Bundled schemas only: callers can never supply a schema or pattern.
  // allErrors stays off so hostile input cannot multiply the work.
  const ajv = new Ajv2020({ strict: false, validateFormats: false });
  const validators = new Map(
    bundle.schemas.map((item) => [item.id, ajv.compile(item.schema)]),
  );
  const schemaIds = names(bundle.schemas.map((item) => item.id));
  const agents = names([
    ...new Set(bundle.instructions.map((item) => item.agent)),
  ]);

  return [
    defineTool({
      name: "validate_input",
      title: "Validate a Priozar command input",
      description:
        "Check a JSON object against one Priozar input schema and report the first structural problem. Nothing is stored.",
      inputShape: {
        schema: z.enum(schemaIds),
        input: z.record(z.string(), z.unknown()),
      },
      run(args) {
        assertWithinLimits(args.input);
        const validate = validators.get(String(args.schema));
        if (!validate) throw new Error("Unknown schema.");
        const valid = validate(args.input) === true;
        return JSON.stringify(
          {
            valid,
            errors: valid
              ? []
              : (validate.errors ?? []).slice(0, 20).map((error) => ({
                  path: error.instancePath || "/",
                  message: error.message ?? "is invalid",
                })),
            note: STRUCTURE_NOTE,
          },
          null,
          2,
        );
      },
    }),
    defineTool({
      name: "generate_agent_instructions",
      title: "Generate agent instruction files",
      description:
        "Return the instruction files that Priozar setup writes for a coding agent. Nothing is written; save them yourself or run priozar check --install.",
      inputShape: {
        agent: z.enum(agents),
        stateDirectory: z.enum([".priozar", ".autoforge"]).default(".priozar"),
      },
      run(args) {
        const match = bundle.instructions.find(
          (item) =>
            item.agent === args.agent &&
            item.stateDirectory === args.stateDirectory,
        );
        if (!match) throw new Error("Not found in the content bundle.");
        return JSON.stringify(
          {
            ...match,
            note: `If a file already exists, add the managed block between its priozar markers without replacing your own text. "priozar check --install --agent ${match.agent}" does this safely.`,
          },
          null,
          2,
        );
      },
    }),
  ];
}
