/**
 * Comment syntax by file type. Comment governance looks for follow-up markers
 * only inside comments, so it has to know how each language writes one.
 */

type Marker = "//" | "/*" | "#" | "--" | ";" | "<!--" | "%";

interface CommentSyntax {
  /** Tokens that start a comment, wherever they appear outside a string. */
  markers: readonly Marker[];
  /** Quote characters that open a string. */
  quotes: string;
  /** A line that starts with `*` continues a block comment. */
  blockContinuation: boolean;
}

const C_LIKE: CommentSyntax = {
  markers: ["//", "/*"],
  quotes: "\"'`",
  blockContinuation: true,
};
const HASH: CommentSyntax = {
  markers: ["#"],
  quotes: "\"'",
  blockContinuation: false,
};
const DASH: CommentSyntax = {
  markers: ["--", "/*"],
  quotes: "\"'",
  blockContinuation: true,
};
const SEMICOLON: CommentSyntax = {
  markers: [";"],
  quotes: '"',
  blockContinuation: false,
};
const MARKUP: CommentSyntax = {
  markers: ["<!--", "//", "/*"],
  quotes: "\"'`",
  blockContinuation: true,
};
const PHP: CommentSyntax = {
  markers: ["//", "#", "/*"],
  quotes: "\"'",
  blockContinuation: true,
};

const BY_EXTENSION: Record<string, CommentSyntax> = {};
function register(syntax: CommentSyntax, extensions: string): void {
  for (const extension of extensions.split(" "))
    BY_EXTENSION[extension] = syntax;
}
register(
  C_LIKE,
  "js jsx mjs cjs ts tsx mts cts java kt kts swift go rs cs c h cc cpp cxx hpp hh m mm dart scala groovy gradle zig",
);
register(HASH, "py rb sh bash zsh fish ex exs pl pm r jl tcl nim cr");
register(DASH, "sql lua hs elm");
register(SEMICOLON, "clj cljs cljc el lisp scm rkt");
register(MARKUP, "vue svelte html htm astro xml");
register(PHP, "php");

/** Every extension comment governance reviews. */
export const SOURCE_EXTENSIONS: readonly string[] = Object.keys(BY_EXTENSION);

export function commentSyntaxFor(
  relativePath: string,
): CommentSyntax | undefined {
  const extension = /\.([A-Za-z0-9]+)$/.exec(relativePath)?.[1]?.toLowerCase();
  return extension ? BY_EXTENSION[extension] : undefined;
}

/**
 * The comment part of a line, or undefined when the line has none. A marker
 * inside a string does not start a comment.
 */
export function commentPortion(
  line: string,
  syntax: CommentSyntax,
): string | undefined {
  const trimmed = line.trimStart();
  if (syntax.blockContinuation && trimmed.startsWith("*")) return trimmed;
  let quote: string | undefined;
  for (let index = 0; index < line.length; index += 1) {
    const char = line[index] as string;
    if (quote) {
      if (char === "\\") index += 1;
      else if (char === quote) quote = undefined;
      continue;
    }
    if (syntax.quotes.includes(char)) {
      quote = char;
      continue;
    }
    if (syntax.markers.some((marker) => line.startsWith(marker, index))) {
      // A single-character marker such as `#` or `;` starts a comment only at
      // the start of a line or after whitespace, so `a#b` and `x;y` do not.
      const single = char === "#" || char === ";";
      if (single && index > 0 && !/\s/.test(line[index - 1] as string))
        continue;
      return line.slice(index);
    }
  }
  return undefined;
}
