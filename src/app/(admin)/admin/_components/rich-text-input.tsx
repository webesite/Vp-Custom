"use client";

import { useState } from "react";
import { RichText } from "./rich-text";

export function RichTextInput({
  name,
  defaultValue = "",
  placeholder = "",
}: {
  name: string;
  defaultValue?: string;
  placeholder?: string;
}) {
  const [html, setHtml] = useState(defaultValue);
  return (
    <>
      <input type="hidden" name={name} value={html} />
      <RichText value={html} onChange={setHtml} placeholder={placeholder} />
    </>
  );
}
