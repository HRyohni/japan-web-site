import { redirect } from 'next/navigation';

import { currentUser } from '@/lib/auth';
import { PostForm } from '@/components/admin/PostForm';
import { mediaOptions, divisionOptions, toDateInput } from '@/lib/adminHelpers';

export const dynamic = 'force-dynamic';

export default async function NewPost({
  searchParams,
}: {
  searchParams: Promise<{ division?: string }>;
}) {
  if (!(await currentUser())) redirect('/admin/login');
  const { division } = await searchParams;

  return (
    <div>
      <h1 className="mb-6 text-2xl font-extrabold tracking-tight">Nova objava</h1>
      <PostForm
        media={mediaOptions()}
        divisions={divisionOptions()}
        initial={{
          id: 0,
          slug: '',
          division: division || 'kulturno',
          category: 'vijesti',
          status: 'draft',
          publishedAt: toDateInput(null),
          coverId: 0,
          title: {},
          excerpt: {},
          body: {},
          tags: '',
          sourceUrl: '',
        }}
      />
    </div>
  );
}
