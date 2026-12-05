"use client";

import { ContentManager, type ContentItem, type ContentValues } from "./content-manager";

/** Image fields: keep the existing file (by id) unless a new image was chosen. */
const withImage = () => (v: ContentValues, o?: ContentValues): Record<string, unknown> => {
  const { image, imageFileId, ...rest } = v;
  if (o && image && image === o.image && o.imageFileId) return { ...rest, imageFileId: o.imageFileId };
  return image ? { ...rest, imageUrl: image } : { ...rest };
};

export function HeroManager({ items }: { items: ContentItem[] }) {
  return (
    <ContentManager
      items={items}
      config={{
        kind: "hero_slide",
        positionKey: "position",
        addLabel: "Add slide",
        emptyText: "No hero slides yet.",
        title: (v) => String(v.title || ""),
        subtitle: (v) => [v.badge, v.buttonLink].filter(Boolean).join(" · "),
        image: (v) => String(v.image || ""),
        blank: () => ({ title: "", description: "", badge: "", buttonText: "", buttonLink: "", image: "" }),
        fields: [
          { key: "image", label: "Image", type: "image" },
          { key: "badge", label: "Badge (small text above the title)" },
          { key: "title", label: "Title" },
          { key: "description", label: "Description", type: "textarea" },
          { key: "buttonText", label: "Button text" },
          { key: "buttonLink", label: "Button link", placeholder: "/collections/terea" },
        ],
        toPayload: withImage(),
      }}
    />
  );
}

export function TestimonialManager({ items }: { items: ContentItem[] }) {
  return (
    <ContentManager
      items={items}
      config={{
        kind: "testimonial",
        positionKey: "position",
        addLabel: "Add testimonial",
        title: (v) => String(v.name || ""),
        subtitle: (v) => String(v.title || v.review || ""),
        blank: () => ({ name: "", role: "Verified Buyer", title: "", review: "" }),
        fields: [
          { key: "name", label: "Customer name" },
          { key: "role", label: "Label under the name", placeholder: "Verified Buyer" },
          { key: "title", label: "Headline" },
          { key: "review", label: "Review", type: "textarea" },
        ],
      }}
    />
  );
}

export function FaqManager({ items }: { items: ContentItem[] }) {
  return (
    <ContentManager
      items={items}
      config={{
        kind: "faq_item",
        positionKey: "position",
        addLabel: "Add question",
        title: (v) => String(v.question || ""),
        subtitle: (v) => String(v.answer || "").replace(/<[^>]+>/g, " "),
        blank: () => ({ question: "", answer: "" }),
        fields: [
          { key: "question", label: "Question" },
          { key: "answer", label: "Answer", type: "textarea" },
        ],
      }}
    />
  );
}

const SECTION_KEYS = [
  { value: "terea", label: "TEREA cards" },
  { value: "tereaHeets", label: "TEREA / HEETS cards" },
  { value: "juulProducts", label: "JUUL cards" },
  { value: "featuredBrand", label: "Featured brand" },
  { value: "bestSelling", label: "Best selling" },
  { value: "mostPopular", label: "Most popular" },
  { value: "featured", label: "Featured" },
];

export function ShowcaseManager({ items }: { items: ContentItem[] }) {
  return (
    <ContentManager
      items={items}
      config={{
        kind: "showcase_card",
        positionKey: "position",
        addLabel: "Add card",
        groupBy: (v) => SECTION_KEYS.find((s) => s.value === v.sectionKey)?.label || String(v.sectionKey || ""),
        title: (v) => String(v.title || ""),
        subtitle: (v) => [v.brand, v.price ? `AED ${v.price}` : "", v.badge].filter(Boolean).join(" · "),
        image: (v) => String(v.imageUrl || ""),
        blank: () => ({ sectionKey: "terea", title: "", price: "", revs: "", badge: "", brand: "", imageUrl: "" }),
        fields: [
          { key: "sectionKey", label: "Shown in", type: "select", options: SECTION_KEYS },
          { key: "imageUrl", label: "Image", type: "image" },
          { key: "title", label: "Title" },
          { key: "brand", label: "Brand" },
          { key: "price", label: "Price (AED)", type: "number" },
          { key: "revs", label: "Review count", type: "number" },
          { key: "badge", label: "Badge" },
        ],
      }}
    />
  );
}

export function FlavorManager({ items }: { items: ContentItem[] }) {
  return (
    <ContentManager
      items={items}
      config={{
        kind: "flavor",
        addLabel: "Add flavour",
        emptyText: "No flavours yet. Flavours you add here can be picked in the product editor.",
        title: (v) => String(v.name || ""),
        subtitle: (v) => (v.inStock ? "In stock" : "Out of stock"),
        image: (v) => String(v.image || ""),
        blank: () => ({ name: "", color: "#10b981", inStock: true, image: "" }),
        fields: [
          { key: "name", label: "Name" },
          { key: "color", label: "Colour", type: "color" },
          { key: "inStock", label: "In stock", type: "toggle" },
          { key: "image", label: "Image", type: "image" },
        ],
        toPayload: withImage(),
      }}
    />
  );
}

export function ProductReviewManager({ items, products }: { items: ContentItem[]; products: { id: string; title: string }[] }) {
  const titleOf = (id: string) => products.find((p) => p.id === id)?.title || "(product removed)";
  return (
    <ContentManager
      items={items}
      config={{
        kind: "vm_product_review",
        positionKey: "position",
        addLabel: "Add review",
        emptyText: "No product reviews yet. You can also add them inside each product.",
        groupBy: (v) => titleOf(String(v.product || "")),
        title: (v) => `${"★".repeat(Number(v.rating) || 5)} ${v.author || "Customer"}`,
        subtitle: (v) => String(v.title || v.body || ""),
        blank: () => ({ product: products[0]?.id || "", author: "", rating: 5, title: "", body: "", verified: true }),
        fields: [
          { key: "product", label: "Product", type: "select", options: products.map((p) => ({ value: p.id, label: p.title })) },
          { key: "author", label: "Customer name" },
          { key: "rating", label: "Stars (1–5)", type: "number" },
          { key: "title", label: "Title" },
          { key: "body", label: "Review", type: "textarea" },
          { key: "verified", label: "Verified buyer", type: "toggle" },
        ],
      }}
    />
  );
}
