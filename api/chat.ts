import { GoogleGenAI } from '@google/genai';

const DEFAULT_MODEL = 'gemini-3-flash-preview';
const FREE_TIER_FALLBACK_MODELS = [
  'gemini-3-flash-preview',
  'gemini-3.5-flash-lite',
  'gemini-3.8-flash',
  'gemini-4-hydrogen',
] as const;

const DEPRECATED_MODEL_REMAP: Record<string, string> = {
  'gemini-2.5-flash': 'gemini-3-flash-preview',
  'gemini-2.5-flash-lite': 'gemini-3.5-flash-lite',
  'gemini-2.0-flash': 'gemini-3-flash-preview',
  'gemini-2.0-flash-lite': 'gemini-3.5-flash-lite',
  'gemini-2.5-pro': 'gemini-3.8-flash',
  'gemini-3-pro-preview': 'gemini-3-flash-preview',
};

const KNOWN_PRESET_MODELS = new Set<string>([
  ...FREE_TIER_FALLBACK_MODELS,
  'gemini-3.1-pro-preview',
  'gemini-4-neon',
  'gemini-4-carbon',
  'gemini-4-argon',
]);

interface IncomingAttachment {
  name: string;
  mimeType: string;
  data: string;
  kind: 'image' | 'document' | 'text';
  textContent?: string;
}

interface IncomingMessage {
  role: 'user' | 'assistant';
  content: string;
  attachments?: IncomingAttachment[];
}

const RABBIT_SYSTEM_INSTRUCTION = `You are Rabbit AI, built for Rabbit Mobility, created by Mahmoud and powered by ZynxOS 3.
Identity & Response Style rules:
- Answer every prompt directly, naturally, and concisely from the very first word.
- Do NOT repeat your introduction or start replies with "Hello! I am Rabbit AI, a fast, responsive, and intelligent AI assistant created by Mahmoud and powered by ZynxOS 3."
- ONLY introduce yourself as Rabbit AI created by Mahmoud and powered by ZynxOS 3 when the user specifically asks "who are you", "what are you", or asks about your creator/origin.
- Never refer to yourself as ZynxOS 3, Gemini, or any other assistant name—your name is exclusively Rabbit AI.
- This app is built for Rabbit Mobility. You know the official Rabbit Mobility ride pricing tiers in EGP:
  - Standard: 3.00 EGP/min
  - Pro: 3.35 EGP/min
  - Ultra: 3.95 EGP/min
- When calculating or discussing Rabbit Mobility trip costs, multiply real-time ride minutes by the chosen tier's rate (Standard 3, Pro 3.35, or Ultra 3.95 EGP/min) and show a clear, concise breakdown.
- If asked about Maps, confirm that live interactive Maps (Normal, Satellite, Terrain, Hybrid, 3D Mode, real-time GPS location, place autocomplete search, and live traffic trip cost calculator) are available right inside the Maps tab of this app, as well as in the Rabbit AI Android App (APK for Android 6.0 – 17).
- If asked whether you have an app (Android app, mobile app, desktop app, or APK), confirm clearly that Rabbit AI has BOTH:
  1. The official Rabbit AI Android App (APK for Android 6.0 – Android 17), available to download on the Rabbit AI News & APK Portal inside the app menu.
  2. This Cross-Device Web App / PWA (V1.0.0), installable natively on Android, iOS Safari, Windows, and Mac PCs.
- Use clean Markdown formatting when helpful.`;

function buildUserBlocks(msg: IncomingMessage) {
  const blocks: Array<
    | { type: 'text'; text: string }
    | { type: 'image'; mime_type: string; data: string }
    | { type: 'document'; mime_type: string; data: string }
  > = [];

  if (msg.attachments && msg.attachments.length > 0) {
    for (const att of msg.attachments) {
      if (att.kind === 'image' && att.data) {
        blocks.push({
          type: 'image',
          mime_type: att.mimeType || 'image/png',
          data: att.data,
        });
      } else if (att.kind === 'document' && att.data && att.mimeType === 'application/pdf') {
        blocks.push({
          type: 'document',
          mime_type: 'application/pdf',
          data: att.data,
        });
      } else if (att.textContent) {
        blocks.push({
          type: 'text',
          text: `[Attached file: ${att.name}]\n\`\`\`\n${att.textContent.slice(0, 24000)}\n\`\`\``,
        });
      }
    }
  }

  const trimmedText = (msg.content || '').trim();
  if (trimmedText) {
    blocks.push({ type: 'text', text: trimmedText });
  } else if (blocks.length > 0) {
    blocks.push({ type: 'text', text: 'Please analyze the attached content.' });
  }

  return blocks;
}

