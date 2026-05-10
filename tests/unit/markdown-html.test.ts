import { describe, it, expect } from "vitest";
import { simpleMarkdownToHtml } from "@/lib/markdown-html";

describe("simpleMarkdownToHtml", () => {
    it("returns empty string for empty input", () => {
        expect(simpleMarkdownToHtml("")).toBe("");
        expect(simpleMarkdownToHtml("   \n\n  ")).toBe("");
    });

    it("renders headings (H1-H3)", () => {
        expect(simpleMarkdownToHtml("# Title")).toContain("<h1>Title</h1>");
        expect(simpleMarkdownToHtml("## Sub")).toContain("<h2>Sub</h2>");
        expect(simpleMarkdownToHtml("### Smaller")).toContain("<h3>Smaller</h3>");
    });

    it("renders bullet list", () => {
        const html = simpleMarkdownToHtml("- one\n- two\n- three");
        expect(html).toMatch(/<ul>(<li>one<\/li><li>two<\/li><li>three<\/li>)<\/ul>/);
    });

    it("renders ordered list", () => {
        const html = simpleMarkdownToHtml("1. one\n2. two");
        expect(html).toContain("<ol>");
        expect(html).toMatch(/<li>one<\/li>/);
    });

    it("renders inline bold/italic/code", () => {
        const html = simpleMarkdownToHtml("**bold** *it* `code`");
        expect(html).toContain("<strong>bold</strong>");
        expect(html).toContain("<em>it</em>");
        expect(html).toContain("<code>code</code>");
    });

    it("renders links", () => {
        const html = simpleMarkdownToHtml("[click](https://example.com)");
        expect(html).toContain('<a href="https://example.com">click</a>');
    });

    it("renders blockquote", () => {
        const html = simpleMarkdownToHtml("> wisdom");
        expect(html).toContain("<blockquote>");
        expect(html).toContain("wisdom");
    });

    it("renders horizontal rule", () => {
        const html = simpleMarkdownToHtml("---");
        expect(html).toContain("<hr");
    });

    it("escapes HTML in plain text to prevent injection", () => {
        const html = simpleMarkdownToHtml("plain <script>alert(1)</script> end");
        expect(html).not.toContain("<script>");
        expect(html).toContain("&lt;script&gt;");
    });

    it("paragraphs separated by blank line", () => {
        const html = simpleMarkdownToHtml("first paragraph\n\nsecond paragraph");
        expect(html).toMatch(/<p>first paragraph<\/p><p>second paragraph<\/p>/);
    });
});
