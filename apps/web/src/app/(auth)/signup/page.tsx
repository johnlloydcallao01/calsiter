import { MemberAuthForm } from '@/components/auth/MemberAuthForm';

type SignUpPageProps = {
  searchParams: Promise<{ redirect?: string | string[] }>;
};

export default async function SignUpPage({ searchParams }: SignUpPageProps) {
  const params = await searchParams;
  const redirectTo = typeof params.redirect === 'string' ? params.redirect : undefined;
  return <MemberAuthForm mode="signup" redirectTo={redirectTo} />;
}
