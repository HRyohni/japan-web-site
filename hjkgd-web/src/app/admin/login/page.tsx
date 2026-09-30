import { redirect } from 'next/navigation';
import { currentUser } from '@/lib/auth';
import { LoginForm } from '@/components/admin/LoginForm';

export const dynamic = 'force-dynamic';

export default async function LoginPage() {
  if (await currentUser()) redirect('/admin');

  return (
    <div className="flex min-h-screen items-center justify-center px-5">
      <div className="w-full max-w-sm">
        <div className="mb-7 text-center">
          <p className="text-lg font-extrabold tracking-tight">HJKGD</p>
          <p className="mt-1 text-sm text-[var(--ink-muted)]">Prijava u sustav za uređivanje</p>
        </div>
        <LoginForm />
      </div>
    </div>
  );
}
