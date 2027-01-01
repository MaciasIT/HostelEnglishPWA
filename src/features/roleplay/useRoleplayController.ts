/**
 * Orquestador React del roleplay (FC-03 + FC-04).
 *
 * Conecta las tres piezas del contrato de integración:
 *  - el cliente: un guion en el dispositivo o, si el alumno la elige, la IA.
 *  - `useAudioManager` (FC-01): TTS escalonado para la voz del cliente.
 *  - `useSpeechRecognition`: ASR para la entrada por voz del alumno.
 *
 * Orquesta la máquina de estados (`stateMachine`) y el verificador de objetivo
 * (`goalChecker`) con los efectos asíncronos (carga, generación, síntesis).
 *
 * FC-04 añade el motor de asistencia en tiempo real:
 *  - detección de inactividad (> 8 s) con pista discreta (`hintService`);
 *  - corrección de cortesía tras cada turno (`courtesyEvaluator`);
 *  - resumen de feedback al completar (`feedbackSummary`).
 */

import { useCallback, useEffect, useRef, useState } from 'react';

import { useAudioManager } from '@/hooks/useAudioManager';
import useSpeechRecognition from '@/hooks/useSpeechRecognition';
import { buildRoleplayMessages } from '@/services/llm/roleplayPromptBuilder';
import type { LLMChatMessage, LLMError } from '@/services/llm/llmTypes';
import type { WaveformState } from '@/components/AudioWaveform';

import { checkObjective, checkObjectiveAcrossTurns } from './goalChecker';
import { shouldComplete } from './stateMachine';
import type { RoleplayPhase, RoleplayResult, RoleplayTurn } from './stateMachine';
import type { RoleplayScenario } from './schema';
import { evaluatePoliteness } from './courtesyEvaluator';
import type { CourtesyEvaluation } from './courtesyEvaluator';
import { buildHint, INACTIVITY_HINT_THRESHOLD_MS } from './hintService';
import type { RoleplayHint } from './hintService';
import { buildFeedbackSummary } from './feedbackSummary';
import type { FeedbackSummary } from './feedbackSummary';
import { evaluateHospitality } from '@/services/ai';
import type { PolitenessEvaluation } from '@/services/ai';
import { getClientAccent } from './accents';
import type { ClientAccent } from './accents';
import { generateCustomerReply } from './fallbackResponder';
import { getCloudLLMClient } from '@/services/llm/cloudLLMClient';
import { canUseAi } from './roleplayMode';
import type { RoleplayMode } from './roleplayMode';

/** Lo que se envía a la IA de cada turno, como mucho. */
const MAX_TURN_CHARS = 500;

/** Lo que la IA olvida con más facilidad: quién es y cómo suena una persona. */
const AI_RULES = [
  'You are ONLY the customer. Never speak as the hotel worker and never offer solutions, rooms or prices yourself.',
  'React to what the worker has just said. If it is unclear, ask them to explain it.',
  'Reply with one or two short sentences of plain spoken text: no speaker name, no quotation marks, no stage directions.',
  'If the worker talks about something unrelated, politely bring the conversation back to your request.',
].join('\n');

/** Por qué ha dejado de responder la IA, en palabras del alumno. */
function aiFailureNotice(error: unknown): string {
  const rest = 'El cliente sigue con el guion.';
  if (navigator.onLine === false) return `No hay conexión. ${rest}`;
  if ((error as LLMError | undefined)?.status === 429) {
    return `La IA ha llegado a su límite de uso por ahora. ${rest}`;
  }
  return `La IA no ha respondido. ${rest}`;
}

