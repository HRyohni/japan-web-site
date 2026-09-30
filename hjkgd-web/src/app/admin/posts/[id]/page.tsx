import { notFound, redirect } from 'next/navigation';
import Link from 'next/link';

import { currentUser } from '@/lib/auth';
import { PostForm, DeletePostForm } from '@/components/admin/PostForm';
import { mediaOptions, divisionOptions, toDateInput } from '@/lib/adminHelpers';
import { getPost } from '@/lib/repo';
import { pick } from '@/lib/i18n';

export const dynamic = 'force-dynamic';

export default async function EditPost({ params }: { params: Promise<{ id: string }> }) {
  if (!(await currentUser())) redirect('/admin/login');
  const { id } = await params;

  const post = getPost(Number(id));
  if (!post) notFound();

  return (
    <div>
      <header className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold tracking-tight">
          {pick(post.title, 'hr') || 'Objava'}
        </h1>
        {post.status === 'published' ? (
          <Link
            href={`/hr/${post.division === 'both' ? 'kulturno' : post.division}/vijesti/${post.slug}`}
            target="_blank"
            className="text-xs font-bold text-[var(--accent)]"
          >
            ↗ Pogledaj na stranici
          </Link>
        ) : null}
      </header>

      {/* Kept outside PostForm so the delete button's form= reference is valid. */}
      <DeletePostForm id={post.id} />

      <PostForm
        media={mediaOptions()}
        divisions={divisionOptions()}
        initial={{
          id: post.id,
          slug: post.slug,
          division: post.division,
          category: post.category,
          status: post.status,
          publishedAt: toDateInput(post.publishedAt),
          coverId: post.coverId ?? 0,
          title: post.title,
          excerpt: post.excerpt,
          body: post.body,
          tags: post.tags.join(', '),
          sourceUrl: post.sourceUrl,
        }}
      />
    </div>
  );
}