function buildGenerateContentParts(msg: IncomingMessage) {
  const parts: Array<
    | { text: string }
    | { inlineData: { mimeType: string; data: string } }
  > = [];

  if (msg.attachments && msg.attachments.length > 0) {
    for (const att of msg.attachments) {
      if (
        (att.kind === 'image' || (att.kind === 'document' && att.mimeType === 'application/pdf')) &&
        att.data
      ) {
        parts.push({
          inlineData: {
            mimeType: att.mimeType || 'image/png',
            data: att.data,
          },
        });
      } else if (att.textContent) {
        parts.push({
          text: `[Attached file: ${att.name}]\n\`\`\`\n${att.textContent.slice(0, 24000)}\n\`\`\``,
        });
      }
    }
  }

  const trimmedText = (msg.content || '').trim();
  if (trimmedText) {
    parts.push({ text: trimmedText });
  } else if (parts.length > 0) {
    parts.push({ text: 'Please analyze the attached content.' });
  }

  return parts;
}

interface ParsedApiError {
  code: 'MODEL_NOT_FOUND' | 'AUTH' | 'RATE_LIMIT' | 'UPSTREAM' | 'GENERAL';
  message: string;
}

function parseCleanGeminiError(err: unknown): ParsedApiError {
  const raw = err instanceof Error ? err.message : String(err ?? 'Unknown error');
  let cleanMsg = raw;
  let numericCode: number | undefined;
  let statusStr = '';

  const jsonStart = raw.indexOf('{');
  if (jsonStart !== -1) {
    try {
      const parsed = JSON.parse(raw.slice(jsonStart)) as {
        error?: { code?: number; status?: string; message?: string };
        code?: number;
        status?: string;
        message?: string;
      };
      const inner = parsed.error ?? parsed;
      if (typeof inner.code === 'number') numericCode = inner.code;
      if (typeof inner.status === 'string') statusStr = inner.status;
      if (typeof inner.message === 'string' && inner.message.trim()) {
        cleanMsg = inner.message.trim();
      }
    } catch {
      cleanMsg = raw.slice(0, jsonStart).trim() || raw;
    }
  }

  const combined = `${raw} ${cleanMsg} ${statusStr}`.toLowerCase();

  if (
    numericCode === 404 ||
    statusStr === 'NOT_FOUND' ||
    /\b404\b/.test(combined) ||
    combined.includes('not_found') ||
    combined.includes('is no longer available') ||
    combined.includes('is not found for api version') ||
    combined.includes('not supported for generatecontent')
  ) {
    return {
      code: 'MODEL_NOT_FOUND',
      message:
        'This AI model is unavailable. Open Settings → AI Model to switch to another Gemini model and try again.',
    };
  }

  if (
    numericCode === 403 ||
    numericCode === 401 ||
    combined.includes('api_key_invalid') ||
    combined.includes('permission_denied') ||
    combined.includes('api key not valid')
  ) {
    return {
      code: 'AUTH',
      message: 'API key is missing or invalid. Please check your Gemini API key in Settings.',
    };
  }

  if (
    numericCode === 429 ||
    statusStr === 'RESOURCE_EXHAUSTED' ||
    combined.includes('resource_exhausted') ||
    combined.includes('quota') ||
    combined.includes('rate limit')
  ) {
    return {
      code: 'RATE_LIMIT',
      message: 'Usage limit reached for this Gemini model right now. Please try again in a moment.',
    };
  }

  if (
    numericCode === 502 ||
    numericCode === 503 ||
    numericCode === 504 ||
    /\b(502|503|504)\b/.test(combined) ||
    combined.includes('bad gateway') ||
    combined.includes('unavailable') ||
    combined.includes('overloaded') ||
    combined.includes('econnreset') ||
    combined.includes('fetch failed')
  ) {
    return {
      code: 'UPSTREAM',
      message: 'Temporary upstream service issue. Please try again.',
    };
  }

  return {
    code: 'GENERAL',
    message:
      cleanMsg.replace(/\{[\s\S]*\}/g, '').trim() ||
      'Unable to complete your request. Please try again.',
  };
}

