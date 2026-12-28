import 'server-only';
import Anthropic from '@anthropic-ai/sdk';
import sharp from 'sharp';
import { AiError, AI_MESSAGES, classifyAiError } from '@/lib/ai-error';

/**
 * The one door to the AI: every scan route calls `generateText` with a prompt
 * and the uploaded files, and gets Claude's text back.
 *
 * Needs ANTHROPIC_API_KEY (.env.local in dev, an App Hosting secret in prod).
 */

export const CLAUDE_MODEL = process.env.CLAUDE_MODEL || 'claude-sonnet-5-6';

// Claude shrinks anything larger to this edge itself; doing it here keeps phone
// photos under the 10 MB per-image limit and makes the upload lighter.
const MAX_IMAGE_EDGE = 2576;

export type PromptPart = { text: string } | { media: { url: string } };

export interface GenerateOptions {
  /** Shown in the server log when the call fails. */
  label: string;
  prompt: string | PromptPart[];
  /** How hard Claude thinks before answering: accuracy against waiting time. */
  effort?: 'low' | 'medium' | 'high';
  maxTokens?: number;
}

let client: Anthropic | null = null;

export async function generateText({
  label,
  prompt,
  effort = 'medium',
  maxTokens = 32000,
}: GenerateOptions): Promise<{ text: string }> {
  try {
    // The SDK retries overloads, rate limits and network errors with backoff.
    client ??= new Anthropic({ maxRetries: 3 });
    const message = await client.beta.messages
      .stream({
        model: CLAUDE_MODEL,
        max_tokens: maxTokens,
        output_config: { effort },
        // A request the safety filter declines by mistake is re-run on another
        // Claude model inside the same call.
        betas: ['server-side-fallback-2026-07-01'],
        fallbacks: 'default',
        messages: [{ role: 'user', content: await toContent(prompt) }],
      })
      .finalMessage();

    // A cut-off answer can still parse (jsonrepair closes it), so a long devis
    // would silently lose its last lines: refuse it instead.
    if (message.stop_reason !== 'end_turn') {
      throw new Error(`stop_reason ${message.stop_reason}`);
    }
    return { text: message.content.map((b) => (b.type === 'text' ? b.text : '')).join('') };
  } catch (err) {
    if (err instanceof AiError) throw err;
    // The raw error stays in the log; the screen gets a French sentence (QA 070).
    console.error(`[ai:${label}]`, err instanceof Error ? err.message : err);
    const kind = classifyAiError(err);
    throw new AiError(kind, AI_MESSAGES[kind], { cause: err });
  }
}

type Content = Anthropic.Beta.BetaContentBlockParam;

/** Files first, then the instructions: Claude reads documents best that way. */
async function toContent(prompt: string | PromptPart[]): Promise<Content[]> {
  if (typeof prompt === 'string') return [{ type: 'text', text: prompt }];
  const urls = prompt.flatMap((p) => ('media' in p ? [p.media.url] : []));
  const texts = prompt.flatMap((p) => ('text' in p ? [p.text] : []));
  const files = await Promise.all(urls.map(toFileBlock));
  return [
    ...files.flatMap((block, i): Content[] =>
      // Numbered from 0, as the prompts that take several files say.
      files.length > 1 ? [{ type: 'text', text: `Fichier ${i} :` }, block] : [block],
    ),
    ...texts.map((text): Content => ({ type: 'text', text })),
  ];
}

async function toFileBlock(dataUri: string): Promise<Content> {
  const comma = dataUri.indexOf(',');
  const declaredType = dataUri.slice('data:'.length, comma).split(';')[0].toLowerCase();
  const bytes = Buffer.from(dataUri.slice(comma + 1), 'base64');

  // The bytes decide, not the declared type: uploads often arrive with a blank
  // or wrong one.
  if (bytes.subarray(0, 1024).includes('%PDF-')) {
    return {
      type: 'document',
      source: { type: 'base64', media_type: 'application/pdf', data: bytes.toString('base64') },
    };
  }
  if (declaredType.startsWith('text/')) return { type: 'text', text: bytes.toString('utf8') };

  try {
    const jpeg = await sharp(bytes)
      .rotate() // phone photos carry their orientation in EXIF, which Claude ignores
      .resize({ width: MAX_IMAGE_EDGE, height: MAX_IMAGE_EDGE, fit: 'inside', withoutEnlargement: true })
      .flatten({ background: '#ffffff' })
      .jpeg({ quality: 92 })
      .toBuffer();
    return {
      type: 'image',
      source: { type: 'base64', media_type: 'image/jpeg', data: jpeg.toString('base64') },
    };
  } catch (err) {
    console.error(`[ai] unreadable file (${declaredType || 'no type'}, ${bytes.length} bytes)`, err);
    throw new AiError('failed', AI_MESSAGES.unsupported, { cause: err });
  }
}
