const SECRET_PATTERNS: ReadonlyArray<{
  id: string;
  pattern: RegExp;
}> = [
  {
    id: "private-key",
    pattern: /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/,
  },
  { id: "aws-access-key", pattern: /\bAKIA[0-9A-Z]{16}\b/ },
  { id: "github-token", pattern: /\bgh[opsu]_[A-Za-z0-9]{36,255}\b/ },
  { id: "openai-key", pattern: /\bsk-[A-Za-z0-9_-]{20,}\b/ },
  {
    id: "credential-assignment",
    pattern:
      /["']?(?:api[_-]?key|auth[_-]?token|password|secret|token)["']?\s*[:=]\s*["'][^"'\s]{16,}["']/i,
  },
];

/** Only rule identifiers may leave the scanner. */
export function secretRules(text: string): string[] {
  return SECRET_PATTERNS.filter(({ pattern }) => pattern.test(text)).map(
    ({ id }) => id,
  );
}
