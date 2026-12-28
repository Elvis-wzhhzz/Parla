import 'dotenv/config';
import express from 'express';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, LiveServerMessage, Modality } from '@google/genai';
import { WebSocketServer, WebSocket } from 'ws';
import { createServer as createViteServer } from 'vite';
import { SCENARIOS, buildScenarioSystemPrompt } from './src/data/scenarios';
import {
  formatTranscriptForTips,
  getScenarioById,
  normalizePhrasingReview,
} from './src/utils/sessionLogic';
import type { SpeakingPace, TranscriptTurn } from './src/types';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);

function createAiClients() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return { ai: null, liveAi: null };
  }
  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
  // Live API (BidiGenerateContent) requires v1beta
  const liveAi = new GoogleGenAI({
    apiKey,
    apiVersion: 'v1beta',
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
  return { ai, liveAi };
}

const { ai, liveAi } = createAiClients();

function extractErrorMessage(err: unknown): { status: number; message: string } {
  if (err && typeof err === 'object') {
    const anyErr = err as { status?: number; message?: string };
    const message = anyErr.message || 'An unexpected error occurred with the Gemini service.';
    const status = typeof anyErr.status === 'number' ? anyErr.status : 500;
    if (message.includes('API_KEY_INVALID') || message.includes('PERMISSION_DENIED')) {
      return {
        status: 403,
        message: 'The Gemini API key could not be authorized. Please verify it in Settings > Secrets.',
      };
    }
    if (message.includes('RESOURCE_EXHAUSTED')) {
      return {
        status: 429,
        message: 'Rate limit reached for the Gemini API. Please wait a moment and try again.',
      };
    }
    return { status, message };
  }
  return { status: 500, message: 'Unexpected server error.' };
}

function sendWsJson(ws: WebSocket, payload: Record<string, unknown>) {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      hasGeminiKey: Boolean(process.env.GEMINI_API_KEY),
    });
  });

  app.post('/api/chat/turn', async (req, res) => {
    if (!ai) {
      res.status(503).json({
        error: 'Gemini API key is not configured. Please add GEMINI_API_KEY in Settings > Secrets.',
      });
      return;
    }

    try {
      const { scenarioId, pace, turns, userMessage } = req.body as {
        scenarioId?: string;
        pace?: SpeakingPace;
        turns?: TranscriptTurn[];
        userMessage?: string;
      };

      const scenario = scenarioId ? getScenarioById(SCENARIOS, scenarioId) : undefined;
      if (!scenario) {
        res.status(400).json({ error: 'Unknown scenario selected.' });
        return;
      }

      const cleanMessage = typeof userMessage === 'string' ? userMessage.trim() : '';
      if (!cleanMessage) {
        res.status(400).json({ error: 'Please enter a message before sending.' });
        return;
      }

      const safePace: SpeakingPace = pace === 'natural' ? 'natural' : 'gentle';
      const historyLines = Array.isArray(turns)
        ? turns.slice(-12).map((t) => `${t.speaker === 'user' ? 'Learner' : scenario.personaName}: ${t.text}`)
        : [];

      const promptInput = [
        historyLines.length > 0 ? `Conversation so far:\n${historyLines.join('\n')}` : '',
        `Learner's latest message: ${cleanMessage}`,
        `Respond in character as ${scenario.personaName} in ${scenario.language}. Return JSON with:`,
        `- reply: your natural 1-3 sentence response in ${scenario.language}`,
        `- reading: phonetic reading / helper of your reply (if Japanese use romaji; if Chinese use pinyin with tone marks; if Spanish/French/Italian provide a brief pronunciation guide; if English provide a short natural phrasing or tone note)`,
        `- english: natural English translation of your reply (if the target language is already English, return an empty string "")`,
      ]
        .filter(Boolean)
        .join('\n\n');

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: promptInput,
        system_instruction: buildScenarioSystemPrompt(scenario, safePace),
        store: false,
        generation_config: {
          thinking_level: 'low',
        },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              reply: { type: 'string' },
              reading: { type: 'string' },
              english: { type: 'string' },
            },
            required: ['reply', 'reading', 'english'],
          },
        },
      });

      const rawText = interaction.output_text?.trim() || '{}';
      const parsed = JSON.parse(rawText) as {
        reply?: string;
        reading?: string;
        english?: string;
      };

      res.json({
        reply: parsed.reply || scenario.openingLine,
        reading: parsed.reading || '',
        english: parsed.english || '',
      });
    } catch (err) {
      const { status, message } = extractErrorMessage(err);
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/session/tips', async (req, res) => {
    if (!ai) {
      res.status(503).json({
        error: 'Gemini API key is not configured. Please add GEMINI_API_KEY in Settings > Secrets.',
      });
      return;
    }

    try {
      const { scenarioId, turns } = req.body as {
        scenarioId?: string;
        turns?: TranscriptTurn[];
      };

      const scenario = scenarioId ? getScenarioById(SCENARIOS, scenarioId) : undefined;
      if (!scenario) {
        res.status(400).json({ error: 'Unknown scenario selected.' });
        return;
      }

      const validTurns = Array.isArray(turns) ? turns : [];
      const learnerTurns = validTurns.filter((t) => t.speaker === 'user' && t.text.trim().length > 0);
      if (learnerTurns.length === 0) {
        res.status(400).json({
          error: 'Have at least one conversational turn before generating phrasing tips.',
        });
        return;
      }

      const transcriptText = formatTranscriptForTips(validTurns, scenario.personaName);

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: [
          `Scenario: ${scenario.title} (${scenario.language}, ${scenario.city})`,
          `Setting: ${scenario.settingSummary}`,
          `Transcript:\n${transcriptText}`,
          `Review the learner's turns with warmth and encouragement. Offer up to 3 gentle phrasing tips showing how a friendly local in ${scenario.city} might phrase something slightly more naturally or politely, based strictly on what the learner actually said.`,
        ].join('\n\n'),
        system_instruction: [
          'You are a warm, supportive conversational language partner giving gentle post-session phrasing notes.',
          'Never give numeric grades, percentages, or harsh criticism.',
          'Highlight 2-3 things the learner did well first.',
          'For each phrasing tip, quote the learner line in `original`, provide a warmer or more natural local phrasing in `gentlerAlternative`, include a readable pronunciation guide in `pronunciation`, and write a kind 1-sentence cultural or phrasing explanation in `note`.',
        ].join(' '),
        store: false,
        generation_config: {
          thinking_level: 'low',
        },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              encouragement: { type: 'string' },
              highlights: {
                type: 'array',
                items: { type: 'string' },
              },
              tips: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    original: { type: 'string' },
                    gentlerAlternative: { type: 'string' },
                    pronunciation: { type: 'string' },
                    note: { type: 'string' },
                  },
                  required: ['original', 'gentlerAlternative', 'pronunciation', 'note'],
                },
              },
            },
            required: ['encouragement', 'highlights', 'tips'],
          },
        },
      });

      const rawText = interaction.output_text?.trim() || '{}';
      const parsed = JSON.parse(rawText);
      const normalized = normalizePhrasingReview(parsed, scenario);
      res.json(normalized);
    } catch (err) {
      const { status, message } = extractErrorMessage(err);
      res.status(status).json({ error: message });
    }
  });

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws/live' });

  wss.on('connection', (clientWs) => {
    let liveSession: Awaited<ReturnType<NonNullable<typeof liveAi>['live']['connect']>> | null = null;
    let activeScenario = SCENARIOS[0];
    let activePace: SpeakingPace = 'gentle';
    let isClosing = false;

    const cleanup = () => {
      if (isClosing) return;
      isClosing = true;
      try {
        liveSession?.close();
      } catch {
        // Ignore close errors
      }
      liveSession = null;
    };

    clientWs.on('message', async (raw) => {
      let msg: {
        type?: string;
        scenarioId?: string;
        pace?: SpeakingPace;
        data?: string;
        text?: string;
      };
      try {
        msg = JSON.parse(raw.toString());
      } catch {
        return;
      }

      if (msg.type === 'start') {
        if (!liveAi) {
          sendWsJson(clientWs, {
            type: 'error',
            message: 'Gemini API key is not configured on the server.',
          });
          clientWs.close();
          return;
        }

        const matched = msg.scenarioId ? getScenarioById(SCENARIOS, msg.scenarioId) : undefined;
        activeScenario = matched ?? SCENARIOS[0];
        activePace = msg.pace === 'natural' ? 'natural' : 'gentle';

        try {
          if (liveSession) {
            liveSession.close();
            liveSession = null;
          }

          liveSession = await liveAi.live.connect({
            model: 'gemini-4-live',
            config: {
              responseModalities: [Modality.AUDIO],
              speechConfig: {
                voiceConfig: {
                  prebuiltVoiceConfig: {
                    voiceName: activeScenario.voiceName,
                  },
                },
              },
              inputAudioTranscription: {},
              outputAudioTranscription: {},
              systemInstruction: buildScenarioSystemPrompt(activeScenario, activePace),
            },
            callbacks: {
              onmessage: (serverMsg: LiveServerMessage) => {
                const content = serverMsg.serverContent;
                if (!content) return;

                if (content.inputTranscription?.text) {
                  sendWsJson(clientWs, {
                    type: 'inputTranscript',
                    text: content.inputTranscription.text,
                  });
                }

                if (content.outputTranscription?.text) {
                  sendWsJson(clientWs, {
                    type: 'outputTranscript',
                    text: content.outputTranscription.text,
                  });
                }

                for (const part of content.modelTurn?.parts ?? []) {
                  if (part.inlineData?.data) {
                    sendWsJson(clientWs, {
                      type: 'audio',
                      data: part.inlineData.data,
                    });
                  }
                }

                if (content.interrupted) {
                  sendWsJson(clientWs, { type: 'interrupted' });
                }

                if (content.turnComplete) {
                  sendWsJson(clientWs, { type: 'turnComplete' });
                }
              },
              onerror: (err: unknown) => {
                const { message } = extractErrorMessage(err);
                sendWsJson(clientWs, { type: 'error', message });
              },
              onclose: () => {
                if (!isClosing) {
                  sendWsJson(clientWs, { type: 'closed' });
                }
              },
            },
          });

          sendWsJson(clientWs, {
            type: 'ready',
            scenarioId: activeScenario.id,
          });

          // Prompt the partner to speak the welcoming opening line aloud
          liveSession.sendRealtimeInput({
            text: `Begin the roleplay now by speaking your natural opening greeting aloud in ${activeScenario.language}: "${activeScenario.openingLine}"`,
          });
        } catch (err) {
          const { message } = extractErrorMessage(err);
          sendWsJson(clientWs, { type: 'error', message });
        }
        return;
      }

      if (msg.type === 'audio' && msg.data && liveSession) {
        try {
          liveSession.sendRealtimeInput({
            audio: {
              data: msg.data,
              mimeType: 'audio/pcm;rate=16000',
            },
          });
        } catch {
          // Ignore send after close
        }
        return;
      }

      if (msg.type === 'text' && msg.text && liveSession) {
        try {
          liveSession.sendRealtimeInput({ text: msg.text });
        } catch {
          // Ignore send after close
        }
        return;
      }

      if (msg.type === 'pace' && msg.pace && liveSession) {
        activePace = msg.pace === 'natural' ? 'natural' : 'gentle';
        try {
          liveSession.sendContextUpdate({
            systemInstruction: buildScenarioSystemPrompt(activeScenario, activePace),
          });
        } catch {
          // Ignore context update errors if closing
        }
      }
    });

    clientWs.on('close', cleanup);
    clientWs.on('error', cleanup);
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Parla server running on http://localhost:${PORT}`);
  });
}

startServer();
