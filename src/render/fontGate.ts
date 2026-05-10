// src/render/fontGate.ts

/**
 * Resolves when the browser reports its fonts are ready.
 * Specifically waits for JetBrains Mono so pretext measurements use the real font
 * rather than fallback metrics.
 *
 * In jsdom (tests) `document.fonts` may not exist — this returns immediately there.
 */
export async function waitForFonts(family = 'JetBrains Mono'): Promise<void> {
  if (typeof document === 'undefined' || !('fonts' in document)) return;

  try {
    // Trigger a load attempt; .load returns a promise per font face.
    // 16px is the size most likely to be cached by the browser.
    await (document as Document & { fonts: { load: (s: string) => Promise<unknown>; ready: Promise<unknown> } })
      .fonts.load(`16px "${family}"`);
    await (document as Document & { fonts: { ready: Promise<unknown> } }).fonts.ready;
  } catch {
    // Best-effort: fall through to fallback fonts on load failure.
  }
}
