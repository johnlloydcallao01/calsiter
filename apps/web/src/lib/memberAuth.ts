export type MemberProfilePicture = {
  url: string;
  alt: string;
};

export type MemberIdentity = {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  profilePicture: MemberProfilePicture | null;
  role: 'member';
};

export const MEMBER_AUTH_HINT_KEY = 'calsiter.member-authenticated';

export function notifyMemberIdentityChange(user: MemberIdentity | null): void {
  if (typeof window !== 'undefined') {
    rememberMemberAuthentication(user !== null);
    window.dispatchEvent(new CustomEvent('member:identity-change', { detail: user }));
  }
}

export function rememberMemberAuthentication(authenticated: boolean): void {
  if (typeof window === 'undefined') return;

  try {
    if (authenticated) {
      window.localStorage.setItem(MEMBER_AUTH_HINT_KEY, 'true');
    } else {
      window.localStorage.removeItem(MEMBER_AUTH_HINT_KEY);
    }
    document.documentElement.dataset.memberAuthHint = authenticated ? 'true' : 'false';
  } catch (error: unknown) {
    console.warn('[member-auth] Could not update the client authentication hint:', error);
  }
}

function toMemberProfilePicture(value: unknown): MemberProfilePicture | null {
  if (typeof value !== 'object' || value === null) return null;
  const media = value as Record<string, unknown>;
  const url = typeof media.cloudinaryURL === 'string' && media.cloudinaryURL
    ? media.cloudinaryURL
    : typeof media.url === 'string' && media.url
      ? media.url
      : null;
  if (!url) return null;

  return {
    url,
    alt: typeof media.alt === 'string' && media.alt
      ? media.alt
      : 'Profile picture',
  };
}

export function toMemberIdentity(value: unknown): MemberIdentity | null {
  if (typeof value !== 'object' || value === null) return null;
  const user = value as Record<string, unknown>;
  if (
    user.role !== 'member' ||
    typeof user.id !== 'number' ||
    !Number.isSafeInteger(user.id) ||
    typeof user.firstName !== 'string' ||
    typeof user.lastName !== 'string' ||
    typeof user.email !== 'string'
  ) {
    return null;
  }

  return {
    id: user.id,
    firstName: user.firstName,
    lastName: user.lastName,
    email: user.email,
    phone: typeof user.phone === 'string' ? user.phone : '',
    profilePicture: toMemberProfilePicture(user.profilePicture),
    role: 'member',
  };
}

export function toActiveMemberIdentity(value: unknown): MemberIdentity | null {
  if (typeof value !== 'object' || value === null) return null;
  const user = value as Record<string, unknown>;
  return user.isActive === true ? toMemberIdentity(user) : null;
}

export const COMMENT_CONTENT_TYPES = [
  'posts',
  'portfolios',
  'case-studies',
  'tools',
  'services',
] as const;

export type CommentContentType = (typeof COMMENT_CONTENT_TYPES)[number];

export type PublicComment = {
  id: number;
  content: string;
  authorName: string;
  createdAt: string;
};

export function safeInternalRedirect(value: string | null | undefined): string {
  if (!value || !value.startsWith('/') || value.startsWith('//') || value.includes('\\')) {
    return '/';
  }

  try {
    const target = new URL(value, 'https://calsiter.invalid');
    if (target.origin !== 'https://calsiter.invalid') return '/';
    return `${target.pathname}${target.search}${target.hash}`;
  } catch {
    return '/';
  }
}