/** Quita lo que no se diría en voz alta: «Customer:», comillas y *acotaciones*. */
export function cleanAiReply(text: string): string {
  return text
    .replace(/\*[^*]*\*/g, ' ')
    .trim()
    .replace(/^(customer|guest|client)\s*:\s*/i, '')
    .replace(/^["“]([^"“”]*)["”]$/, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Opciones de sesión (FD-04): escenario procedural y acento del cliente. */
export interface RoleplayControllerOptions {
  /** System prompt completo (escenarios procedurales). */
  systemPrompt?: string;
  accent?: ClientAccent;
  /** Quién hace de cliente. Por defecto, el guion. */
  mode?: RoleplayMode;
  /** Guion a usar; por defecto, el del escenario. */
  scriptKey?: string;
}

export interface RoleplayController {
  phase: RoleplayPhase;
  turns: RoleplayTurn[];
  result: RoleplayResult | null;
  error: string | null;
  /** Aviso cuando la IA falla y el cliente pasa al guion. */
  aiNotice: string | null;
  playbackWaveform: WaveformState;
  transcript: string;
  isListening: boolean;
  asrSupported: boolean;
  asrError: string | null;
  micPermissionError: string | null;
  /** Pista sugerida tras inactividad; `null` si aún no se ha generado. */
  hint: RoleplayHint | null;
  /** Si la pista debe mostrarse (inactividad detectada y no descartada). */
  hintVisible: boolean;
  /** Corrección de cortesía del último turno del alumno. */
  turnFeedback: CourtesyEvaluation | null;
  /** Evaluación de cortesía hostelera del último turno (FD-04). */
  politeness: PolitenessEvaluation | null;
  /** Resumen de feedback, disponible al completar la sesión. */
  feedbackSummary: FeedbackSummary | null;
  actions: {
    start: () => Promise<void>;
    toggleListening: () => void;
    submitText: (text: string) => void;
    dismissHint: () => void;
    reset: () => Promise<void>;
  };
}

/** Construye el historial LLM: system + línea de apertura (asistente). */
function buildInitialMessages(
  scenario: RoleplayScenario,
  options: RoleplayControllerOptions,
): LLMChatMessage[] {
  if (options.systemPrompt) {
    return [
      { role: 'system', content: `${options.systemPrompt}\n${AI_RULES}` },
      { role: 'assistant', content: scenario.openingLine },
    ];
  }
  const base = buildRoleplayMessages(
    scenario.key,
    { level: scenario.level, language: 'en', allowHints: false },
    scenario.openingLine,
  );
  const accent = options.accent ? `\n${getClientAccent(options.accent).promptInstruction}` : '';
  base[0] = { ...base[0], content: `${base[0].content}${accent}\n${AI_RULES}` };
  return base;
}

export function useRoleplayController(
  scenario: RoleplayScenario,
  options: RoleplayControllerOptions = {},
): RoleplayController {
  const { speak, cancel, waveformState: playbackWaveform } = useAudioManager();
  const asr = useSpeechRecognition();

  const [phase, setPhase] = useState<RoleplayPhase>('idle');
  const [turns, setTurns] = useState<RoleplayTurn[]>([]);
  const [result, setResult] = useState<RoleplayResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [aiNotice, setAiNotice] = useState<string | null>(null);

  // Estado del motor de asistencia (FC-04).
  const [hint, setHint] = useState<RoleplayHint | null>(null);
  const [hintVisible, setHintVisible] = useState(false);
  const [turnFeedback, setTurnFeedback] = useState<CourtesyEvaluation | null>(null);
  const [feedbackSummary, setFeedbackSummary] = useState<FeedbackSummary | null>(null);
  const [politeness, setPoliteness] = useState<PolitenessEvaluation | null>(null);

  // Fuente única del historial que se envía al LLM.
  const messagesRef = useRef<LLMChatMessage[]>([]);
  const clientRepliesRef = useRef<string[]>([]);
  // Cambia al reiniciar o salir: una respuesta que llega tarde se descarta.
  const runRef = useRef(0);
  const aiActiveRef = useRef(false);
  const userTurnCountRef = useRef(0);
  const scenarioRef = useRef(scenario);
  const optionsRef = useRef(options);
  // Turnos del alumno ya emitidos, para el cálculo acumulado de feedback.
  const userTurnsRef = useRef<string[]>([]);
  const hintTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    scenarioRef.current = scenario;
    optionsRef.current = options;
  }, [scenario, options]);

  useEffect(() => {
    return () => {
      if (hintTimerRef.current) clearTimeout(hintTimerRef.current);
      runRef.current += 1;
      if (aiActiveRef.current) getCloudLLMClient().abort();
    };
  }, []);

  const speakOptions = useCallback(() => {
    const accent = optionsRef.current.accent;
    return {
      language: 'en' as const,
      ...(accent ? { rate: getClientAccent(accent).speechRate } : {}),
    };
  }, []);

  const start = useCallback(async () => {
    runRef.current += 1;
    setError(null);
    setAiNotice(null);
    setResult(null);
    setTurns([]);
    setHint(null);
    setHintVisible(false);
    setTurnFeedback(null);
    setFeedbackSummary(null);
    setPoliteness(null);
    userTurnCountRef.current = 0;
    userTurnsRef.current = [];
    messagesRef.current = buildInitialMessages(scenarioRef.current, optionsRef.current);

    clientRepliesRef.current = [];
    const { mode, scriptKey = scenarioRef.current.key } = optionsRef.current;
    aiActiveRef.current =
      mode === 'ai' && canUseAi(scriptKey) && getCloudLLMClient().isConfigured;

    setTurns([{ role: 'client', text: scenarioRef.current.openingLine, source: 'script' }]);
    setPhase('prompting');
    void speak(scenarioRef.current.openingLine, speakOptions());
  }, [speak, speakOptions]);

  const handleUserTurn = useCallback(
    async (text: string) => {
      const trimmed = text.trim();
      if (!trimmed || phase === 'completed') return;

      // El alumno ha respondido: se descarta cualquier pista pendiente (FC-04).
      setHintVisible(false);
      setPhase('thinking');
      setTurns((prev) => [...prev, { role: 'user', text: trimmed }]);
      messagesRef.current.push({ role: 'user', content: trimmed.slice(0, MAX_TURN_CHARS) });
      userTurnCountRef.current += 1;
      userTurnsRef.current.push(trimmed);

      // Corrección de cortesía del turno (FC-04), siempre que haya algo que señalar.
      const courtesy = evaluatePoliteness(trimmed);
      setTurnFeedback(courtesy.issues.length > 0 ? courtesy : null);
      setPoliteness(evaluateHospitality(trimmed));

      const scenarioData = scenarioRef.current;
      const goal = checkObjective(scenarioData, trimmed);
      const done = shouldComplete({
        objectiveMet: goal.met,
        userTurnCount: userTurnCountRef.current,
        minTurns: scenarioData.targetTurns.min,
        maxTurns: scenarioData.targetTurns.max,
      });

      if (done) {
        // Resumen acumulado de feedback de toda la sesión (FC-04).
        const cumulativeGoal = checkObjectiveAcrossTurns(
          scenarioData,
          userTurnsRef.current,
        );
        setFeedbackSummary(
          buildFeedbackSummary({
            userTurns: userTurnsRef.current,
            goal: cumulativeGoal,
          }),
        );
        setResult({
          objectiveMet: goal.met,
          turnsUsed: userTurnCountRef.current,
          maxTurns: scenarioData.targetTurns.max,
          foundVocabulary: goal.foundVocabulary,
        });
        setPhase('completed');
        return;
      }

      const run = runRef.current;
      let reply = '';
      if (aiActiveRef.current) {
        try {
          const aiReply = await getCloudLLMClient().generate(
            messagesRef.current,
            {},
            { maxTokens: 120, temperature: 0.7 },
            scenarioData.key,
          );
          reply = cleanAiReply(aiReply.fullText);
          if (!reply) throw new Error('Respuesta vacía de la IA');
        } catch (err) {
          if (run !== runRef.current) return;
          console.warn('La IA no ha respondido; el cliente sigue con el guion:', err);
          aiActiveRef.current = false;
          setAiNotice(aiFailureNotice(err));
        }
        if (run !== runRef.current) return;
      }

      const source = reply ? 'ai' : 'script';
      if (!reply) {
        reply = generateCustomerReply(scenarioData, trimmed, userTurnCountRef.current, {
          scriptKey: optionsRef.current.scriptKey,
          previousReplies: clientRepliesRef.current,
        });
      }
      clientRepliesRef.current.push(reply);

      setTurns((prev) => [...prev, { role: 'client', text: reply, source }]);
      messagesRef.current.push({ role: 'assistant', content: reply });
      setPhase('prompting');
      void speak(reply, speakOptions());
    },
    [phase, speak, speakOptions],
  );

  // Consume la transcripción final del ASR como un turno del alumno.
  const lastTranscriptRef = useRef('');
  useEffect(() => {
    // Solo durante la conversación (esperando entrada del alumno), nunca en idle.
    if (phase !== 'prompting' && phase !== 'listening') return;
    const { isListening, transcript } = asr;
    if (!isListening && transcript.trim() && transcript !== lastTranscriptRef.current) {
      lastTranscriptRef.current = transcript;
      void handleUserTurn(transcript);
    }
    if (isListening) {
      lastTranscriptRef.current = '';
    }
  }, [asr, phase, handleUserTurn]);

  // Detección de inactividad (FC-04): tras >8 s esperando respuesta y sin estar
  // grabando, se ofrece una pista discreta.
  useEffect(() => {
    const isWaiting = phase === 'prompting' && !asr.isListening;
    if (!isWaiting) {
      if (hintTimerRef.current) clearTimeout(hintTimerRef.current);
      return;
    }
    hintTimerRef.current = setTimeout(() => {
      setHint(buildHint(scenarioRef.current, userTurnsRef.current));
      setHintVisible(true);
    }, INACTIVITY_HINT_THRESHOLD_MS);
    return () => {
      if (hintTimerRef.current) clearTimeout(hintTimerRef.current);
    };
  }, [phase, asr.isListening, turns.length]);

  const toggleListening = useCallback(() => {
    if (asr.isListening) asr.stopListening();
    else asr.startListening();
  }, [asr]);

  const submitText = useCallback(
    (text: string) => {
      void handleUserTurn(text);
    },
    [handleUserTurn],
  );

  const dismissHint = useCallback(() => {
    setHintVisible(false);
    if (hintTimerRef.current) clearTimeout(hintTimerRef.current);
  }, []);

  const reset = useCallback(async () => {
    cancel();
    runRef.current += 1;
    if (aiActiveRef.current) getCloudLLMClient().abort();
    clientRepliesRef.current = [];
    messagesRef.current = [];
    userTurnCountRef.current = 0;
    userTurnsRef.current = [];
    lastTranscriptRef.current = '';
    if (hintTimerRef.current) clearTimeout(hintTimerRef.current);
    setTurns([]);
    setResult(null);
    setError(null);
    setAiNotice(null);
    setHint(null);
    setHintVisible(false);
    setTurnFeedback(null);
    setFeedbackSummary(null);
    setPoliteness(null);
    setPhase('idle');
  }, [cancel]);

  return {
    phase,
    turns,
    result,
    error,
    aiNotice,
    playbackWaveform,
    transcript: asr.transcript,
    isListening: asr.isListening,
    asrSupported: asr.browserSupportsSpeechRecognition,
    asrError: asr.error,
    // H-06: solo el error de permiso de micrófono denegado se muestra al alumno.
    micPermissionError: asr.error?.startsWith('Permiso denegado') ? asr.error : null,
    hint,
    hintVisible,
    turnFeedback,
    politeness,
    feedbackSummary,
    actions: { start, toggleListening, submitText, dismissHint, reset },
  };
}