"use client";

import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Link from "@tiptap/extension-link";
import Placeholder from "@tiptap/extension-placeholder";
import { useEffect, useMemo, useRef } from "react";
import TurndownService from "turndown";
import { simpleMarkdownToHtml } from "@/lib/markdown-html";

// WYSIWYG editor that hands off Markdown via a hidden textarea so the existing
// server-action validation (z.string contentMd) keeps working unchanged.
// Markdown-shortcuts are enabled by StarterKit (## → H2, ** → bold, etc.).
export default function RichEditor({ name, defaultValue = "", placeholder, minHeight = 320 }) {
    const initialHtml = useMemo(() => simpleMarkdownToHtml(defaultValue || ""), [defaultValue]);
    const turndown = useMemo(() => {
        const td = new TurndownService({
            headingStyle: "atx",
            codeBlockStyle: "fenced",
            bulletListMarker: "-",
        });
        return td;
    }, []);
    const hiddenRef = useRef(null);

    const editor = useEditor({
        extensions: [
            StarterKit.configure({ heading: { levels: [1, 2, 3] } }),
            Link.configure({ openOnClick: false, autolink: true, HTMLAttributes: { rel: "noopener noreferrer", target: "_blank" } }),
            Placeholder.configure({ placeholder: placeholder ?? "Содержание урока…" }),
        ],
        content: initialHtml,
        immediatelyRender: false,
        onUpdate: ({ editor }) => {
            const html = editor.getHTML();
            const md = turndown.turndown(html).trim();
            if (hiddenRef.current) hiddenRef.current.value = md;
        },
        editorProps: {
            attributes: {
                class: "rich-editor__doc",
                spellcheck: "true",
            },
        },
    });

    // Sync hidden textarea on mount so the form has the raw markdown ready
    // even if the user hits "submit" without making any change.
    useEffect(() => {
        if (!editor || !hiddenRef.current) return;
        hiddenRef.current.value = turndown.turndown(editor.getHTML()).trim();
    }, [editor, turndown]);

    if (!editor) {
        return <div className="rich-editor rich-editor--loading" style={{ minHeight }} />;
    }

    const can = editor.can();

    const setLink = () => {
        const prev = editor.getAttributes("link").href ?? "";
        const url = window.prompt("Адрес ссылки", prev);
        if (url === null) return;
        if (url === "") {
            editor.chain().focus().extendMarkRange("link").unsetLink().run();
            return;
        }
        editor.chain().focus().extendMarkRange("link").setLink({ href: url }).run();
    };

    return (
        <div className="rich-editor">
            <div className="rich-editor__toolbar" role="toolbar" aria-label="Форматирование текста">
                <button type="button" onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()} className={editor.isActive("heading", { level: 2 }) ? "is-active" : ""} aria-label="Заголовок 2">H2</button>
                <button type="button" onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()} className={editor.isActive("heading", { level: 3 }) ? "is-active" : ""} aria-label="Заголовок 3">H3</button>
                <span className="rich-editor__sep" aria-hidden="true" />
                <button type="button" onClick={() => editor.chain().focus().toggleBold().run()} disabled={!can.chain().focus().toggleBold().run} className={editor.isActive("bold") ? "is-active" : ""} aria-label="Жирный"><b>B</b></button>
                <button type="button" onClick={() => editor.chain().focus().toggleItalic().run()} className={editor.isActive("italic") ? "is-active" : ""} aria-label="Курсив"><i>I</i></button>
                <button type="button" onClick={() => editor.chain().focus().toggleStrike().run()} className={editor.isActive("strike") ? "is-active" : ""} aria-label="Зачёркнутый"><s>S</s></button>
                <span className="rich-editor__sep" aria-hidden="true" />
                <button type="button" onClick={() => editor.chain().focus().toggleBulletList().run()} className={editor.isActive("bulletList") ? "is-active" : ""} aria-label="Маркированный список">•</button>
                <button type="button" onClick={() => editor.chain().focus().toggleOrderedList().run()} className={editor.isActive("orderedList") ? "is-active" : ""} aria-label="Нумерованный список">1.</button>
                <button type="button" onClick={() => editor.chain().focus().toggleBlockquote().run()} className={editor.isActive("blockquote") ? "is-active" : ""} aria-label="Цитата">❝</button>
                <button type="button" onClick={() => editor.chain().focus().toggleCode().run()} className={editor.isActive("code") ? "is-active" : ""} aria-label="Код">{`</>`}</button>
                <span className="rich-editor__sep" aria-hidden="true" />
                <button type="button" onClick={setLink} className={editor.isActive("link") ? "is-active" : ""} aria-label="Ссылка">🔗</button>
                <button type="button" onClick={() => editor.chain().focus().setHorizontalRule().run()} aria-label="Разделитель">―</button>
                <span className="rich-editor__sep" aria-hidden="true" />
                <button type="button" onClick={() => editor.chain().focus().undo().run()} disabled={!can.undo()} aria-label="Отменить">↶</button>
                <button type="button" onClick={() => editor.chain().focus().redo().run()} disabled={!can.redo()} aria-label="Вернуть">↷</button>
            </div>
            <EditorContent editor={editor} className="rich-editor__content" style={{ minHeight }} />
            <textarea ref={hiddenRef} name={name} defaultValue={defaultValue} hidden readOnly tabIndex={-1} />
            <small className="rich-editor__hint">Можно набирать в Markdown: <code>##</code> заголовок, <code>**</code> жирный, <code>-</code> список, <code>[текст](url)</code> ссылка.</small>
        </div>
    );
}
