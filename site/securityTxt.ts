// /.well-known/security.txt (RFC 9116): tells security researchers where to
// report a problem. Written by site/vite.config.ts at build time.

/** The standard wants an end date under a year away; every deploy moves it on. */
const VALID_DAYS = 330;

export function securityTxt(now: Date): string {
  const expires = new Date(now.getTime() + VALID_DAYS * 86_400_000);
  return [
    '# Found a security problem in TardiGeddon? Please tell us privately first.',
    'Contact: mailto:support@tardigeddon.com',
    `Expires: ${expires.toISOString().replace(/\.\d+Z$/, 'Z')}`,
    'Preferred-Languages: en',
    'Canonical: https://tardigeddon.com/.well-known/security.txt',
    '',
  ].join('\n');
}
