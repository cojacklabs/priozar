import { describe, expect, it } from "vitest";

import {
  commentPortion,
  commentSyntaxFor,
  SOURCE_EXTENSIONS,
} from "../src/quality/comments.js";

function comment(file: string, line: string): string | undefined {
  const syntax = commentSyntaxFor(file);
  if (!syntax) throw new Error(`no syntax for ${file}`);
  return commentPortion(line, syntax);
}

describe("comment syntax by file type", () => {
  it.each([
    ["app.py", "x = 1  # TODO fix"],
    ["app.rb", "x = 1 # TODO fix"],
    ["run.sh", "make # TODO fix"],
    ["query.sql", "select 1 -- TODO fix"],
    ["init.lua", "local x = 1 -- TODO fix"],
    ["Main.hs", "main = pure () -- TODO fix"],
    ["core.clj", "(def x 1) ; TODO fix"],
    ["page.html", "<p>x</p> <!-- TODO fix -->"],
    ["App.vue", "<!-- TODO fix -->"],
    ["App.svelte", "let x = 1; // TODO fix"],
    ["main.dart", "var x = 1; // TODO fix"],
    ["main.c", "int x; /* TODO fix */"],
    ["main.cpp", "int x; // TODO fix"],
    ["Main.scala", "val x = 1 // TODO fix"],
    ["app.ex", "x = 1 # TODO fix"],
    ["index.php", "$x = 1; # TODO fix"],
    ["a.ts", " * TODO fix"],
  ])("finds the comment in %s", (file, line) => {
    expect(comment(file, line)).toMatch(/TODO fix/);
  });

  it.each([
    ["app.py", 'url = "see # TODO"'],
    ["app.py", "tag = 'a#b'"],
    ["a.ts", 'const url = "http://x.test/TODO"'],
    ["a.ts", "const todo = 1;"],
    ["query.sql", "select 'a -- b'"],
    ["core.clj", '(def s "a ; TODO")'],
  ])("does not read a marker inside code in %s", (file, line) => {
    const found = comment(file, line);
    expect(found === undefined || !/TODO/.test(found)).toBe(true);
  });

  it("covers the stacks the audit found missing", () => {
    for (const extension of [
      "dart",
      "c",
      "cpp",
      "scala",
      "ex",
      "sql",
      "vue",
      "svelte",
    ]) {
      expect(SOURCE_EXTENSIONS).toContain(extension);
    }
  });

  it("has no syntax for a file it does not know", () => {
    expect(commentSyntaxFor("notes.txt")).toBeUndefined();
    expect(commentSyntaxFor("Makefile")).toBeUndefined();
  });
});
