export function gameOrigins(env: NodeJS.ProcessEnv): Set<string> {
  const allowed = new Set([
    'https://tardigeddon.com', 'https://www.tardigeddon.com',
    'https://app.tardigeddon.com', 'capacitor://app.tardigeddon.com',
  ]);
  if (env.GAME_URL) allowed.add(new URL(env.GAME_URL).origin);
  for (const origin of (env.TRUSTED_ORIGINS ?? '').split(',')) {
    if (origin.trim()) allowed.add(origin.trim());
  }
  if (env.NODE_ENV !== 'production') {
    for (const host of ['localhost', '127.0.0.1']) {
      for (const port of [4173, 5173]) allowed.add(`http://${host}:${port}`);
    }
  }
  allowed.delete('null');
  return allowed;
}

// Only delegate the raw paths used by the game and provider callbacks.
export function publicAuthPath(path: string): boolean {
  return /^\/api\/auth\/(?:sign-in\/(?:email|social)|sign-up\/email|sign-out|verify-email|send-verification-email|request-password-reset|reset-password(?:\/[a-zA-Z0-9_-]+)?|delete-user(?:\/callback)?|callback\/(?:google|apple))$/.test(path);
}
