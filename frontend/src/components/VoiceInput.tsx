import { useState, useRef, useCallback } from "react";
import Button from "./ui/Button";
import { cn } from "../lib/cn";
import { askVoiceAI, type VoiceAskResult } from "../lib/api";

export interface VoiceInputProps {
  /** Called when voice ask completes with answer, transcript, and language_code. */
  onVoiceResult?: (result: VoiceAskResult) => void;
  onError?: (message: string) => void;
  disabled?: boolean;
  className?: string;
}

const MIME = "audio/webm;codecs=opus";

/**
 * Record voice → send to backend (AssemblyAI STT + LLM) → return text + answer in user's language.
 * Parent can speak the answer via SpeechSynthesis using language_code.
 */
export function VoiceInput({ onVoiceResult, onError, disabled, className }: VoiceInputProps) {
  const [recording, setRecording] = useState(false);
  const [sending, setSending] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const stopAndSend = useCallback(() => {
    const mr = mediaRecorderRef.current;
    if (!mr || mr.state === "inactive") return;
    mr.onstop = async () => {
      const blob = new Blob(chunksRef.current, { type: MIME });
      chunksRef.current = [];
      if (blob.size === 0) {
        onError?.("No audio recorded.");
        setSending(false);
        return;
      }
      try {
        const result = await askVoiceAI(blob);
        onVoiceResult?.(result);
      } catch (e) {
        onError?.(e instanceof Error ? e.message : "Voice request failed.");
      } finally {
        setSending(false);
      }
    };
    mr.stop();
  }, [onVoiceResult, onError]);

  const toggleRecording = async () => {
    if (disabled || sending) return;
    if (recording) {
      setSending(true);
      stopAndSend();
      setRecording(false);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream);
      mediaRecorderRef.current = mr;
      chunksRef.current = [];
      mr.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      mr.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
      };
      mr.start(200);
      setRecording(true);
    } catch (e) {
      onError?.(e instanceof Error ? e.message : "Microphone access denied.");
    }
  };

  return (
    <div className={cn("flex items-center gap-2", className)}>
      <Button
        type="button"
        variant={recording ? "danger" : "secondary"}
        size="sm"
        onClick={toggleRecording}
        disabled={disabled || sending}
        loading={sending}
        aria-pressed={recording}
        aria-label={recording ? "Stop and send" : "Start voice input"}
      >
        {recording ? (
          <>
            <span className="inline-block h-2 w-2 animate-pulse rounded-full bg-white" aria-hidden />
            Tap to send
          </>
        ) : sending ? (
          "Sending…"
        ) : (
          <>Voice</>
        )}
      </Button>
      <span className="text-small text-surface-muted">
        {recording ? "Speaking… then tap to send." : "Speak in your language; answer in text + voice."}
      </span>
    </div>
  );
}

export default VoiceInput;
