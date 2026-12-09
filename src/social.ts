// The game's official social accounts, for the "Follow us" links in the game
// and the apps (Shop → Free stuff, Settings, News). Just links: following is
// never rewarded (docs/SHOP_REWORK.md §4a). The website keeps its own list in
// site/src/social.ts; keep the two in step. Never Patreon here: it must not
// be linked from the apps (docs/PATREON.md §1).

export interface FollowLink {
  /** The platform's own name (never translated). */
  label: string;
  href: string;
}

export const FOLLOW: readonly FollowLink[] = [
  { label: 'YouTube', href: 'https://www.youtube.com/@TardiGeddon' },
  { label: 'Discord', href: 'https://tardigeddon.com/discord' },
  { label: 'TikTok', href: 'https://www.tiktok.com/@tardigeddon' },
  { label: 'Instagram', href: 'https://www.instagram.com/tardigeddon' },
  { label: 'Facebook', href: 'https://www.facebook.com/tardigeddon' },
  { label: 'X', href: 'https://x.com/TardiGeddon' },
  { label: 'Threads', href: 'https://www.threads.net/@tardigeddon' },
  { label: 'Bluesky', href: 'https://bsky.app/profile/tardigeddon.com' },
  { label: 'Twitch', href: 'https://www.twitch.tv/tardigeddon' },
  { label: 'Reddit', href: 'https://www.reddit.com/r/TardiGeddon' },
];
