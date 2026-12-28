import { GoogleGenAI } from '@google/genai';

interface TitleMessageInput {
  role?: 'user' | 'assistant';
  content?: string;
}

export async function POST(request: Request): Promise<Response> {
  const body = (await request.json().catch(() => ({}))) as {
    userMessage?: string;
    assistantMessage?: string;
    messages?: TitleMessageInput[];
    languageName?: string;
  };

  const recentMessages = Array.isArray(body.messages)
    ? body.messages
        .filter((m) => typeof m?.content === 'string' && m.content.trim().length > 0)
        .slice(-6)
    : [];

  const cleanUser = (
    body.userMessage ||
    recentMessages.find((m) => m.role === 'user')?.content ||
    ''
  )
    .trim()
    .slice(0, 600);
  const cleanAssistant = (
    body.assistantMessage ||
    recentMessages.find((m) => m.role === 'assistant')?.content ||
    ''
  )
    .trim()
    .slice(0, 600);

  if (!cleanUser && recentMessages.length === 0) {
    return new Response(JSON.stringify({ title: 'New Chat' }), {
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
    });
  }

  const fallbackTitle = cleanUser
    .replace(/[\r\n]+/g, ' ')
    .replace(/["'`]/g, '')
    .trim()
    .split(/\s+/)
    .slice(0, 5)
    .join(' ')
    .slice(0, 42);

  try {
    const headerKey = request.headers.get('x-gemini-api-key')?.trim();
    const apiKey = (process.env.GEMINI_API_KEY || headerKey || '').trim();
    if (!apiKey) {
      return new Response(JSON.stringify({ title: fallbackTitle || 'New Chat' }), {
        headers: { 'Content-Type': 'application/json; charset=utf-8' },
      });
    }

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: { 'User-Agent': 'aistudio-build' },
        retryOptions: { attempts: 1 },
      },
    });
    const langHint =
      body.languageName && body.languageName.toLowerCase() !== 'english'
        ? ` Write the title in ${body.languageName}.`
        : '';

    const transcript =
      recentMessages.length > 0
        ? recentMessages
            .map((m) => `${m.role === 'assistant' ? 'Assistant' : 'User'}: ${(m.content || '').trim().slice(0, 320)}`)
            .join('\n')
        : `User: ${cleanUser}\nAssistant: ${cleanAssistant}`;

    const prompt = `Create a short, clear chat topic title (2 to 5 words maximum, no quotes, no emojis, no punctuation at the end) summarizing what this conversation is about.${langHint}\n\n${transcript}`;

    for (const m of ['gemini-3.5-flash-lite', 'gemini-4-hydrogen']) {
      try {
        const res = await ai.models.generateContent({
          model: m,
          contents: prompt,
          config: { maxOutputTokens: 24 },
        });
        const generated = (res.text || '')
          .replace(/[\r\n]+/g, ' ')
          .replace(/^["'`#*\-\s]+|["'`.,!?:;\s]+$/g, '')
          .trim()
          .slice(0, 48);
        if (generated) {
          return new Response(JSON.stringify({ title: generated }), {
            headers: { 'Content-Type': 'application/json; charset=utf-8' },
          });
        }
      } catch {
        // try next fast model
      }
    }

    return new Response(JSON.stringify({ title: fallbackTitle || 'New Chat' }), {
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
    });
  } catch {
    return new Response(JSON.stringify({ title: fallbackTitle || 'New Chat' }), {
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
    });
  }
}
