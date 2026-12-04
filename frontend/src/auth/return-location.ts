export interface RequestedLocation {
  pathname: string;
  search?: string;
  hash?: string;
}

export function getRequestedLocation(
  state: unknown,
): RequestedLocation | null {
  if (typeof state !== 'object' || state === null || !('from' in state)) {
    return null;
  }

  const { from } = state;
  if (typeof from !== 'object' || from === null || !('pathname' in from)) {
    return null;
  }

  const { pathname } = from;
  if (
    typeof pathname !== 'string' ||
    !pathname.startsWith('/') ||
    pathname.startsWith('//') ||
    pathname.includes('\\') ||
    pathname === '/login' ||
    pathname === '/register'
  ) {
    return null;
  }

  const requested: RequestedLocation = { pathname };
  if (
    'search' in from &&
    typeof from.search === 'string' &&
    (from.search === '' || from.search.startsWith('?'))
  ) {
    requested.search = from.search;
  }
  if (
    'hash' in from &&
    typeof from.hash === 'string' &&
    (from.hash === '' || from.hash.startsWith('#'))
  ) {
    requested.hash = from.hash;
  }

  return requested;
}
