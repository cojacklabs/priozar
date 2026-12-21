import { createHash } from "node:crypto";
import { lstat, readFile } from "node:fs/promises";
import path from "node:path";
import { z } from "zod";
import type { LogWriter } from "../core/logger.js";
import {
  MEMORY_SCHEMA_VERSION,
  memoryItemSchema,
  type MemoryItem,
} from "./schema.js";
import {
  checkedMemoryItem,
  createMemoryItem,
  MemoryRefusal,
  scanMemoryValue,
  type SkippedMemoryItem,
} from "./store.js";

const maxBytes = 2 * 1024 * 1024;
const invalid =
  "Expected a Markdown or text note, JSON memory records, or a selected assistant message. Run priozar memory import --help.";
const fields = memoryItemSchema.shape;
const noteSchema = z.object({
  schemaVersion: z
    .literal(MEMORY_SCHEMA_VERSION)
    .default(MEMORY_SCHEMA_VERSION),
  title: fields.title.trim().min(1),
  body: fields.body.trim().min(1),
  kind: fields.kind.default("learning"),
  scope: z.enum(["project", "organization"]).default("project"),
  sensitivity: z.literal("normal").default("normal"),
  references: fields.references,
});

function digest(text: string) {
  return createHash("sha256").update(text).digest("hex");
}

function object(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function checkScope(value: unknown) {
  if (
    object(value) &&
    (value.scope === "person" || value.sensitivity === "personal")
  )
    throw new MemoryRefusal(
      "Private memory cannot be imported into a project.",
    );
}

function assistantNote(data: Record<string, unknown>, selection: string) {
  let message: unknown;
  let record: number;
  const list = data.messages ?? data.chat_messages;
  if (Array.isArray(list) && /^[1-9]\d*$/.test(selection)) {
    record = Number(selection);
    message = list[record - 1];
  } else if (object(data.mapping) && Object.hasOwn(data.mapping, selection)) {
    const node = data.mapping[selection];
    record = Object.keys(data.mapping).indexOf(selection) + 1;
    if (object(node)) message = node.message;
  } else
    throw new MemoryRefusal(
      "Select a message number or mapping node ID from one conversation.",
    );
  if (!object(message)) throw new MemoryRefusal("No such message.");
  checkScope(message);
  const author = object(message.author) ? message.author.role : undefined;
  if ((message.role ?? message.sender ?? author) !== "assistant")
    throw new MemoryRefusal("Select an assistant response only.");
  const content = message.content;
  let body = message.text ?? content;
  if (
    object(content) &&
    content.content_type === "text" &&
    Array.isArray(content.parts) &&
    content.parts.every((part) => typeof part === "string")
  )
    body = content.parts.join("\n");
  if (
    Array.isArray(body) &&
    body.every(
      (part) =>
        object(part) && part.type === "text" && typeof part.text === "string",
    )
  )
    body = body.map((part) => part.text).join("\n");
  if (typeof body !== "string")
    throw new MemoryRefusal("Only text responses can be imported.");
  return {
    format: "assistant",
    record,
    notes: [{ title: "Assistant response " + record, body }],
  } as const;
}

function decode(file: string, text: string, selection: string | undefined) {
  const ext = path.extname(file).toLowerCase();
  if (ext !== ".json") {
    if (selection !== undefined || ![".md", ".markdown", ".txt"].includes(ext))
      throw new MemoryRefusal(invalid);
    const heading = ext === ".txt" ? undefined : /^#\s+([^\n]+)/.exec(text);
    return {
      format: ext === ".txt" ? "text" : "markdown",
      record: 1,
      notes: [
        {
          title: heading?.[1] ?? text.split("\n")[0]?.slice(0, 120),
          body: text,
        },
      ],
    } as const;
  }
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new MemoryRefusal("Invalid JSON. No items written.");
  }
  checkScope(data);
  if (selection !== undefined) {
    if (!object(data)) throw new MemoryRefusal(invalid);
    return assistantNote(data, selection);
  }
  if (
    object(data) &&
    ("messages" in data || "chat_messages" in data || "mapping" in data)
  )
    throw new MemoryRefusal("Select one assistant response with --message.");
  const records = object(data) && "items" in data ? data.items : data;
  const notes = Array.isArray(records) ? records : [records];
  if (notes.length < 1 || notes.length > 100)
    throw new MemoryRefusal("Import 1 to 100 notes at a time.");
  return { format: "json", record: 1, notes } as const;
}

