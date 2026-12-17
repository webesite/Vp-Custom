"use client";

import { useState } from "react";
import { ImageInput } from "@/app/(admin)/admin/_components/kit";
import { RichText } from "@/app/(admin)/admin/_components/rich-text";

export function ThemeColorInput({ name, defaultValue }: { name: string; defaultValue: string }) {
  const [val, setVal] = useState(defaultValue || "#000000");
  const validHex = /^#[0-9a-fA-F]{6}$/.test(val) ? val : "#000000";
  return (
    <span className="row" style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
      <input
        type="color"
        value={validHex}
        onChange={(e) => setVal(e.target.value)}
        style={{ width: 38, height: 34, padding: 2, borderRadius: 8, cursor: "pointer" }}
        aria-label="Pick colour"
      />
      <input
        type="text"
        name={name}
        value={val}
        onChange={(e) => setVal(e.target.value)}
        placeholder="#000000"
        style={{ maxWidth: 140 }}
      />
    </span>
  );
}

export function ThemeImageInput({ name, defaultValue }: { name: string; defaultValue: string }) {
  // Convert legacy shopify://shop_images/foo.jpg into /media/foo.jpg for preview, while keeping clean URL on change
  const initial = defaultValue.startsWith("shopify://shop_images/")
    ? `/media/${defaultValue.slice("shopify://shop_images/".length)}`
    : defaultValue;
  const [val, setVal] = useState(initial);
  return (
    <div>
      <input type="hidden" name={name} value={val} />
      <ImageInput value={val} onChange={setVal} small />
    </div>
  );
}

export function ThemeRichTextInput({ name, defaultValue }: { name: string; defaultValue: string }) {
  const [val, setVal] = useState(defaultValue);
  return (
    <div>
      <input type="hidden" name={name} value={val} />
      <RichText value={val} onChange={setVal} />
    </div>
  );
}
