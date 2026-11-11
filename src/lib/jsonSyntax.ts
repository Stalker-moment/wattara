export type JsonTokenKind =
  "key" | "string" | "number" | "boolean" | "null" | "punctuation" | "plain";
export interface JsonToken {
  kind: JsonTokenKind;
  text: string;
}
export function tokenizeJsonLine(line: string): JsonToken[] {
  const pattern =
    /("(?:\\.|[^"\\])*"|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?|true|false|null|[{}\[\],:])/g;
  const tokens: JsonToken[] = [];
  let cursor = 0;
  for (const match of line.matchAll(pattern)) {
    const at = match.index!;
    if (at > cursor)
      tokens.push({ kind: "plain", text: line.slice(cursor, at) });
    const text = match[0];
    const kind: JsonTokenKind =
      text[0] === '"'
        ? line
            .slice(at + text.length)
            .trimStart()
            .startsWith(":")
          ? "key"
          : "string"
        : /^-?\d/.test(text)
          ? "number"
          : text === "true" || text === "false"
            ? "boolean"
            : text === "null"
              ? "null"
              : "punctuation";
    tokens.push({ kind, text });
    cursor = at + text.length;
  }
  if (cursor < line.length)
    tokens.push({ kind: "plain", text: line.slice(cursor) });
  return tokens;
}
