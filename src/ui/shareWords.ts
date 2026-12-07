// Sharing a few lines of text: the device's share sheet where there is one,
// otherwise the clipboard. (Match results with a picture: share.ts.)

export async function shareWords(text: string): Promise<'shared' | 'copied' | 'cancelled' | 'failed'> {
  try {
    if (navigator.share) {
      await navigator.share({ text });
      return 'shared';
    }
  } catch (err) {
    if ((err as Error).name === 'AbortError') return 'cancelled';
  }
  try {
    await navigator.clipboard.writeText(text);
    return 'copied';
  } catch {
    return 'failed';
  }
}
