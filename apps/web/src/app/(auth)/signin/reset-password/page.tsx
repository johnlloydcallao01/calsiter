import { PasswordResetForm } from '@/components/auth/PasswordResetForm';

type ResetPasswordPageProps = {
  searchParams: Promise<{ token?: string | string[] }>;
};

export default async function ResetPasswordPage({ searchParams }: ResetPasswordPageProps) {
  const params = await searchParams;
  const token = typeof params.token === 'string' ? params.token : '';

  return <PasswordResetForm token={token} />;
}
