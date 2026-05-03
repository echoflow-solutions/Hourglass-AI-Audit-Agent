'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Mic, MicOff } from 'lucide-react';
import { cn } from '@/lib/utils';

// =============================================================================
// Web Speech API: minimal types
// The Web Speech API is not in lib.dom.d.ts. We define the surface we use here
// so we can keep the rest of the file fully typed.
// =============================================================================

interface SpeechRecognitionAlt {
  transcript: string;
  confidence: number;
}

interface SpeechRecognitionRes {
  isFinal: boolean;
  length: number;
  0: SpeechRecognitionAlt;
}

interface SpeechRecognitionResults {
  length: number;
  [index: number]: SpeechRecognitionRes;
}

interface SpeechRecognitionEventLike extends Event {
  resultIndex: number;
  results: SpeechRecognitionResults;
}

interface SpeechRecognitionErrorEventLike extends Event {
  error: string;
}

interface SpeechRecognitionLike extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((this: SpeechRecognitionLike, ev: SpeechRecognitionEventLike) => void) | null;
  onerror: ((this: SpeechRecognitionLike, ev: SpeechRecognitionErrorEventLike) => void) | null;
  onend: ((this: SpeechRecognitionLike, ev: Event) => void) | null;
}

interface SpeechRecognitionConstructor {
  new (): SpeechRecognitionLike;
}

declare global {
  interface Window {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  }
}

export interface VoiceInputProps {
  onTranscript: (text: string) => void;
  onListening: (isListening: boolean) => void;
  disabled?: boolean;
  className?: string;
}

export function VoiceInput({
  onTranscript,
  onListening,
  disabled,
  className,
}: VoiceInputProps) {
  const [supported, setSupported] = useState<boolean | null>(null);
  const [listening, setListening] = useState(false);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  // Final transcript that we keep across the whole recording session.
  const finalTranscriptRef = useRef('');
  // Stash live callbacks in refs so we don't need to re-create the recogniser
  // every time the parent re-renders.
  const onTranscriptRef = useRef(onTranscript);
  const onListeningRef = useRef(onListening);
  useEffect(() => {
    onTranscriptRef.current = onTranscript;
  }, [onTranscript]);
  useEffect(() => {
    onListeningRef.current = onListening;
  }, [onListening]);

  // Detect support after mount only — `window` does not exist on the server.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const ctor = window.SpeechRecognition ?? window.webkitSpeechRecognition;
    setSupported(Boolean(ctor));
  }, []);

  // Build the recogniser lazily.
  const ensureRecogniser = useCallback((): SpeechRecognitionLike | null => {
    if (recognitionRef.current) return recognitionRef.current;
    if (typeof window === 'undefined') return null;
    const ctor = window.SpeechRecognition ?? window.webkitSpeechRecognition;
    if (!ctor) return null;

    const rec = new ctor();
    rec.continuous = true;
    rec.interimResults = true;
    rec.lang = (typeof navigator !== 'undefined' && navigator.language) || 'en-AU';

    rec.onresult = (event) => {
      let interim = '';
      // Iterate from the result index that just changed onward.
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        const text = result[0]?.transcript ?? '';
        if (result.isFinal) {
          finalTranscriptRef.current = (finalTranscriptRef.current + ' ' + text).trim();
        } else {
          interim += text;
        }
      }
      const live = (finalTranscriptRef.current + ' ' + interim).trim();
      // Stream the live transcript to the parent so the textarea can fill in
      // as the user speaks, but only commit it when listening stops.
      if (live.length > 0) {
        onTranscriptRef.current(live);
      }
    };

    rec.onend = () => {
      setListening(false);
      onListeningRef.current(false);
      // Emit final committed transcript one last time on stop.
      const final = finalTranscriptRef.current.trim();
      if (final.length > 0) {
        onTranscriptRef.current(final);
      }
    };

    rec.onerror = () => {
      setListening(false);
      onListeningRef.current(false);
    };

    recognitionRef.current = rec;
    return rec;
  }, []);

  const start = useCallback(() => {
    const rec = ensureRecogniser();
    if (!rec) return;
    finalTranscriptRef.current = '';
    try {
      rec.start();
      setListening(true);
      onListeningRef.current(true);
    } catch {
      // Already started — no-op.
    }
  }, [ensureRecogniser]);

  const stop = useCallback(() => {
    const rec = recognitionRef.current;
    if (!rec) return;
    try {
      rec.stop();
    } catch {
      // ignored
    }
  }, []);

  // Cleanup on unmount — abort any in-flight recognition.
  useEffect(() => {
    return () => {
      const rec = recognitionRef.current;
      if (rec) {
        try {
          rec.abort();
        } catch {
          // ignored
        }
      }
    };
  }, []);

  // Don't render anything until we know support state. After that, hide the
  // button entirely if the browser can't do speech recognition.
  if (supported === null || supported === false) {
    return null;
  }

  const onClick = () => {
    if (disabled) return;
    if (listening) stop();
    else start();
  };

  return (
    <div className={cn('flex items-center gap-2', className)}>
      {listening && (
        <span className="hidden sm:inline-flex items-center gap-1.5 text-[11px] font-medium text-red-600">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75 animate-ping" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-red-500" />
          </span>
          Listening…
        </span>
      )}
      <button
        type="button"
        onClick={onClick}
        disabled={disabled}
        aria-pressed={listening}
        aria-label={listening ? 'Stop voice input' : 'Start voice input'}
        title={listening ? 'Stop voice input' : 'Speak your reply'}
        className={cn(
          'inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border transition-all duration-200',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hourglass-green/40 focus-visible:ring-offset-2 focus-visible:ring-offset-white',
          'disabled:opacity-40 disabled:cursor-not-allowed',
          listening
            ? 'border-red-200 bg-red-50 text-red-600 animate-pulse-soft hover:bg-red-100'
            : 'border-hourglass-border bg-white text-hourglass-body hover:border-hourglass-black/25 hover:text-hourglass-black'
        )}
      >
        {listening ? (
          <MicOff className="h-4 w-4" strokeWidth={2.2} />
        ) : (
          <Mic className="h-4 w-4" strokeWidth={2.2} />
        )}
      </button>
    </div>
  );
}
