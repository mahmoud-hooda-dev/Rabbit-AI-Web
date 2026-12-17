import { GoogleGenAI } from '@google/genai';

function pcmToWavBase64(base64Pcm: string, sampleRate = 24000, channels = 1, bitDepth = 16): string {
  const pcmData = Buffer.from(base64Pcm, 'base64');
  const byteRate = (sampleRate * channels * bitDepth) / 8;
  const blockAlign = (channels * bitDepth) / 8;
  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + pcmData.length, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(channels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitDepth, 34);
  header.write('data', 36);
  header.writeUInt32LE(pcmData.length, 40);
  return Buffer.concat([header, pcmData]).toString('base64');
}

function cleanTextForSpeech(raw: string): string {
  return raw
    .replace(/```[\s\S]*?```/g, ' Code block omitted. ')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/[*_~>-]{1,3}/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 3200);
}

export async function POST(request: Request): Promise<Response> {
  const body = (await request.json().catch(() => ({}))) as {
    text?: string;
    voice?: string;
  };
  const allowedVoices = new Set(['Aoede', 'Zephyr', 'Puck', 'Charon']);
  const selectedVoice = allowedVoices.has(body.voice || '') ? (body.voice as string) : 'Aoede';
  const speechText = cleanTextForSpeech(body.text || '');

  if (!speechText) {
    return new Response(
      JSON.stringify({ error: 'No readable text provided for audio playback.' }),
      { status: 400, headers: { 'Content-Type': 'application/json; charset=utf-8' } }
    );
  }

  const headerKey = request.headers.get('x-gemini-api-key')?.trim();
  const apiKey = (process.env.GEMINI_API_KEY || headerKey || '').trim();
  if (!apiKey) {
    return new Response(
      JSON.stringify({
        audioDataUrl: null,
        fallbackToBrowserTTS: true,
        voice: selectedVoice,
      }),
      { status: 200, headers: { 'Content-Type': 'application/json; charset=utf-8' } }
    );
  }

  try {
    const audioAi = new GoogleGenAI({
      apiKey,
      apiVersion: 'v1beta',
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });

    const extractAndReturnAudioPart = (
      parts: Array<{ inlineData?: { data?: string; mimeType?: string } }>
    ) => {
      const audioPart = parts.find((p) => p.inlineData?.data);
      if (!audioPart?.inlineData?.data) return null;

      const rawMime = audioPart.inlineData.mimeType || 'audio/wav';
      let base64Out = audioPart.inlineData.data;
      let outMime = rawMime;

      if (rawMime.toLowerCase().includes('l16') || rawMime.toLowerCase().includes('pcm')) {
        const rateMatch = rawMime.match(/rate=(\d+)/i);
        const rate = rateMatch ? Number(rateMatch[1]) : 24000;
        base64Out = pcmToWavBase64(base64Out, rate);
        outMime = 'audio/wav';
      }

      return {
        audioDataUrl: `data:${outMime};base64,${base64Out}`,
        mimeType: outMime,
        voice: selectedVoice,
      };
    };

    try {
      const flashAudioRes = await audioAi.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: speechText,
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: selectedVoice },
            },
          },
        },
      });
      const extracted = extractAndReturnAudioPart(
        flashAudioRes.candidates?.[0]?.content?.parts ?? []
      );
      if (extracted) {
        return new Response(JSON.stringify(extracted), {
          status: 200,
          headers: { 'Content-Type': 'application/json; charset=utf-8' },
        });
      }
    } catch {
      // Fall through
    }

    try {
      const interaction = await audioAi.interactions.create({
        model: 'gemini-3.8-flash-lite-tts',
        input: speechText,
        response_format: { type: 'audio' },
        generation_config: {
          speech_config: [{ language: 'en-US', voice: selectedVoice }],
        },
        store: false,
      });

      const audio = interaction.output_audio;
      if (audio?.data) {
        const mimeType = audio.mime_type || 'audio/wav';
        return new Response(
          JSON.stringify({
            audioDataUrl: `data:${mimeType};base64,${audio.data}`,
            mimeType,
            voice: selectedVoice,
          }),
          { status: 200, headers: { 'Content-Type': 'application/json; charset=utf-8' } }
        );
      }
    } catch {
      // Fall through
    }

    try {
      const previewTtsRes = await audioAi.models.generateContent({
        model: 'gemini-2.5-flash-preview-tts',
        contents: speechText,
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: selectedVoice },
            },
          },
        },
      });
      const extracted = extractAndReturnAudioPart(
        previewTtsRes.candidates?.[0]?.content?.parts ?? []
      );
      if (extracted) {
        return new Response(JSON.stringify(extracted), {
          status: 200,
          headers: { 'Content-Type': 'application/json; charset=utf-8' },
        });
      }
    } catch {
      // Fall through to browser TTS
    }
  } catch {
    // Fall through to browser TTS
  }

  return new Response(
    JSON.stringify({
      audioDataUrl: null,
      fallbackToBrowserTTS: true,
      voice: selectedVoice,
    }),
    { status: 200, headers: { 'Content-Type': 'application/json; charset=utf-8' } }
  );
}
