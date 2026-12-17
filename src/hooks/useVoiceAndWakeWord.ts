import { useCallback, useEffect, useRef, useState } from 'react';

interface SpeechRecognitionAlternative {
  transcript: string;
  confidence: number;
}

interface SpeechRecognitionResult {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternative;
}

interface SpeechRecognitionResultList {
  length: number;
  [index: number]: SpeechRecognitionResult;
}

interface SpeechRecognitionEvent extends Event {
  resultIndex: number;
  results: SpeechRecognitionResultList;
}

interface SpeechRecognitionInstance extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((ev: SpeechRecognitionEvent) => void) | null;
  onerror: ((ev: Event & { error?: string }) => void) | null;
  onend: (() => void) | null;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionInstance;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

export function useVoiceAndWakeWord(options: {
  onDictationText: (text: string) => void;
  onWakeCommand: (commandText: string) => void;
  speechLocale?: string;
}) {
  const { onDictationText, onWakeCommand, speechLocale } = options;
  const [isSupported] = useState(() => !!getSpeechRecognitionCtor());
  const [isDictating, setIsDictating] = useState(false);
  const [wakeWordEnabled, setWakeWordEnabled] = useState(false);
  const [wakeStatus, setWakeStatus] = useState<'idle' | 'listening' | 'triggered'>('idle');
  const [voiceError, setVoiceError] = useState<string | null>(null);

  const dictationRef = useRef<SpeechRecognitionInstance | null>(null);
  const wakeRef = useRef<SpeechRecognitionInstance | null>(null);
  const wakeEnabledRef = useRef(wakeWordEnabled);
  wakeEnabledRef.current = wakeWordEnabled;

  const speechLocaleRef = useRef(speechLocale);
  speechLocaleRef.current = speechLocale;

  const onDictationRef = useRef(onDictationText);
  onDictationRef.current = onDictationText;

  const onWakeCommandRef = useRef(onWakeCommand);
  onWakeCommandRef.current = onWakeCommand;

  const stopDictation = useCallback(() => {
    if (dictationRef.current) {
      try {
        dictationRef.current.stop();
      } catch {
        // ignore
      }
      dictationRef.current = null;
    }
    setIsDictating(false);
  }, []);

  const toggleDictation = useCallback(() => {
    setVoiceError(null);
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setVoiceError('Voice recognition is not supported in this browser.');
      return;
    }

    if (isDictating) {
      stopDictation();
      return;
    }

    // Pause wake-word briefly while direct dictation is active
    if (wakeRef.current) {
      try {
        wakeRef.current.abort();
      } catch {
        // ignore
      }
    }

    const rec = new Ctor();
    rec.continuous = false;
    rec.interimResults = true;
    rec.lang = speechLocaleRef.current || navigator.language || 'en-US';

    let finalTranscript = '';

    rec.onresult = (event) => {
      let interim = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const res = event.results[i];
        if (res.isFinal) {
          finalTranscript += res[0].transcript + ' ';
        } else {
          interim += res[0].transcript;
        }
      }
      const combined = (finalTranscript + interim).trim();
      if (combined) {
        onDictationRef.current(combined);
      }
    };

    rec.onerror = (ev) => {
      if (ev.error && ev.error !== 'aborted' && ev.error !== 'no-speech') {
        setVoiceError(`Microphone error: ${ev.error}`);
      }
      setIsDictating(false);
    };

    rec.onend = () => {
      setIsDictating(false);
      dictationRef.current = null;
    };

    try {
      dictationRef.current = rec;
      setIsDictating(true);
      rec.start();
    } catch {
      setIsDictating(false);
      setVoiceError('Unable to access microphone.');
    }
  }, [isDictating, stopDictation]);

  // "Hey Rabbit" continuous wake-word engine
  useEffect(() => {
    if (!wakeWordEnabled || isDictating) {
      if (wakeRef.current) {
        try {
          wakeRef.current.abort();
        } catch {
          // ignore
        }
        wakeRef.current = null;
      }
      if (!wakeWordEnabled) setWakeStatus('idle');
      return;
    }

    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setVoiceError('Hey Rabbit wake-word requires Web Speech API support (Chrome, Edge, or Safari).');
      setWakeWordEnabled(false);
      return;
    }

    let cancelled = false;
    let restartTimer: number | null = null;
    let triggerMode = false;

    const startWakeListener = () => {
      if (cancelled || !wakeEnabledRef.current) return;
      const rec = new Ctor();
      rec.continuous = true;
      rec.interimResults = true;
      rec.lang = speechLocaleRef.current || navigator.language || 'en-US';
      wakeRef.current = rec;
      setWakeStatus('listening');

      rec.onresult = (event) => {
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const result = event.results[i];
          const raw = result[0].transcript.trim();
          const lower = raw.toLowerCase();

          const wakeMatch = lower.match(/\b(hey\s+rabbit|ok\s+rabbit|hi\s+rabbit|rabbit)\b(.*)$/i);
          if (wakeMatch) {
            setWakeStatus('triggered');
            triggerMode = true;
            const trailing = (wakeMatch[2] || '').replace(/^[,:\s]+/, '').trim();
            if (result.isFinal && trailing.length > 1) {
              onWakeCommandRef.current(trailing);
              triggerMode = false;
              setWakeStatus('listening');
            } else if (trailing.length > 0) {
              onDictationRef.current(trailing);
            }
          } else if (triggerMode && result.isFinal && raw.length > 1) {
            onWakeCommandRef.current(raw);
            triggerMode = false;
            setWakeStatus('listening');
          }
        }
      };

      rec.onerror = (ev) => {
        if (ev.error === 'not-allowed' || ev.error === 'service-not-allowed') {
          setVoiceError('Microphone permission denied for Hey Rabbit wake-word.');
          setWakeWordEnabled(false);
          setWakeStatus('idle');
        }
      };

      rec.onend = () => {
        if (!cancelled && wakeEnabledRef.current) {
          restartTimer = window.setTimeout(startWakeListener, 350);
        } else {
          setWakeStatus('idle');
        }
      };

      try {
        rec.start();
      } catch {
        // Ignore duplicate start errors
      }
    };

    startWakeListener();

    return () => {
      cancelled = true;
      if (restartTimer) window.clearTimeout(restartTimer);
      if (wakeRef.current) {
        try {
          wakeRef.current.abort();
        } catch {
          // ignore
        }
        wakeRef.current = null;
      }
    };
  }, [wakeWordEnabled, isDictating]);

  const toggleWakeWord = useCallback(() => {
    setVoiceError(null);
    if (!getSpeechRecognitionCtor()) {
      setVoiceError('Voice wake-word is unavailable in this browser.');
      return;
    }
    setWakeWordEnabled((prev) => !prev);
  }, []);

  return {
    isSupported,
    isDictating,
    wakeWordEnabled,
    wakeStatus,
    voiceError,
    clearVoiceError: () => setVoiceError(null),
    toggleDictation,
    toggleWakeWord,
  };
}
