function cleanImagePrompt(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  const stripped = trimmed
    .replace(
      /^(?:please\s+)?(?:draw|sketch|paint|illustrate|render|create|generate|make)\s+(?:me\s+)?(?:an?\s+)?(?:image|picture|photo|artwork|illustration|wallpaper)\s+(?:of\s+)?/i,
      ''
    )
    .replace(/^(?:please\s+)?(?:draw|paint|sketch|illustrate)\s+(?:me\s+)?/i, '')
    .trim();
  return stripped.length >= 2 ? stripped : trimmed;
}

export async function POST(request: Request): Promise<Response> {
  try {
    const body = (await request.json().catch(() => ({}))) as { prompt?: string };
    const enhancedPrompt = cleanImagePrompt(body.prompt || '');
    if (!enhancedPrompt) {
      return new Response(JSON.stringify({ error: 'An image prompt is required.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json; charset=utf-8' },
      });
    }

    const seed = Math.max(1, Date.now() % 2147483647);
    const encoded = encodeURIComponent(enhancedPrompt);
    const primaryUrl = `https://image.pollinations.ai/prompt/${encoded}?model=turbo&width=1024&height=1024&nologo=true&private=true&seed=${seed}`;
    const fallbackUrl = `https://api.airforce/imagine2?prompt=${encoded}&size=1024x1024`;

    return new Response(
      JSON.stringify({
        imageDataUrl: primaryUrl,
        fallbackUrl,
        mimeType: 'image/jpeg',
        caption: `Generated image for "${enhancedPrompt}"`,
        model: 'Pollinations Turbo',
        seed,
      }),
      {
        status: 200,
        headers: { 'Content-Type': 'application/json; charset=utf-8' },
      }
    );
  } catch {
    return new Response(JSON.stringify({ error: 'Unable to generate image.' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
    });
  }
}
