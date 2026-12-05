import "server-only";
import { gid, parseGid, sql } from "@/lib/db";

export type ContentMetaobjectType =
  | "hero_slide"
  | "home_section"
  | "showcase_card"
  | "testimonial"
  | "faq_item"
  | "flavor"
  | "vm_product_review";

export interface ContentMoItem {
  id: string;
  fields: Record<string, string>;
  files: Record<string, string>;
}

export interface ProductOptionLite {
  id: string;
  title: string;
  handle: string;
  status: string;
  image: string;
}

type DefSpec = {
  name: string;
  displayNameKey: string;
  fields: { key: string; name: string; type: string }[];
};

const CONTENT_DEFS: Record<ContentMetaobjectType, DefSpec> = {
  hero_slide: {
    name: "Hero slide",
    displayNameKey: "title",
    fields: [
      { key: "image", name: "Image", type: "file_reference" },
      { key: "badge", name: "Badge", type: "single_line_text_field" },
      { key: "title", name: "Title", type: "single_line_text_field" },
      { key: "description", name: "Description", type: "multi_line_text_field" },
      { key: "button_text", name: "Button text", type: "single_line_text_field" },
      { key: "button_link", name: "Button link", type: "single_line_text_field" },
      { key: "position", name: "Position", type: "number_integer" },
    ],
  },
  home_section: {
    name: "Home section",
    displayNameKey: "title",
    fields: [
      { key: "section_key", name: "Section key", type: "single_line_text_field" },
      { key: "title", name: "Title", type: "single_line_text_field" },
      { key: "subtitle", name: "Subtitle", type: "multi_line_text_field" },
      { key: "badge_text", name: "Badge text", type: "single_line_text_field" },
      { key: "products", name: "Products", type: "list.product_reference" },
    ],
  },
  showcase_card: {
    name: "Showcase card",
    displayNameKey: "title",
    fields: [
      { key: "section_key", name: "Section key", type: "single_line_text_field" },
      { key: "title", name: "Title", type: "single_line_text_field" },
      { key: "brand", name: "Brand", type: "single_line_text_field" },
      { key: "price", name: "Price", type: "number_decimal" },
      { key: "revs", name: "Review count", type: "number_integer" },
      { key: "badge", name: "Badge", type: "single_line_text_field" },
      { key: "image_url", name: "Image URL", type: "single_line_text_field" },
      { key: "position", name: "Position", type: "number_integer" },
    ],
  },
  testimonial: {
    name: "Testimonial",
    displayNameKey: "name",
    fields: [
      { key: "name", name: "Name", type: "single_line_text_field" },
      { key: "role", name: "Role", type: "single_line_text_field" },
      { key: "title", name: "Title", type: "single_line_text_field" },
      { key: "review", name: "Review", type: "multi_line_text_field" },
      { key: "position", name: "Position", type: "number_integer" },
    ],
  },
  faq_item: {
    name: "FAQ item",
    displayNameKey: "question",
    fields: [
      { key: "question", name: "Question", type: "single_line_text_field" },
      { key: "answer", name: "Answer", type: "multi_line_text_field" },
      { key: "position", name: "Position", type: "number_integer" },
    ],
  },
  flavor: {
    name: "Flavor",
    displayNameKey: "name",
    fields: [
      { key: "name", name: "Name", type: "single_line_text_field" },
      { key: "color", name: "Color", type: "single_line_text_field" },
      { key: "in_stock", name: "In stock", type: "boolean" },
      { key: "image", name: "Image", type: "file_reference" },
    ],
  },
  vm_product_review: {
    name: "Product review",
    displayNameKey: "author",
    fields: [
      { key: "product", name: "Product", type: "product_reference" },
      { key: "author", name: "Author", type: "single_line_text_field" },
      { key: "rating", name: "Rating", type: "number_integer" },
      { key: "title", name: "Title", type: "single_line_text_field" },
      { key: "body", name: "Body", type: "multi_line_text_field" },
      { key: "verified", name: "Verified", type: "boolean" },
      { key: "position", name: "Position", type: "number_integer" },
    ],
  },
};

export async function ensureContentDefinition(type: ContentMetaobjectType): Promise<void> {
  const spec = CONTENT_DEFS[type];
  await sql(
    `INSERT INTO metaobject_definitions (type, name, display_name_key, fields)
     VALUES ($1, $2, $3, $4::jsonb)
     ON CONFLICT (type) DO NOTHING`,
    [type, spec.name, spec.displayNameKey, JSON.stringify(spec.fields)],
  );
}

export async function loadContentMetaobjects(type: ContentMetaobjectType, limit = 250): Promise<ContentMoItem[]> {
  await ensureContentDefinition(type);
  const rows = await sql<{ id: string; fields: Record<string, string> | null }>(
    `SELECT id::text, fields
       FROM metaobjects
      WHERE type = $1
      ORDER BY COALESCE(NULLIF(fields->>'position', '')::int, 0), id
      LIMIT $2`,
    [type, limit],
  );

  const fileIds = new Set<number>();
  for (const r of rows) {
    for (const val of Object.values(r.fields ?? {})) {
      const n = parseGid(val, "MediaImage");
      if (n !== null) fileIds.add(n);
    }
  }

  const files = fileIds.size
    ? await sql<{ id: string; filename: string }>("SELECT id::text, filename FROM files WHERE id = ANY($1::bigint[])", [[...fileIds]])
    : [];
  const urlById = new Map(files.map((f) => [Number(f.id), `/media/${f.filename}`]));

  return rows.map((r) => {
    const raw = r.fields ?? {};
    const fields: Record<string, string> = {};
    const fileUrls: Record<string, string> = {};
    for (const [k, v] of Object.entries(raw)) {
      if (v == null) continue;
      const str = String(v);
      fields[k] = str;
      const n = parseGid(str, "MediaImage");
      if (n !== null) {
        const resolved = urlById.get(n);
        if (resolved) fileUrls[k] = resolved;
      } else if (k === "image" && (str.startsWith("/") || str.startsWith("https://"))) {
        fileUrls[k] = str;
      }
    }
    return { id: gid("Metaobject", r.id), fields, files: fileUrls };
  });
}

export async function productOptionsLite(): Promise<ProductOptionLite[]> {
  const rows = await sql<{ id: string; title: string; handle: string; status: string; image: string }>(
    `SELECT p.id::text AS id, p.title, p.handle, upper(p.status) AS status,
            COALESCE(
              (SELECT '/media/' || f.filename
                 FROM product_images pi
                 JOIN files f ON f.id = pi.file_id
                WHERE pi.product_id = p.id
                ORDER BY pi.position
                LIMIT 1),
              ''
            ) AS image
       FROM products p
      ORDER BY lower(p.title)`,
  );
  return rows.map((r) => ({
    id: gid("Product", r.id),
    title: r.title,
    handle: r.handle,
    status: r.status,
    image: r.image || "",
  }));
}
