/** Tipos de la IA del roleplay, que responde desde el proxy en la nube. */

export type LLMRole = 'system' | 'user' | 'assistant';

export interface LLMChatMessage {
  role: LLMRole;
  content: string;
}

/** Uso de tokens que informa el servidor en el último trozo de la respuesta. */
export interface TokenUsage {
  prompt_tokens?: number;
  completion_tokens?: number;
  total_tokens?: number;
}

/** Resultado final de una generación devuelto a `onComplete` / promesa. */
export interface LLMCompletionResult {
  /** Identificador de la petición. */
  id: string;
  fullText: string;
  usage?: TokenUsage;
  /** Tokens de salida por segundo. */
  tokPerSec?: number;
  finishReason?: string;
  elapsedMs: number;
}

export interface LLMGenerateOptions {
  /** Número máximo de tokens a generar en el turno (por defecto 256). */
  maxTokens?: number;
  /** Temperatura de muestreo (por defecto 0.7). */
  temperature?: number;
  /** Nucleus sampling top_p (por defecto 0.9). */
  topP?: number;
  /** Secuencias de parada adicionales. */
  stop?: string[];
}

export interface GenerateCallbacks {
  /** Con cada trozo de texto y el texto acumulado. */
  onToken?: (token: string, partial: string) => void;
  onComplete?: (result: LLMCompletionResult) => void;
  onError?: (error: LLMError) => void;
}

export type LLMErrorCode =
  | 'ABORTED'
  /** El endpoint proxy no está configurado (falta VITE_LLM_PROXY_URL). */
  | 'NO_ENDPOINT'
  /** Sin conexión o fallo de red (incluye desconexión durante el streaming). */
  | 'NETWORK'
  /** Respuesta HTTP no satisfactoria (4xx/5xx) del proxy. */
  | 'HTTP_ERROR'
  /** Respuesta o stream malformado que no se puede parsear. */
  | 'INVALID_RESPONSE'
  | 'UNKNOWN';

export interface LLMError {
  id?: string;
  code: LLMErrorCode;
  message: string;
  /** `true` si el error es transitorio y admite reintento. */
  retryable?: boolean;
  /** Código HTTP del servicio, si respondió con error. */
  status?: number;
}

/** Tokens de salida por turno si no se pide otra cosa. */
export const DEFAULT_MAX_TOKENS = 256;
