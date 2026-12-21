"use client";

import React, { useRef, useState } from "react";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import LinkExtension from "@tiptap/extension-link";
import ImageExtension from "@tiptap/extension-image";
import Underline from "@tiptap/extension-underline";
import Placeholder from "@tiptap/extension-placeholder";
import { uploadAdminMediaFile } from "@/lib/client-upload";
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
        HTMLAttributes: { class: "text-[#0F4C5C] underline underline-offset-4" },
      }),
      ImageExtension.configure({
        HTMLAttributes: { class: "rounded-[8px] my-4 max-w-full h-auto" },
      }),
      Placeholder.configure({
        placeholder: "Write clear, medically accurate clinical guidance...",
      }),
    ],
    content: initialHtml || "<p></p>",
    editorProps: {
      attributes: {
        class:
          "prose prose-slate max-w-none min-h-[340px] px-4 py-4 text-[14px] leading-relaxed text-[#16232B] focus:outline-none [&_h2]:font-sans [&_h2]:font-bold [&_h2]:text-xl [&_h2]:mt-6 [&_h2]:mb-2 [&_h3]:font-sans [&_h3]:font-semibold [&_h3]:text-lg [&_h3]:mt-5 [&_h3]:mb-2 [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:list-decimal [&_ol]:pl-6 [&_blockquote]:border-l-2 [&_blockquote]:border-[#0F4C5C] [&_blockquote]:pl-4 [&_blockquote]:italic",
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
      window.prompt(
        "Enter descriptive alt text for this image:",
        file.name.replace(/\.[^.]+$/, "")
      ) || "Clinical illustration";
    setUploadingImage(true);
    try {
      const asset = await uploadAdminMediaFile({
        file,
        altText,
        folder: "blog",
      });
      editor
        .chain()
        .focus()
        .setImage({ src: asset.url, alt: asset.altText || altText })
        .run();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Image upload failed.");
    } finally {
      setUploadingImage(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  if (!editor) {
    return (
      <div className="min-h-[380px] rounded-[8px] border border-[#DDE3E7] bg-[#F6F8F9] p-4 text-[14px] text-[#5B6B75]">
        Loading rich text editor...
      </div>
    );
  }

  const btnCls = (active: boolean) =>
    `inline-flex h-8 w-8 items-center justify-center rounded-[6px] border text-xs transition-colors ${
      active
        ? "border-[#0F4C5C] bg-[#0F4C5C] text-white"
        : "border-[#DDE3E7] bg-white text-[#16232B] hover:border-[#0F4C5C] hover:text-[#0F4C5C]"
    }`;

  return (
    <div className="overflow-hidden rounded-[8px] border border-[#DDE3E7] bg-white focus-within:border-[#0F4C5C] focus-within:ring-2 focus-within:ring-[#0F4C5C]/20">
      <div className="flex flex-wrap items-center gap-1.5 border-b border-[#DDE3E7] bg-[#F6F8F9] px-3 py-2">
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
        <span className="mx-1 h-5 w-[1px] bg-[#DDE3E7]" />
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
        <span className="mx-1 h-5 w-[1px] bg-[#DDE3E7]" />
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
        <span className="mx-1 h-5 w-[1px] bg-[#DDE3E7]" />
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
          <span className="ml-2 text-[12px] font-medium text-[#0F4C5C]">
            Uploading image...
          </span>
        )}
      </div>

      <EditorContent editor={editor} />
    </div>
  );
}
