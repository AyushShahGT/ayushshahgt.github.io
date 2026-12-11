// Prefix a site-relative path ("/resume.pdf") with the configured base path,
// so links work on both user sites ("/") and project sites ("/repo-name").
// Absolute URLs (https://, mailto:) are returned unchanged.
export function url(path: string): string {
  if (/^[a-z]+:/i.test(path)) return path;
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  const clean = path.startsWith('/') ? path : `/${path}`;
  return `${base}${clean}` || '/';
}
