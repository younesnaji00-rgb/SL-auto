/**
 * What an AI route tells the user when the model call fails.
 *
 * QA bug 070 (2026-10-26): the plate scanner showed Google's raw error
 * (« UNKNOWN: … 402 Payment Required … ») to the agent. The raw text stays in
 * the server log; the screen gets one French sentence.
 *
 * `unavailable` = the AI service itself is out of reach for now (no credit,
 * quota, key refused, overloaded, network) — nothing the user can fix by
 * taking another photo. `failed` = anything else.
 */

export type AiFailureKind = 'unavailable' | 'failed';

/** Thrown by `generateText`: `message` is already fit for the screen. */
export class AiError extends Error {
  constructor(readonly kind: AiFailureKind, message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = 'AiError';
  }
}

export const AI_MESSAGES: Record<AiFailureKind | 'unsupported', string> = {
  unavailable: 'La lecture automatique (IA) est indisponible pour le moment. Réessayez plus tard.',
  failed: 'La lecture automatique de ce fichier a échoué. Réessayez.',
  unsupported: 'Ce format de fichier ne peut pas être lu automatiquement. Utilisez un PDF ou une image JPEG, PNG ou WebP.',
};

const UNAVAILABLE_STATUSES = new Set([
  'UNAVAILABLE',
  'RESOURCE_EXHAUSTED',
  'PERMISSION_DENIED',
  'UNAUTHENTICATED',
  'DEADLINE_EXCEEDED',
]);

const UNAVAILABLE_PATTERNS: RegExp[] = [
  /\b402\b/,
  /payment required/i,
  /billing/i,
  /credits?\b/i,
  /prepa(id|y)/i,
  /\b429\b/,
  /quota/i,
  /rate limit/i,
  /resource[_ ]exhausted/i,
  /\b40[13]\b/,
  /api key/i,
  /authentication/i,
  /permission[_ ]denied/i,
  /\b50[0234]\b/,
  /unavailable/i,
  /overloaded/i,
  /high demand/i,
  /deadline/i,
  /timed? ?out/i,
  /fetch failed/i,
  /ECONNRESET|ECONNREFUSED|ENOTFOUND|ETIMEDOUT/,
];

export function classifyAiError(err: unknown): AiFailureKind {
  if (!err || typeof err !== 'object') {
    return typeof err === 'string' && UNAVAILABLE_PATTERNS.some((re) => re.test(err)) ? 'unavailable' : 'failed';
  }
  if (err instanceof AiError) return err.kind;
  const e = err as { status?: unknown; code?: unknown; message?: unknown; originalMessage?: unknown };
  if (typeof e.status === 'string' && UNAVAILABLE_STATUSES.has(e.status)) return 'unavailable';
  // The Anthropic SDK puts the HTTP status in `status`.
  const http = typeof e.status === 'number' ? e.status : e.code;
  if (typeof http === 'number' && (http === 401 || http === 402 || http === 403 || http === 429 || http >= 500)) {
    return 'unavailable';
  }
  const text = `${String(e.message ?? '')} ${String(e.originalMessage ?? '')}`;
  return UNAVAILABLE_PATTERNS.some((re) => re.test(text)) ? 'unavailable' : 'failed';
}

/**
 * The plate scanner's two messages. The flow is scan-only (owner ruling
 * 2026-07-07: no typed plate), so the way on is the mission list.
 */
/**
 * The devis / facture reader's two messages (QA Chiffreur #012: with the AI
 * credit exhausted, the editor only said « Extraction auto indisponible »).
 */
export const DEVIS_SCAN_MESSAGES: Record<AiFailureKind, string> = {
  unavailable: 'La lecture automatique (IA) est indisponible pour le moment. Saisissez les lignes à la main, ou réessayez plus tard.',
  failed: 'La lecture automatique de ce document a échoué. Saisissez les lignes à la main, ou réessayez avec « Ré-extraire ».',
};

export const PLATE_SCAN_MESSAGES: Record<AiFailureKind, string> = {
  unavailable: 'Le scan est momentanément indisponible. Réessayez plus tard, ou ouvrez la mission depuis la liste des missions.',
  failed: 'La lecture de la photo a échoué. Reprenez la photo, ou ouvrez la mission depuis la liste des missions.',
};
