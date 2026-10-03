import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';

import { currentUser } from '@/lib/auth';
import { PageForm } from '@/components/admin/PageForm';
import { mediaOptions, divisionOptions, linkOptions } from '@/lib/adminHelpers';
import { getPageById } from '@/lib/repo';
import { pick } from '@/lib/i18n';
import { pageUrl } from '@/lib/urls';
import { deletePageAction } from '../../actions';

export const dynamic = 'force-dynamic';

export default async function EditPage({ params }: { params: Promise<{ id: string }> }) {
  if (!(await currentUser())) redirect('/admin/login');
  const { id } = await params;

  const page = getPageById(Number(id));
  if (!page) notFound();

  const href = pageUrl(page.division, page.slug);

  return (
    <div>
      <header className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold tracking-tight">
          {pick(page.title, 'hr') || page.slug}
        </h1>
        <Link href={href} target="_blank" className="text-xs font-bold text-[var(--accent)]">
          ↗ Pogledaj na stranici
        </Link>
      </header>

      <PageForm
        media={mediaOptions()}
        divisions={divisionOptions()}
        links={linkOptions()}
        initial={{
          id: page.id,
          slug: page.slug,
          division: page.division,
          status: page.status,
          title: page.title,
          seo: page.seo,
          navOrder: page.navOrder,
          inNav: page.inNav,
          blocks: page.blocks,
        }}
      />

      <form action={deletePageAction} className="mt-8 border-t border-[var(--line)] pt-5">
        <input type="hidden" name="id" value={page.id} />
        <button
          type="submit"
          className="text-xs font-bold text-red-600 underline underline-offset-4"
        >
          Obriši stranicu
        </button>
      </form>
    </div>
  );
}
