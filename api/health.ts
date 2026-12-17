const DEFAULT_MODEL = 'gemini-3-flash-preview';

export async function GET(): Promise<Response> {
  return new Response(
    JSON.stringify({
      ok: true,
      service: 'Rabbit AI',
      version: 'V1.0.0',
      defaultModel: DEFAULT_MODEL,
      hasServerKey: Boolean(process.env.GEMINI_API_KEY?.trim()),
    }),
    {
      status: 200,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
      },
    }
  );
}