interface ImportRequest {
  root: string;
  file: string;
  message: string | undefined;
  apply: boolean;
  existing: MemoryItem[];
  skipped: SkippedMemoryItem[];
  output: LogWriter;
}

export async function importMemory({
  root,
  file,
  message,
  apply,
  existing,
  skipped,
  output,
}: ImportRequest) {
  const stat = await lstat(file);
  if (!stat.isFile() || stat.size > maxBytes)
    throw new MemoryRefusal("Select a regular file of at most 2 MiB.");
  const bytes = await readFile(file);
  let text: string;
  try {
    text = new TextDecoder("utf-8", { fatal: true }).decode(bytes).trim();
  } catch {
    throw new MemoryRefusal("Expected UTF-8 text.");
  }
  if (!text || text.includes("\0") || bytes.length > maxBytes)
    throw new MemoryRefusal(invalid);
  const sourceSha256 = createHash("sha256").update(bytes).digest("hex");
  const { format, record, notes } = decode(file, text, message);
  const now = new Date().toISOString();
  const seen = new Set<string>();
  const taken = new Set(skipped.map((s) => s.file));
  const pending: MemoryItem[] = [];
  let duplicates = 0;
  // Validate the entire selected batch before any preview or write. Never inherit trust.
  for (const [index, raw] of notes.entries()) {
    if (scanMemoryValue(raw))
      throw new MemoryRefusal("Secret detected in import. No items written.");
    if (
      object(raw) &&
      ("messages" in raw || "chat_messages" in raw || "mapping" in raw)
    )
      throw new MemoryRefusal(
        "Select one assistant response from a single conversation.",
      );
    const parsed = noteSchema.safeParse(raw);
    if (!parsed.success)
      throw new MemoryRefusal(
        "Invalid or private memory at record " + (index + 1) + ". " + invalid,
      );
    const note = parsed.data;
    if (/[\p{Cc}\p{Cf}]/u.test(note.title))
      throw new MemoryRefusal("Invalid title at record " + (index + 1) + ".");
    const id = "memory.import-" + digest(JSON.stringify(note));
    const item = checkedMemoryItem({
      ...note,
      schemaVersion: MEMORY_SCHEMA_VERSION,
      id,
      status: "proposed",
      provenance: {
        type: "import",
        format,
        sourceSha256,
        record: record + index,
      },
      createdAt: now,
      updatedAt: now,
    });
    if (taken.has(id + ".json"))
      throw new MemoryRefusal(
        "An unreadable file occupies an import ID. Check memory list.",
      );
    const matches = existing.filter((entry) => entry.id === id);
    if (
      matches.length > 1 ||
      matches.some(
        (entry) =>
          JSON.stringify(noteSchema.parse(entry)) !== JSON.stringify(note),
      )
    )
      throw new MemoryRefusal("Conflicting import ID. Check memory list.");
    if (matches.length || seen.has(id)) {
      duplicates++;
      continue;
    }
    seen.add(id);
    pending.push(item);
  }
  if (!apply) {
    output.stdout(
      JSON.stringify(
        { preview: true, proposals: pending, duplicates },
        null,
        2,
      ),
    );
    return;
  }
  let written = 0;
  for (const item of pending) {
    try {
      await createMemoryItem(root, item);
    } catch {
      output.stderr(
        "Import stopped after " +
          written +
          " of " +
          pending.length +
          " writes. Check memory list and retry.",
      );
      throw new MemoryRefusal(
        "Could not create a proposal. No files were overwritten.",
      );
    }
    written++;
    output.stdout(item.id + "  proposed");
  }
  output.stdout(
    "Proposed: " + written + ". Duplicates skipped: " + duplicates + ".",
  );
}
