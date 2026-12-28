import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  Eye,
  EyeOff,
  Loader2,
  Mic,
  MicOff,
  PhoneOff,
  RotateCcw,
  Send,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { Scenario, SpeakingPace, TranscriptTurn } from '../types';
import {
  countCompletedGoals,
  evaluateGoalProgress,
  formatDuration,
} from '../utils/sessionLogic';
import {
  computeRmsLevel,
  downsampleFloat32,
  float32ToPcmBase64,
  pcmBase64ToFloat32,
} from '../utils/audioPcm';

interface LiveStudioProps {
  scenario: Scenario;
  pace: SpeakingPace;
  onChangePace: (pace: SpeakingPace) => void;
  turns: TranscriptTurn[];
  onAddTurn: (turn: TranscriptTurn) => void;
  onAppendTranscriptDelta: (speaker: 'user' | 'partner', delta: string) => void;
  onFinalizeLiveTurn: (speaker: 'user' | 'partner') => void;
  onResetSession: () => void;
  onBackToScenarios: () => void;
  onRequestReview: (durationSeconds: number, completedGoals: number) => void;
  isGeneratingReview: boolean;
  reviewError: string | null;
}

type VoiceStatus = 'idle' | 'connecting' | 'listening' | 'speaking' | 'error';

export function LiveStudio({
  scenario,
  pace,
  onChangePace,
  turns,
  onAddTurn,
  onAppendTranscriptDelta,
  onFinalizeLiveTurn,
  onResetSession,
  onBackToScenarios,
  onRequestReview,
  isGeneratingReview,
  reviewError,
}: LiveStudioProps) {
  const [voiceStatus, setVoiceStatus] = useState<VoiceStatus>('idle');
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [isMicMuted, setIsMicMuted] = useState(false);
  const [isSpeakerMuted, setIsSpeakerMuted] = useState(false);
  const [audioLevel, setAudioLevel] = useState(0);
  const [showHelpers, setShowHelpers] = useState(true);
  const [draftText, setDraftText] = useState('');
  const [isSendingText, setIsSendingText] = useState(false);
  const [textError, setTextError] = useState<string | null>(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [manualGoalOverrides, setManualGoalOverrides] = useState<Record<string, boolean>>({});
  const [imageFailed, setImageFailed] = useState(false);

  const wsRef = useRef<WebSocket | null>(null);
  const inputCtxRef = useRef<AudioContext | null>(null);
  const outputCtxRef = useRef<AudioContext | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const nextPlayTimeRef = useRef<number>(0);
  const activeSourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const isMicMutedRef = useRef(isMicMuted);
  const isSpeakerMutedRef = useRef(isSpeakerMuted);
  const transcriptContainerRef = useRef<HTMLDivElement | null>(null);

  isMicMutedRef.current = isMicMuted;
  isSpeakerMutedRef.current = isSpeakerMuted;

  const goalProgress = useMemo(
    () => evaluateGoalProgress(scenario, turns, manualGoalOverrides),
    [scenario, turns, manualGoalOverrides]
  );
  const completedGoalCount = countCompletedGoals(goalProgress);
  const userTurnCount = turns.filter((t) => t.speaker === 'user').length;

  useEffect(() => {
    setImageFailed(false);
    setManualGoalOverrides({});
    setElapsedSeconds(0);
    setTextError(null);
    setVoiceError(null);
    stopVoiceSession();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scenario.id]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [scenario.id]);

  useEffect(() => {
    const container = transcriptContainerRef.current;
    if (container && turns.length > 1) {
      container.scrollTop = container.scrollHeight;
    }
  }, [turns.length]);

  useEffect(() => {
    return () => {
      stopVoiceSession();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function clearScheduledPlayback() {
    for (const source of activeSourcesRef.current) {
      try {
        source.stop();
      } catch {
        // Ignore already stopped buffer
      }
    }
    activeSourcesRef.current.clear();
    if (outputCtxRef.current) {
      nextPlayTimeRef.current = outputCtxRef.current.currentTime;
    } else {
      nextPlayTimeRef.current = 0;
    }
  }

  function playPcm24kChunk(base64Audio: string) {
    if (isSpeakerMutedRef.current) return;
    const ctx = outputCtxRef.current;
    if (!ctx) return;

    if (ctx.state === 'suspended') {
      void ctx.resume();
    }

    const float32 = pcmBase64ToFloat32(base64Audio);
    if (float32.length === 0) return;

    const audioBuffer = ctx.createBuffer(1, float32.length, 24000);
    audioBuffer.getChannelData(0).set(float32);

    const source = ctx.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(ctx.destination);

    const now = ctx.currentTime;
    const startAt = Math.max(now + 0.02, nextPlayTimeRef.current);
    source.start(startAt);
    nextPlayTimeRef.current = startAt + audioBuffer.duration;

    activeSourcesRef.current.add(source);
    setVoiceStatus('speaking');

    source.onended = () => {
      activeSourcesRef.current.delete(source);
      if (activeSourcesRef.current.size === 0 && wsRef.current?.readyState === WebSocket.OPEN) {
        setVoiceStatus('listening');
      }
    };
  }

  function stopVoiceSession() {
    clearScheduledPlayback();

    if (processorRef.current) {
      processorRef.current.disconnect();
      processorRef.current.onaudioprocess = null;
      processorRef.current = null;
    }
    if (mediaStreamRef.current) {
      for (const track of mediaStreamRef.current.getTracks()) {
        track.stop();
      }
      mediaStreamRef.current = null;
    }
    if (inputCtxRef.current) {
      void inputCtxRef.current.close().catch(() => {});
      inputCtxRef.current = null;
    }
    if (outputCtxRef.current) {
      void outputCtxRef.current.close().catch(() => {});
      outputCtxRef.current = null;
    }
    if (wsRef.current) {
      try {
        wsRef.current.close();
      } catch {
        // Ignore close errors
      }
      wsRef.current = null;
    }
    setAudioLevel(0);
    setVoiceStatus('idle');
  }

  async function startVoiceSession() {
    setVoiceError(null);
    setTextError(null);
    setVoiceStatus('connecting');

    if (!navigator.mediaDevices?.getUserMedia) {
      setVoiceStatus('error');
      setVoiceError(
        'Microphone access is unavailable in this browser. You can still practice by typing below.'
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          channelCount: 1,
          echoCancellation: true,
          noiseSuppression: true,
        },
      });
      mediaStreamRef.current = stream;

      const inputCtx = new AudioContext({ sampleRate: 16000 });
      const outputCtx = new AudioContext({ sampleRate: 24000 });
      inputCtxRef.current = inputCtx;
      outputCtxRef.current = outputCtx;
      nextPlayTimeRef.current = outputCtx.currentTime;

      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const ws = new WebSocket(`${protocol}//${window.location.host}/ws/live`);
      wsRef.current = ws;

      ws.onopen = () => {
        ws.send(
          JSON.stringify({
            type: 'start',
            scenarioId: scenario.id,
            pace,
          })
        );
      };

      ws.onmessage = (event) => {
        let msg: {
          type?: string;
          data?: string;
          text?: string;
          message?: string;
        };
        try {
          msg = JSON.parse(event.data);
        } catch {
          return;
        }

        if (msg.type === 'ready') {
          setVoiceStatus('listening');
          const source = inputCtx.createMediaStreamSource(stream);
          const processor = inputCtx.createScriptProcessor(4096, 1, 1);
          processorRef.current = processor;

          processor.onaudioprocess = (e) => {
            if (isMicMutedRef.current || ws.readyState !== WebSocket.OPEN) {
              setAudioLevel(0);
              return;
            }
            const rawChannel = e.inputBuffer.getChannelData(0);
            const level = computeRmsLevel(rawChannel);
            setAudioLevel(level);
            const samples16k =
              inputCtx.sampleRate !== 16000
                ? downsampleFloat32(rawChannel, inputCtx.sampleRate, 16000)
                : rawChannel;
            const b64 = float32ToPcmBase64(samples16k);
            ws.send(JSON.stringify({ type: 'audio', data: b64 }));
          };

          source.connect(processor);
          processor.connect(inputCtx.destination);
          return;
        }

        if (msg.type === 'audio' && msg.data) {
          playPcm24kChunk(msg.data);
          return;
        }

        if (msg.type === 'inputTranscript' && msg.text) {
          onAppendTranscriptDelta('user', msg.text);
          return;
        }

        if (msg.type === 'outputTranscript' && msg.text) {
          onAppendTranscriptDelta('partner', msg.text);
          return;
        }

        if (msg.type === 'interrupted') {
          clearScheduledPlayback();
          onFinalizeLiveTurn('partner');
          setVoiceStatus('listening');
          return;
        }

        if (msg.type === 'turnComplete') {
          onFinalizeLiveTurn('user');
          onFinalizeLiveTurn('partner');
          if (activeSourcesRef.current.size === 0) {
            setVoiceStatus('listening');
          }
          return;
        }

        if (msg.type === 'error') {
          setVoiceError(msg.message || 'Voice connection encountered an error.');
          setVoiceStatus('error');
        }
      };

      ws.onerror = () => {
        setVoiceError('Could not maintain the live voice connection. Try typing or reconnecting.');
        setVoiceStatus('error');
      };

      ws.onclose = () => {
        setAudioLevel(0);
        setVoiceStatus((prev) => (prev === 'error' ? 'error' : 'idle'));
      };
    } catch (err) {
      stopVoiceSession();
      const message =
        err instanceof Error && err.name === 'NotAllowedError'
          ? 'Microphone permission was denied. Allow microphone access or continue by typing below.'
          : 'Unable to start microphone audio. You can still practice by typing below.';
      setVoiceError(message);
      setVoiceStatus('error');
    }
  }

  function handlePaceSwitch(nextPace: SpeakingPace) {
    onChangePace(nextPace);
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'pace', pace: nextPace }));
    }
  }

  async function handleSendText(textToSend: string) {
    const clean = textToSend.trim();
    if (!clean || isSendingText) return;

    setTextError(null);
    setDraftText('');

    const userTurn: TranscriptTurn = {
      id: `turn-u-${Date.now()}`,
      speaker: 'user',
      text: clean,
      timestamp: Date.now(),
      mode: 'text',
    };
    onAddTurn(userTurn);

    // If live voice WebSocket is active, route directly to Gemini Live session
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'text', text: clean }));
      return;
    }

    setIsSendingText(true);
    try {
      const response = await fetch('/api/chat/turn', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          scenarioId: scenario.id,
          pace,
          turns: [...turns, userTurn],
          userMessage: clean,
        }),
      });
      const data = (await response.json()) as {
        reply?: string;
        reading?: string;
        english?: string;
        error?: string;
      };
      if (!response.ok) {
        throw new Error(data.error || 'Could not reach conversation partner.');
      }

      onAddTurn({
        id: `turn-p-${Date.now()}`,
        speaker: 'partner',
        text: data.reply || scenario.openingLine,
        reading: data.reading,
        english: data.english,
        timestamp: Date.now(),
        mode: 'text',
      });
    } catch (err) {
      setTextError(err instanceof Error ? err.message : 'Something went wrong sending your turn.');
    } finally {
      setIsSendingText(false);
    }
  }

  function handleFormSubmit(e: React.FormEvent) {
    e.preventDefault();
    void handleSendText(draftText);
  }

  function handleFinishSession() {
    stopVoiceSession();
    onRequestReview(elapsedSeconds, completedGoalCount);
  }

  const isVoiceConnected = voiceStatus === 'listening' || voiceStatus === 'speaking';

  const statusText =
    voiceStatus === 'connecting'
      ? 'Connecting live voice...'
      : voiceStatus === 'speaking'
      ? `${scenario.personaName} is speaking`
      : voiceStatus === 'listening'
      ? isMicMuted
        ? 'Microphone muted'
        : 'Listening to you'
      : voiceStatus === 'error'
      ? 'Voice unavailable — text ready'
      : 'Voice ready when you are';

  return (
    <main className="mx-auto max-w-[1200px] px-6 py-8">
      {/* Studio Breadcrumb & Header */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-[#E2DFD7] pb-5">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => {
              stopVoiceSession();
              onBackToScenarios();
            }}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#E2DFD7] bg-white px-3 py-2 text-xs font-medium text-[#17191E] transition-colors hover:bg-[#ECEAE4] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Scenarios</span>
          </button>

          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#5C606B]">
              <span className="font-medium text-[#1E3A8A]">{scenario.language}</span>
              <span aria-hidden="true">·</span>
              <span>
                {scenario.city}, {scenario.country}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums" data-testid="session-timer">
                {formatDuration(elapsedSeconds)}
              </span>
            </div>
            <h1 className="font-display text-2xl font-semibold text-[#17191E]">
              {scenario.title}
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              stopVoiceSession();
              onResetSession();
              setElapsedSeconds(0);
              setManualGoalOverrides({});
            }}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#E2DFD7] bg-white px-3.5 py-2 text-xs font-medium text-[#17191E] transition-colors hover:bg-[#ECEAE4] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A]"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Restart</span>
          </button>

          <button
            type="button"
            onClick={handleFinishSession}
            disabled={userTurnCount === 0 || isGeneratingReview}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-[#1E3A8A] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#172E6E] disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A]"
          >
            {isGeneratingReview ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>Preparing Tips...</span>
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                <span>Finish &amp; Review Tips</span>
              </>
            )}
          </button>
        </div>
      </div>

      {reviewError && (
        <div
          role="alert"
          className="mb-6 flex items-start gap-2.5 rounded-xl border border-[#DC2626]/30 bg-[#FEF2F2] p-4 text-sm text-[#991B1B]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{reviewError}</span>
        </div>
      )}

      {/* Two-Zone Sandbox Layout (65% Stage / 35% Control Deck) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        {/* Left Stage: Voice Presence + Live Transcript + Composer */}
        <section
          aria-label="Conversation stage"
          className="flex flex-col rounded-xl border border-[#E2DFD7] bg-white lg:col-span-8"
        >
          {/* Voice Bar */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E2DFD7] bg-[#FAF9F6] px-5 py-4 rounded-t-xl">
            <div className="flex items-center gap-4">
              {/* Live Voice Activity Visualizer */}
              <div
                aria-hidden="true"
                className="flex h-10 w-14 items-center justify-center gap-1 rounded-lg border border-[#E2DFD7] bg-white px-2"
              >
                {[0.4, 0.75, 1, 0.65, 0.45].map((weight, idx) => {
                  const activeHeight =
                    voiceStatus === 'speaking'
                      ? `${Math.round(weight * 24)}px`
                      : voiceStatus === 'listening' && !isMicMuted
                      ? `${Math.max(6, Math.round((0.25 + audioLevel * 0.75) * weight * 26))}px`
                      : '6px';
                  return (
                    <span
                      key={idx}
                      style={{ height: activeHeight }}
                      className={`w-1 rounded-full transition-all duration-100 ${
                        voiceStatus === 'speaking'
                          ? 'bg-[#059669] animate-voice-bar'
                          : voiceStatus === 'listening' && !isMicMuted
                          ? 'bg-[#1E3A8A]'
                          : 'bg-[#C8C3B8]'
                      }`}
                    />
                  );
                })}
              </div>

              <div>
                <p className="text-sm font-semibold text-[#17191E]" data-testid="voice-status">
                  {statusText}
                </p>
                <p className="text-xs text-[#5C606B]">
                  {scenario.personaName} · {scenario.personaRole}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {!isVoiceConnected && voiceStatus !== 'connecting' ? (
                <button
                  type="button"
                  onClick={() => void startVoiceSession()}
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-[#059669] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#047857] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#059669]"
                >
                  <Mic className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Start Voice</span>
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => setIsMicMuted((prev) => !prev)}
                    aria-label={isMicMuted ? 'Unmute microphone' : 'Mute microphone'}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#E2DFD7] bg-white px-3 py-2 text-xs font-medium text-[#17191E] hover:bg-[#ECEAE4] whitespace-nowrap shrink-0"
                  >
                    {isMicMuted ? (
                      <>
                        <MicOff className="h-3.5 w-3.5 text-[#D97706]" aria-hidden="true" />
                        <span>Unmute</span>
                      </>
                    ) : (
                      <>
                        <Mic className="h-3.5 w-3.5 text-[#059669]" aria-hidden="true" />
                        <span>Mute</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => setIsSpeakerMuted((prev) => !prev)}
                    aria-label={isSpeakerMuted ? 'Unmute partner audio' : 'Mute partner audio'}
                    className="inline-flex min-h-[40px] items-center justify-center rounded-lg border border-[#E2DFD7] bg-white px-3 py-2 text-xs font-medium text-[#17191E] hover:bg-[#ECEAE4]"
                  >
                    {isSpeakerMuted ? (
                      <VolumeX className="h-4 w-4 text-[#5C606B]" aria-hidden="true" />
                    ) : (
                      <Volume2 className="h-4 w-4 text-[#17191E]" aria-hidden="true" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={stopVoiceSession}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#DC2626]/30 bg-white px-3 py-2 text-xs font-medium text-[#B91C1C] hover:bg-[#FEF2F2] whitespace-nowrap shrink-0"
                  >
                    <PhoneOff className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Stop Voice</span>
                  </button>
                </>
              )}

              <button
                type="button"
                onClick={() => setShowHelpers((prev) => !prev)}
                aria-pressed={showHelpers}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#E2DFD7] bg-white px-3 py-2 text-xs font-medium text-[#454954] hover:bg-[#ECEAE4] whitespace-nowrap shrink-0"
              >
                {showHelpers ? (
                  <>
                    <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Hide Hints</span>
                  </>
                ) : (
                  <>
                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Show Hints</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {voiceError && (
            <div
              role="status"
              className="mx-5 mt-4 flex items-start gap-2.5 rounded-lg border border-[#D97706]/30 bg-[#FFFBEB] p-3 text-xs text-[#92400E]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{voiceError}</span>
            </div>
          )}

          {/* Transcript Feed */}
          <div
            ref={transcriptContainerRef}
            data-testid="transcript-list"
            className="flex min-h-[240px] lg:min-h-[380px] max-h-[520px] flex-col gap-4 overflow-y-auto p-6"
          >
            {turns.map((turn) => {
              const isUser = turn.speaker === 'user';
              return (
                <div
                  key={turn.id}
                  className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                >
                  <span className="mb-1 text-xs font-medium text-[#5C606B]">
                    {isUser ? 'You' : scenario.personaName}
                  </span>
                  <div
                    className={`max-w-[85%] rounded-xl px-4 py-3 text-sm leading-relaxed ${
                      isUser
                        ? 'bg-[#1E3A8A] text-white'
                        : 'border border-[#E2DFD7] bg-[#F7F6F2] text-[#17191E]'
                    }`}
                  >
                    <p>{turn.text}</p>

                    {!isUser && showHelpers && (turn.reading || turn.english) && (
                      <div className="mt-2.5 border-t border-[#E2DFD7] pt-2 text-xs text-[#5C606B] space-y-1">
                        {turn.reading && <p className="italic">{turn.reading}</p>}
                        {turn.english && <p>{turn.english}</p>}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}

            {isSendingText && (
              <div className="flex flex-col items-start">
                <span className="mb-1 text-xs font-medium text-[#5C606B]">
                  {scenario.personaName}
                </span>
                <div className="inline-flex items-center gap-2 rounded-xl border border-[#E2DFD7] bg-[#F7F6F2] px-4 py-3 text-sm text-[#5C606B]">
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>Replying...</span>
                </div>
              </div>
            )}
          </div>

          {textError && (
            <div
              role="alert"
              className="mx-6 mb-3 flex items-start gap-2 rounded-lg border border-[#DC2626]/30 bg-[#FEF2F2] p-3 text-xs text-[#991B1B]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{textError}</span>
            </div>
          )}

          {/* Hybrid Text Input Bar */}
          <form
            onSubmit={handleFormSubmit}
            className="flex items-center gap-3 border-t border-[#E2DFD7] bg-[#FAF9F6] p-4 rounded-b-xl"
          >
            <label htmlFor="practice-message-input" className="sr-only">
              Type your reply in {scenario.language}
            </label>
            <input
              id="practice-message-input"
              type="text"
              value={draftText}
              onChange={(e) => setDraftText(e.target.value)}
              placeholder={`Reply in ${scenario.language}...`}
              className="min-h-[44px] min-w-0 flex-1 rounded-lg border border-[#D8D4CA] bg-white px-4 py-2 text-sm text-[#17191E] placeholder:text-[#787C87] focus:border-[#1E3A8A] focus:outline-none"
            />
            <button
              type="submit"
              disabled={!draftText.trim() || isSendingText}
              aria-label="Send message"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#1E3A8A] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#172E6E] disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A]"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
              <span>Send</span>
            </button>
          </form>
        </section>

        {/* Right Control & Context Deck */}
        <aside className="space-y-5 lg:col-span-4">
          {/* Scene Thumbnail & Pace Control */}
          <div className="overflow-hidden rounded-xl border border-[#E2DFD7] bg-white">
            <div className="aspect-[16/9] w-full overflow-hidden bg-[#ECEAE4]">
              {!imageFailed ? (
                <img
                  src={scenario.imageUrl}
                  alt={scenario.imageAlt}
                  referrerPolicy="no-referrer"
                  onError={() => setImageFailed(true)}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full items-center justify-center text-sm text-[#5C606B]">
                  {scenario.city}
                </div>
              )}
            </div>

            <div className="p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#17191E]">Speaking Pace</span>
                <span className="text-xs text-[#5C606B]">
                  {pace === 'gentle' ? 'Beginner-friendly' : 'Local cadence'}
                </span>
              </div>

              <div
                role="group"
                aria-label="Partner speaking pace"
                className="mt-2.5 grid grid-cols-2 gap-1 rounded-lg bg-[#ECEAE4] p-1"
              >
                <button
                  type="button"
                  onClick={() => handlePaceSwitch('gentle')}
                  aria-pressed={pace === 'gentle'}
                  className={`min-h-[36px] rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    pace === 'gentle'
                      ? 'bg-white text-[#17191E] shadow-xs'
                      : 'text-[#5C606B] hover:text-[#17191E]'
                  }`}
                >
                  Gentle &amp; Slow
                </button>
                <button
                  type="button"
                  onClick={() => handlePaceSwitch('natural')}
                  aria-pressed={pace === 'natural'}
                  className={`min-h-[36px] rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    pace === 'natural'
                      ? 'bg-white text-[#17191E] shadow-xs'
                      : 'text-[#5C606B] hover:text-[#17191E]'
                  }`}
                >
                  Natural Pace
                </button>
              </div>
            </div>
          </div>

          {/* Scenario Goals */}
          <div className="rounded-xl border border-[#E2DFD7] bg-white p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-[#17191E]">Scene Goals</h2>
              <span className="font-mono text-xs tabular-nums text-[#5C606B]">
                {completedGoalCount}/{scenario.goals.length} done
              </span>
            </div>

            <ul className="mt-3.5 space-y-2.5">
              {scenario.goals.map((goal) => {
                const done = Boolean(goalProgress[goal.id]);
                return (
                  <li key={goal.id}>
                    <button
                      type="button"
                      onClick={() =>
                        setManualGoalOverrides((prev) => ({
                          ...prev,
                          [goal.id]: !done,
                        }))
                      }
                      aria-pressed={done}
                      className="flex w-full items-start gap-3 rounded-lg p-2 text-left transition-colors hover:bg-[#F7F6F2]"
                    >
                      <span
                        aria-hidden="true"
                        className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border transition-colors ${
                          done
                            ? 'border-[#059669] bg-[#059669] text-white'
                            : 'border-[#C8C3B8] bg-white'
                        }`}
                      >
                        {done && <Check className="h-3.5 w-3.5" />}
                      </span>
                      <span
                        className={`text-sm leading-snug ${
                          done ? 'text-[#5C606B] line-through' : 'text-[#17191E]'
                        }`}
                      >
                        {goal.label}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Helpful Rescue Phrases */}
          <div className="rounded-xl border border-[#E2DFD7] bg-white p-5">
            <h2 className="text-base font-semibold text-[#17191E]">Helpful Phrases</h2>
            <p className="mt-1 text-xs text-[#5C606B]">
              Click any phrase to try it in the conversation.
            </p>

            <div className="mt-3.5 space-y-2.5">
              {scenario.rescuePhrases.map((phrase) => (
                <button
                  key={phrase.id}
                  type="button"
                  onClick={() => void handleSendText(phrase.target)}
                  disabled={isSendingText}
                  className="w-full rounded-lg border border-[#E2DFD7] bg-[#F7F6F2] p-3 text-left transition-colors hover:border-[#1E3A8A]/40 hover:bg-white disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A]"
                >
                  <p className="text-sm font-medium text-[#17191E]">{phrase.target}</p>
                  {showHelpers && (
                    <>
                      <p className="mt-1 text-xs italic text-[#5C606B]">{phrase.reading}</p>
                      <p className="mt-0.5 text-xs text-[#454954]">{phrase.english}</p>
                    </>
                  )}
                </button>
              ))}
            </div>
          </div>
        </aside>
      </div>
    </main>
  );
}
