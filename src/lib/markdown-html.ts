// Tiny Markdown → HTML for the rich editor's initial document.
// Not a general-purpose parser — covers the subset our LessonForm produces:
// headings (H1-H3), bold/italic, links, lists, quotes, hr, paragraphs.
// At read-time public lessons go through `react-markdown`, so this helper
// only needs to be good enough for round-tripping to the WYSIWYG.

const escapeHtml = (s: string) =>
  s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

function inlineMd(line: string) {
  return line
    .replace(/`([^`]+)`/g, (_m, code) => `<code>${escapeHtml(code)}</code>`)
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/(^|\W)_([^_]+)_(?=\W|$)/g, "$1<em>$2</em>")
    .replace(/\*([^*]+)\*/g, "<em>$1</em>")
    .replace(/~~([^~]+)~~/g, "<s>$1</s>")
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>');
}

export function simpleMarkdownToHtml(md: string): string {
  if (!md.trim()) return "";

  // Normalise line endings + escape HTML chars first; we'll re-introduce
  // tags ourselves below.
  const src = md.replace(/\r\n/g, "\n");
  const blocks = src.split(/\n\n+/);
  const out: string[] = [];

  for (const blockRaw of blocks) {
    const block = blockRaw.trim();
    if (!block) continue;

    // Headings.
    const heading = /^(#{1,3})\s+(.+)$/.exec(block);
    if (heading) {
      const level = heading[1].length;
      out.push(`<h${level}>${inlineMd(escapeHtml(heading[2]))}</h${level}>`);
      continue;
    }

    // Horizontal rule.
    if (/^-{3,}$|^\*{3,}$/.test(block)) {
      out.push("<hr />");
      continue;
    }

    // Bullet list.
    if (block.split("\n").every((l) => /^\s*[-*]\s+/.test(l))) {
      const items = block
        .split("\n")
        .map((l) => `<li>${inlineMd(escapeHtml(l.replace(/^\s*[-*]\s+/, "")))}</li>`)
        .join("");
      out.push(`<ul>${items}</ul>`);
      continue;
    }

    // Ordered list.
    if (block.split("\n").every((l) => /^\s*\d+\.\s+/.test(l))) {
      const items = block
        .split("\n")
        .map((l) => `<li>${inlineMd(escapeHtml(l.replace(/^\s*\d+\.\s+/, "")))}</li>`)
        .join("");
      out.push(`<ol>${items}</ol>`);
      continue;
    }

    // Blockquote.
    if (block.split("\n").every((l) => /^>\s?/.test(l))) {
      const inner = block.split("\n").map((l) => l.replace(/^>\s?/, "")).join(" ");
      out.push(`<blockquote><p>${inlineMd(escapeHtml(inner))}</p></blockquote>`);
      continue;
    }

    // Plain paragraph — preserve hard breaks within the block.
    const para = block
      .split("\n")
      .map((l) => inlineMd(escapeHtml(l)))
      .join("<br />");
    out.push(`<p>${para}</p>`);
  }

  return out.join("");
}