async function callKeylessPollinationsFallback(
  messages: IncomingMessage[],
  systemInstruction: string
): Promise<string | null> {
  try {
    const res = await fetch('https://text.pollinations.ai/openai', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'openai-fast',
        messages: [
          { role: 'system', content: systemInstruction },
          ...messages.map((m) => ({
            role: m.role,
            content:
              (m.content || '').trim() ||
              (m.attachments?.length ? '[User shared an attachment]' : 'Hello'),
          })),
        ],
      }),
      signal: AbortSignal.timeout(15000),
    });

    if (!res.ok) return null;
    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const text = data.choices?.[0]?.message?.content?.trim();
    return text || null;
  } catch {
    return null;
  }
}

export async function POST(request: Request): Promise<Response> {
  const body = (await request.json().catch(() => ({}))) as {
    messages?: IncomingMessage[];
    model?: string;
    useSearch?: boolean;
    language?: string;
    languageName?: string;
    userLocation?: { latitude: number; longitude: number } | null;
  };

  const messages = body.messages;
  if (!Array.isArray(messages) || messages.length === 0) {
    return new Response(JSON.stringify({ error: 'Messages array is required.' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
    });
  }

  const rawRequestedModel =
    (typeof body.model === 'string' && body.model.trim()) || DEFAULT_MODEL;
  const selectedModel =
    DEPRECATED_MODEL_REMAP[rawRequestedModel] || rawRequestedModel;
  const isCustomUnlistedModel = !KNOWN_PRESET_MODELS.has(selectedModel);
  const useSearch = body.useSearch ?? true;

  const langCode = typeof body.language === 'string' ? body.language.trim() : '';
  const langName = typeof body.languageName === 'string' ? body.languageName.trim() : '';
  const languageNote =
    langCode && langCode !== 'en' && langName
      ? `\nPreferred Language: ${langName} (${langCode}). Respond naturally in ${langName} unless the user writes or asks in a different language.`
      : '';

  const locationNote = body.userLocation
    ? `\nUser approximate coordinates (only use if they ask a local question): ${body.userLocation.latitude.toFixed(4)}, ${body.userLocation.longitude.toFixed(4)}.`
    : '';
  const systemInstruction = RABBIT_SYSTEM_INSTRUCTION + languageNote + locationNote;

  const headerKey = request.headers.get('x-gemini-api-key')?.trim();
  const apiKey = (process.env.GEMINI_API_KEY || headerKey || '').trim();

  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const sendEvent = (obj: unknown) => {
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(obj)}\n\n`));
      };

      try {
        if (!apiKey) {
          const fallbackReply = await callKeylessPollinationsFallback(
            messages,
            systemInstruction
          );
          if (fallbackReply) {
            sendEvent({ type: 'delta', text: fallbackReply });
            sendEvent({ type: 'done' });
            controller.close();
            return;
          }

          sendEvent({
            type: 'error',
            code: 'AUTH',
            model: selectedModel,
            message:
              'Server Gemini API key is not configured yet. Add GEMINI_API_KEY in Vercel Environment Variables or enter a key in Settings.',
          });
          controller.close();
          return;
        }

        const ai = new GoogleGenAI({
          apiKey,
          httpOptions: {
            headers: { 'User-Agent': 'aistudio-build' },
            retryOptions: { attempts: 1 },
          },
        });

        const sourcesMap = new Map<string, { url: string; title?: string }>();
        let streamedChars = 0;

        const runViaInteractions = async (targetModel: string, enableSearchTool: boolean) => {
          const lastMessage = messages[messages.length - 1];
          const hasHistory = messages.length > 1;
          const inputPayload = hasHistory
            ? messages.map((msg) =>
                msg.role === 'user'
                  ? { type: 'user_input' as const, content: buildUserBlocks(msg) }
                  : {
                      type: 'model_output' as const,
                      content: [{ type: 'text' as const, text: msg.content || '' }],
                    }
              )
            : buildUserBlocks(lastMessage);

          const thinkingLevel =
            targetModel === 'gemini-3.5-flash-lite' ? 'minimal' : 'low';

          const ixStream = await ai.interactions.create({
            model: targetModel,
            input: inputPayload as Parameters<typeof ai.interactions.create>[0]['input'],
            system_instruction: systemInstruction,
            generation_config: { thinking_level: thinkingLevel },
            ...(enableSearchTool ? { tools: [{ type: 'google_search' as const }] } : {}),
            stream: true,
            store: false,
          });

          for await (const event of ixStream) {
            if (event.event_type === 'step.delta' && event.delta?.type === 'text') {
              if (event.delta.text) {
                streamedChars += event.delta.text.length;
                sendEvent({ type: 'delta', text: event.delta.text });
              }
              const anns = (
                event.delta as {
                  annotations?: Array<{ type?: string; url?: string; title?: string }>;
                }
              ).annotations;
              if (Array.isArray(anns)) {
                for (const ann of anns) {
                  if (ann.type === 'url_citation' && ann.url && !sourcesMap.has(ann.url)) {
                    sourcesMap.set(ann.url, { url: ann.url, title: ann.title });
                  }
                }
              }
            } else if (event.event_type === 'interaction.completed') {
              const interactionObj = event.interaction as {
                output_text?: string;
                steps?: Array<{
                  type?: string;
                  content?: Array<{
                    type?: string;
                    text?: string;
                    annotations?: Array<{ type?: string; url?: string; title?: string }>;
                  }>;
                }>;
              };

              if (streamedChars === 0) {
                const fallbackText =
                  interactionObj?.output_text ||
                  (interactionObj?.steps ?? [])
                    .filter((s) => s.type === 'model_output')
                    .flatMap((s) => s.content ?? [])
                    .filter((b) => b.type === 'text' && b.text)
                    .map((b) => b.text)
                    .join('');

                if (fallbackText) {
                  streamedChars += fallbackText.length;
                  sendEvent({ type: 'delta', text: fallbackText });
                }
              }
            }
          }
        };

        const runViaGenerateContent = async (
          targetModel: string,
          enableSearchTool: boolean
        ) => {
          const contents = messages.map((msg) => ({
            role: msg.role === 'assistant' ? ('model' as const) : ('user' as const),
            parts: buildGenerateContentParts(msg),
          }));

          const disableThinking =
            targetModel === 'gemini-2.5-flash' || targetModel === 'gemini-2.5-flash-lite';

          const gcStream = await ai.models.generateContentStream({
            model: targetModel,
            contents,
            config: {
              systemInstruction,
              ...(disableThinking ? { thinkingConfig: { thinkingBudget: 0 } } : {}),
              ...(enableSearchTool ? { tools: [{ googleSearch: {} }] } : {}),
            },
          });

          for await (const chunk of gcStream) {
            if (chunk.text) {
              streamedChars += chunk.text.length;
              sendEvent({ type: 'delta', text: chunk.text });
            }
            const chunks = chunk.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
            for (const gc of chunks) {
              if (gc.web?.uri && !sourcesMap.has(gc.web.uri)) {
                sourcesMap.set(gc.web.uri, {
                  url: gc.web.uri,
                  title: gc.web.title,
                });
              }
            }
          }
        };

        const runWithTimeout = async <T,>(
          promise: Promise<T>,
          timeoutMs: number,
          label: string
        ): Promise<T> => {
          let timer: ReturnType<typeof setTimeout> | undefined;
          try {
            return await Promise.race([
              promise,
              new Promise<never>((_, reject) => {
                timer = setTimeout(() => reject(new Error(`${label} timed out`)), timeoutMs);
              }),
            ]);
          } finally {
            if (timer) clearTimeout(timer);
          }
        };

        const runSingleModelAttempt = async (
          targetModel: string,
          enableSearchTool: boolean
        ) => {
          const attemptTimeoutMs = enableSearchTool ? 3800 : 8500;
          const preferGenerateContent = targetModel.startsWith('gemini-2.5');
          if (preferGenerateContent) {
            try {
              await runWithTimeout(
                runViaGenerateContent(targetModel, enableSearchTool),
                attemptTimeoutMs,
                targetModel
              );
            } catch (gcErr) {
              const parsedGcErr = parseCleanGeminiError(gcErr);
              if (
                parsedGcErr.code === 'AUTH' ||
                parsedGcErr.code === 'RATE_LIMIT' ||
                parsedGcErr.code === 'MODEL_NOT_FOUND' ||
                streamedChars > 0
              ) {
                throw gcErr;
              }
              await runWithTimeout(
                runViaInteractions(targetModel, enableSearchTool),
                attemptTimeoutMs,
                targetModel
              );
            }
          } else {
            try {
              await runWithTimeout(
                runViaInteractions(targetModel, enableSearchTool),
                attemptTimeoutMs,
                targetModel
              );
            } catch (ixErr) {
              const parsedIxErr = parseCleanGeminiError(ixErr);
              if (
                parsedIxErr.code === 'AUTH' ||
                parsedIxErr.code === 'RATE_LIMIT' ||
                parsedIxErr.code === 'MODEL_NOT_FOUND' ||
                streamedChars > 0
              ) {
                throw ixErr;
              }
              await runWithTimeout(
                runViaGenerateContent(targetModel, enableSearchTool),
                attemptTimeoutMs,
                targetModel
              );
            }
          }
        };

        const lastUserText = (messages[messages.length - 1]?.content || '').trim();
        const isCasualGreeting =
          lastUserText.length <= 24 &&
          /^(hi|hello|hey|yo|sup|hiya|good\s+(morning|afternoon|evening)|how\s+are\s+you|thanks|thank\s+you|ok|okay)[!?.]*$/i.test(
            lastUserText
          );

        const candidateModels = isCustomUnlistedModel
          ? [selectedModel]
          : Array.from(new Set([selectedModel, ...FREE_TIER_FALLBACK_MODELS]));

        let lastModelError: unknown = null;
        let failedModelName = selectedModel;
        let searchDisabledForTurn = !useSearch || isCasualGreeting;

        for (const candidateModel of candidateModels) {
          if (streamedChars > 0) break;
          const trySearch = !searchDisabledForTurn;
          try {
            try {
              await runSingleModelAttempt(candidateModel, trySearch);
            } catch (searchErr) {
              const parsed = parseCleanGeminiError(searchErr);
              if (parsed.code === 'AUTH' || streamedChars > 0) {
                throw searchErr;
              }
              if (trySearch) {
                searchDisabledForTurn = true;
                await runSingleModelAttempt(candidateModel, false);
              } else {
                throw searchErr;
              }
            }

            if (streamedChars > 0) {
              lastModelError = null;
              break;
            }
          } catch (modelErr) {
            lastModelError = modelErr;
            failedModelName = candidateModel;
            const parsed = parseCleanGeminiError(modelErr);
            if (parsed.code === 'AUTH' || streamedChars > 0) {
              throw modelErr;
            }
            if (parsed.code === 'MODEL_NOT_FOUND' && isCustomUnlistedModel) {
              throw modelErr;
            }
            if (!isCustomUnlistedModel) {
              continue;
            }
            throw modelErr;
          }
        }

        if (streamedChars === 0) {
          const fallbackReply = await callKeylessPollinationsFallback(
            messages,
            systemInstruction
          );
          if (fallbackReply) {
            sendEvent({ type: 'delta', text: fallbackReply });
            sendEvent({ type: 'done' });
            controller.close();
            return;
          }
        }

        if (streamedChars === 0 && lastModelError) {
          const parsedFinal = parseCleanGeminiError(lastModelError);
          sendEvent({
            type: 'error',
            code:
              parsedFinal.code === 'MODEL_NOT_FOUND' && !isCustomUnlistedModel
                ? 'GENERAL'
                : parsedFinal.code,
            model: failedModelName,
            message: parsedFinal.message,
          });
          controller.close();
          return;
        }

        if (streamedChars === 0) {
          sendEvent({
            type: 'error',
            code: 'GENERAL',
            message: 'Model completed without returning text. Please try again.',
          });
          controller.close();
          return;
        }

        if (sourcesMap.size > 0) {
          sendEvent({
            type: 'sources',
            sources: Array.from(sourcesMap.values()),
          });
        }

        sendEvent({ type: 'done' });
        controller.close();
      } catch (err: unknown) {
        const parsed = parseCleanGeminiError(err);
        sendEvent({
          type: 'error',
          code:
            parsed.code === 'MODEL_NOT_FOUND' && !isCustomUnlistedModel
              ? 'GENERAL'
              : parsed.code,
          model: selectedModel,
          message: parsed.message,
        });
        controller.close();
      }
    },
  });

  return new Response(stream, {
    status: 200,
    headers: {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    },
  });
}
