export function normalizeAppLocation(
  pathname: string,
  search: string = '',
  hash: string = '',
): string {
  const normalizedPathname =
    pathname.length > 1 ? pathname.replace(/\/+$/, '') || '/' : pathname || '/';

  return `${normalizedPathname}${search}${hash}`;
}

export function toAbsoluteAppUrl(url: string, origin: string): string {
  if (
    /^[a-z]+:/i.test(url) ||
    url.startsWith('//')
  ) {
    return url;
  }

  const normalized = url.startsWith('/') ? url : `/${url}`;
  return new URL(normalized, origin).toString();
}
