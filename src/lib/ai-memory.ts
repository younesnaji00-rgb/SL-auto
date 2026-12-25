import 'server-only';

/**
 * AI memory — the retrieval layer that lets the document classifier and the
 * field extractor learn from what users upload and correct.
 *
 * Two stores (written by the server with the Admin SDK, never by clients):
 *
 *   ai_examples            — one doc per classified file the user confirmed,
 *                            corrected or labelled by hand. Holds a short
 *                            summary + the most identifying text. The closest
 *                            ones (shared words, lib/example-similarity.ts) are
 *                            injected as few-shot examples when classifying.
 *
 *   ai_field_corrections   — one doc per field the user changed after an AI
 *                            pre-fill (field, before → after, compagnie).
 *                            Aggregated per compagnie into prompt guidance for
 *                            /api/scan-document.
 *
 * Examples written before December 2026 also carry an `embedding` made by
 * Gemini. Claude has no embedding model, so nothing reads or writes it now.
 */

import { Timestamp } from 'firebase-admin/firestore';
import { adminDb } from '@/lib/firebase-admin';
import { mostSimilar } from '@/lib/example-similarity';

// How far back the search for similar examples goes.
const EXAMPLE_POOL = 300;

export interface AiExample {
  id: string;
  docType: string;
  predicted: string | null;
  kind: 'correction' | 'confirmation' | 'manual';
  summary: string;
  keyText: string;
  fileName?: string;
  at?: Date | null;
}

export interface FieldCorrection {
  field: string;
  before: string | null;
  after: string | null;
  compagnie?: string | null;
  count: number;
}

export function exampleText(summary: string, keyText: string): string {
  return `${summary || ''}\n${keyText || ''}`.trim();
}

export async function storeExample(input: {
  docType: string;
  predicted: string | null;
  kind: AiExample['kind'];
  summary: string;
  keyText: string;
  fileName?: string;
  confidence?: number | null;
  dossierId?: string;
  docId?: string;
  uid?: string;
  compagnie?: string | null;
}): Promise<string> {
  const db = adminDb();
  const ref = db.collection('ai_examples').doc();
  await ref.set({
    docType: input.docType,
    predicted: input.predicted ?? null,
    kind: input.kind,
    summary: (input.summary || '').slice(0, 1200),
    keyText: (input.keyText || '').slice(0, 1200),
    fileName: input.fileName ?? null,
    confidence: typeof input.confidence === 'number' ? input.confidence : null,
    dossierId: input.dossierId ?? null,
    docId: input.docId ?? null,
    uid: input.uid ?? null,
    compagnie: input.compagnie ?? null,
    at: Timestamp.now(),
  });
  return ref.id;
}

/** The past examples closest to a document, among the most recent ones. */
export async function retrieveSimilarExamples(queryText: string, k = 6): Promise<AiExample[]> {
  try {
    const snap = await adminDb()
      .collection('ai_examples')
      .orderBy('at', 'desc')
      .limit(EXAMPLE_POOL)
      .select('docType', 'predicted', 'kind', 'summary', 'keyText', 'fileName', 'at')
      .get();
    const pool = snap.docs.map((d) => toExample(d.id, d.data()));
    return mostSimilar(queryText, pool, (e) => exampleText(e.summary, e.keyText), k);
  } catch (err) {
    console.warn('[ai-memory] example retrieval failed', err);
    return [];
  }
}

function toExample(id: string, data: FirebaseFirestore.DocumentData): AiExample {
  return {
    id,
    docType: data.docType,
    predicted: data.predicted ?? null,
    kind: data.kind ?? 'confirmation',
    summary: data.summary ?? '',
    keyText: data.keyText ?? '',
    fileName: data.fileName ?? undefined,
    at: data.at?.toDate?.() ?? null,
  };
}

/** Few-shot block for the classification prompt. */
export function formatExamplesForPrompt(examples: AiExample[]): string {
  if (examples.length === 0) return '';
  const lines = examples.map((e, i) => {
    const tag = e.kind === 'correction' ? `(CORRIGÉ par un utilisateur — l'IA avait proposé « ${e.predicted ?? '?'} »)` : e.kind === 'manual' ? '(classé à la main par un utilisateur)' : '(confirmé par un utilisateur)';
    return `Exemple ${i + 1} ${tag}\n  Résumé : ${e.summary}\n  Texte clé : ${e.keyText}\n  → Classe correcte : ${e.docType}`;
  });
  return `EXEMPLES ISSUS DES CORRECTIONS PRÉCÉDENTES DES UTILISATEURS (à imiter en priorité quand le document ressemble) :\n${lines.join('\n')}`;
}

export async function storeFieldCorrections(input: {
  dossierId: string;
  compagnie?: string | null;
  uid?: string;
  corrections: { field: string; before: unknown; after: unknown }[];
}): Promise<number> {
  const db = adminDb();
  const batch = db.batch();
  let n = 0;
  for (const c of input.corrections) {
    if (!c.field) continue;
    const before = normalizeValue(c.before);
    const after = normalizeValue(c.after);
    if (before === after) continue;
    const ref = db.collection('ai_field_corrections').doc();
    batch.set(ref, {
      field: c.field,
      before,
      after,
      compagnie: input.compagnie ?? null,
      dossierId: input.dossierId,
      uid: input.uid ?? null,
      at: Timestamp.now(),
    });
    n++;
  }
  if (n > 0) await batch.commit();
  return n;
}

function normalizeValue(v: unknown): string | null {
  if (v === null || v === undefined) return null;
  if (typeof v === 'object' && v !== null && typeof (v as any).toDate === 'function') {
    return (v as any).toDate().toISOString().slice(0, 10);
  }
  const s = String(v).trim();
  return s.length ? s.slice(0, 200) : null;
}

/**
 * Recent field corrections (optionally scoped to a compagnie), aggregated by
 * (field, before → after). Returned as prompt guidance lines.
 */
export async function retrieveFieldCorrectionGuidance(compagnie?: string | null, limit = 60): Promise<string> {
  const db = adminDb();
  try {
    const q: FirebaseFirestore.Query = db.collection('ai_field_corrections').orderBy('at', 'desc').limit(limit);
    const snap = await q.get();
    const rows = snap.docs.map((d) => d.data());
    const scoped = compagnie ? rows.filter((r) => !r.compagnie || String(r.compagnie).toLowerCase() === compagnie.toLowerCase()) : rows;
    if (scoped.length === 0) return '';
    const agg = new Map<string, FieldCorrection>();
    for (const r of scoped) {
      const key = `${r.field}|${r.before}|${r.after}`;
      const cur = agg.get(key);
      if (cur) cur.count++;
      else agg.set(key, { field: r.field, before: r.before ?? null, after: r.after ?? null, compagnie: r.compagnie ?? null, count: 1 });
    }
    const top = Array.from(agg.values()).sort((a, b) => b.count - a.count).slice(0, 20);
    const lines = top.map((c) => `- Champ « ${c.field} » : l'IA avait extrait « ${c.before ?? '∅'} », l'utilisateur a corrigé en « ${c.after ?? '∅'} »${c.count > 1 ? ` (${c.count} fois)` : ''}${c.compagnie ? ` [compagnie : ${c.compagnie}]` : ''}`);
    return `RETOURS DES UTILISATEURS SUR LES EXTRACTIONS PRÉCÉDENTES (applique ces corrections si le même cas se présente ; ne change rien sinon) :\n${lines.join('\n')}`;
  } catch (err) {
    console.warn('[ai-memory] field-correction retrieval failed', err);
    return '';
  }
}
