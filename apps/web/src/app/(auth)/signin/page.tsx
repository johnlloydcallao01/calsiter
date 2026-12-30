import { MemberAuthForm } from '@/components/auth/MemberAuthForm';

type SignInPageProps = {
  searchParams: Promise<{ redirect?: string | string[] }>;
};

export default async function SignInPage({ searchParams }: SignInPageProps) {
  const params = await searchParams;
  const redirectTo = typeof params.redirect === 'string' ? params.redirect : undefined;
  return <MemberAuthForm mode="signin" redirectTo={redirectTo} />;
}
