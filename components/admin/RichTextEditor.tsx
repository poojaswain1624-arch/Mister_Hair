"use client";

import React, { useRef, useState } from "react";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import LinkExtension from "@tiptap/extension-link";
import ImageExtension from "@tiptap/extension-image";
import Underline from "@tiptap/extension-underline";
import Placeholder from "@tiptap/extension-placeholder";
import {
  Bold,
  Heading2,
  Heading3,
  ImagePlus,
  Italic,
  Link2,
  List,
  ListOrdered,
  Quote,
  Redo2,
  Underline as UnderlineIcon,
  Undo2,
} from "lucide-react";

export function RichTextEditor({
  initialHtml,
  onChange,
}: {
  initialHtml: string;
  onChange: (html: string, json: unknown) => void;
}) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3, 4] },
      }),
      Underline,
      LinkExtension.configure({
        openOnClick: false,
        HTMLAttributes: { class: "text-[#A44E24] underline underline-offset-4" },
      }),
      ImageExtension.configure({
        HTMLAttributes: { class: "rounded-[16px] my-4 max-w-full h-auto" },
      }),
      Placeholder.configure({
        placeholder: "Write clear, medically accurate clinical guidance...",
      }),
    ],
    content: initialHtml || "<p></p>",
    editorProps: {
      attributes: {
        class:
          "prose prose-stone max-w-none min-h-[340px] px-5 py-4 text-[15px] leading-relaxed text-[#1B1612] focus:outline-none [&_h2]:font-display [&_h2]:text-2xl [&_h2]:mt-6 [&_h2]:mb-2 [&_h3]:font-display [&_h3]:text-xl [&_h3]:mt-5 [&_h3]:mb-2 [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:list-decimal [&_ol]:pl-6 [&_blockquote]:border-l-2 [&_blockquote]:border-[#A44E24] [&_blockquote]:pl-4 [&_blockquote]:italic",
      },
    },
    onUpdate({ editor: ed }) {
      onChange(ed.getHTML(), ed.getJSON());
    },
  });

  const handleSetLink = () => {
    if (!editor) return;
    const prev = editor.getAttributes("link").href as string | undefined;
    const url = window.prompt("Enter link URL (https://... or /path):", prev || "https://");
    if (url === null) return;
    if (!url.trim()) {
      editor.chain().focus().unsetLink().run();
      return;
    }
    editor.chain().focus().extendMarkRange("link").setLink({ href: url.trim() }).run();
  };

  const handleInlineImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !editor) return;
    const altText =
      window.prompt("Enter descriptive alt text for this image:", file.name.replace(/\.[^.]+$/, "")) ||
      "Clinical illustration";
    setUploadingImage(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("altText", altText);
      fd.append("folder", "blog");
      const res = await fetch("/api/admin/media", { method: "POST", body: fd });
      const data = (await res.json()) as { asset?: { url: string; altText: string }; error?: string };
      if (!res.ok || !data.asset) {
        alert(data.error || "Image upload failed.");
        return;
      }
      editor
        .chain()
        .focus()
        .setImage({ src: data.asset.url, alt: data.asset.altText || altText })
        .run();
    } finally {
      setUploadingImage(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  if (!editor) {
    return (
      <div className="min-h-[380px] rounded-[18px] border border-[#1B1612]/15 bg-[#FBF8F3] p-5 text-sm text-[#1B1612]/50">
        Loading rich text editor...
      </div>
    );
  }

  const btnCls = (active: boolean) =>
    `inline-flex h-8 w-8 items-center justify-center rounded-lg border text-xs transition-colors ${
      active
        ? "border-[#1B1612] bg-[#1B1612] text-[#FBF8F3]"
        : "border-[#1B1612]/12 bg-[#FBF8F3] text-[#1B1612]/80 hover:border-[#A44E24] hover:text-[#A44E24]"
    }`;

  return (
    <div className="overflow-hidden rounded-[18px] border border-[#1B1612]/15 bg-[#FBF8F3]">
      <div className="flex flex-wrap items-center gap-1.5 border-b border-[#1B1612]/10 bg-[#F3EBDF]/70 px-3 py-2.5">
        <button
          type="button"
          title="Heading 2"
          onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
          className={btnCls(editor.isActive("heading", { level: 2 }))}
        >
          <Heading2 className="h-4 w-4" />
        </button>
        <button
          type="button"
          title="Heading 3"
          onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
          className={btnCls(editor.isActive("heading", { level: 3 }))}
        >
          <Heading3 className="h-4 w-4" />
        </button>
        <span className="mx-1 h-5 w-[1px] bg-[#1B1612]/12" />
        <button
          type="button"
          title="Bold"
          onClick={() => editor.chain().focus().toggleBold().run()}
          className={btnCls(editor.isActive("bold"))}
        >
          <Bold className="h-4 w-4" />
        </button>
        <button
          type="button"
          title="Italic"
          onClick={() => editor.chain().focus().toggleItalic().run()}
          className={btnCls(editor.isActive("italic"))}
        >
          <Italic className="h-4 w-4" />
        </button>
        <button
          type="button"
          title="Underline"
          onClick={() => editor.chain().focus().toggleUnderline().run()}
          className={btnCls(editor.isActive("underline"))}
        >
          <UnderlineIcon className="h-4 w-4" />
        </button>
        <span className="mx-1 h-5 w-[1px] bg-[#1B1612]/12" />
        <button
          type="button"
          title="Bullet list"
          onClick={() => editor.chain().focus().toggleBulletList().run()}
          className={btnCls(editor.isActive("bulletList"))}
        >
          <List className="h-4 w-4" />
        </button>
        <button
          type="button"
          title="Numbered list"
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
          className={btnCls(editor.isActive("orderedList"))}
        >
          <ListOrdered className="h-4 w-4" />
        </button>
        <button
          type="button"
          title="Blockquote"
          onClick={() => editor.chain().focus().toggleBlockquote().run()}
          className={btnCls(editor.isActive("blockquote"))}
        >
          <Quote className="h-4 w-4" />
        </button>
        <button
          type="button"
          title="Add/Edit Link"
          onClick={handleSetLink}
          className={btnCls(editor.isActive("link"))}
        >
          <Link2 className="h-4 w-4" />
        </button>
        <button
          type="button"
          title="Insert image"
          disabled={uploadingImage}
          onClick={() => fileInputRef.current?.click()}
          className={btnCls(false)}
        >
          <ImagePlus className="h-4 w-4" />
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/avif"
          onChange={handleInlineImageUpload}
          className="hidden"
        />
        <span className="mx-1 h-5 w-[1px] bg-[#1B1612]/12" />
        <button
          type="button"
          title="Undo"
          onClick={() => editor.chain().focus().undo().run()}
          className={btnCls(false)}
        >
          <Undo2 className="h-4 w-4" />
        </button>
        <button
          type="button"
          title="Redo"
          onClick={() => editor.chain().focus().redo().run()}
          className={btnCls(false)}
        >
          <Redo2 className="h-4 w-4" />
        </button>
        {uploadingImage && (
          <span className="ml-2 text-xs text-[#A44E24]">Uploading image...</span>
        )}
      </div>

      <EditorContent editor={editor} />
    </div>
  );
}
