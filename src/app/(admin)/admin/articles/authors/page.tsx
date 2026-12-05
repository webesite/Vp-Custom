import { ADMIN_BRAND } from "@/lib/admin/brand";
import { guard } from "@/lib/admin/guard";
import { PageHeader } from "../../_components/ui";
import { AuthorsEditor } from "./authors-editor";
import { readAuthors } from "./lib";

export const dynamic = "force-dynamic";
export const metadata = { title: `Blog authors | ${ADMIN_BRAND.adminTitle}` };

export default async function AuthorsPage() {
  await guard();
  const authors = await readAuthors();
  return (
    <>
      <PageHeader
        title="Blog authors"
        subtitle="Who writes the articles. Google looks for a real person with experience (E-E-A-T): add a photo, role, a short true bio, topics and profile links (LinkedIn, Instagram…). Each author gets a page and a box under their posts."
      />
      <AuthorsEditor initial={authors} />
    </>
  );
}
