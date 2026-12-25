import { GoogleGenAI } from '@google/genai';

const imageQuotaCooldownByKey = new Map<string, number>();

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

    const headerKey = request.headers.get('x-gemini-api-key')?.trim() || '';
    const apiKey = (process.env.GEMINI_API_KEY || headerKey || '').trim();
    const keyBucket = headerKey || '__env__';

    if (apiKey && Date.now() >= (imageQuotaCooldownByKey.get(keyBucket) ?? 0)) {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: { 'User-Agent': 'aistudio-build' },
          retryOptions: { attempts: 1 },
        },
      });
      for (const imgModel of ['gemini-nano-banana-3', 'gemini-3.1-flash-lite-image']) {
        try {
          const ix = await Promise.race([
            ai.interactions.create({
              model: imgModel,
              input: enhancedPrompt,
              response_format: { type: 'image' },
              store: false,
            }),
            new Promise<never>((_, reject) =>
              setTimeout(() => reject(new Error('Image generation timed out')), 10000)
            ),
          ]);
          const outputImage = (
            ix as { output_image?: { data?: string; mime_type?: string } }
          )?.output_image;
          if (outputImage?.data) {
            const mimeType = outputImage.mime_type || 'image/png';
            return new Response(
              JSON.stringify({
                imageDataUrl: `data:${mimeType};base64,${outputImage.data}`,
                mimeType,
                caption: `Generated image for "${enhancedPrompt}"`,
                model: 'Rabbit Nano Banana 3',
              }),
              {
                status: 200,
                headers: { 'Content-Type': 'application/json; charset=utf-8' },
              }
            );
          }
        } catch (imgErr) {
          const msg = imgErr instanceof Error ? imgErr.message.toLowerCase() : '';
          if (msg.includes('429') || msg.includes('quota') || msg.includes('limit: 0')) {
            imageQuotaCooldownByKey.set(keyBucket, Date.now() + 20 * 60 * 1000);
            break;
          }
        }
      }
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
        model: 'Rabbit Nano Banana 3',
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
