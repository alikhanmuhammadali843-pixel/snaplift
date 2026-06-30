export type OutputFormat = "plain" | "paragraph" | "preserve-lines" | "bullet-list";

export function applyTextFormat(text: string, format: OutputFormat): string {
  const lines = text
    .trim()
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (lines.length === 0) return "";

  switch (format) {
    case "plain":
      return lines.join(" ");
    case "paragraph":
      return lines.join(" ");
    case "preserve-lines":
      return lines.join("\n");
    case "bullet-list":
      return lines.map((l) => `• ${l}`).join("\n");
  }
}
