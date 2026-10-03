import { redirect } from 'next/navigation';

import { currentUser } from '@/lib/auth';
import { PageForm } from '@/components/admin/PageForm';
import { mediaOptions, divisionOptions, linkOptions } from '@/lib/adminHelpers';

export const dynamic = 'force-dynamic';

export default async function NewPage({
  searchParams,
}: {
  searchParams: Promise<{ division?: string }>;
}) {
  if (!(await currentUser())) redirect('/admin/login');
  const { division } = await searchParams;

  return (
    <div>
      <h1 className="mb-6 text-2xl font-extrabold tracking-tight">Nova stranica</h1>
      <PageForm
        media={mediaOptions()}
        divisions={divisionOptions()}
        links={linkOptions()}
        initial={{
          id: 0,
          slug: '',
          division: division || 'site',
          status: 'draft',
          title: {},
          seo: {},
          navOrder: 0,
          inNav: true,
          blocks: [],
        }}
      />
    </div>
  );
}
