import type { TextToolDefinition, ToolOptionValues } from '../types';

function unescapeSeparator(raw: string): string {
  return raw
    .replace(/\\n/g, '\n')
    .replace(/\\r/g, '\r')
    .replace(/\\t/g, '\t');
}

function splitFixedWindows(text: string, chunkSize: number, overlap: number): string[] {
  const chunks: string[] = [];
  const step = Math.max(1, chunkSize - overlap);
  for (let start = 0; start < text.length; start += step) {
    const slice = text.slice(start, start + chunkSize);
    chunks.push(slice);
    if (start + chunkSize >= text.length) break;
  }
  return chunks;
}

function chunkText(text: string, chunkSize: number, overlap: number, separator: string): string[] {
  if (!separator) {
    return splitFixedWindows(text, chunkSize, overlap);
  }

  const rawSegments = text.split(separator).filter((s) => s.length > 0);
  if (rawSegments.length === 0) {
    return [];
  }

  const chunks: string[] = [];
  let currentSegments: string[] = [];
  let currentLength = 0;

  const flushChunk = () => {
    if (currentSegments.length > 0) {
      chunks.push(currentSegments.join(separator));
    }
  };

  for (const segment of rawSegments) {
    // If a single segment is larger than chunkSize, flush existing and split segment
    if (segment.length > chunkSize) {
      flushChunk();
      currentSegments = [];
      currentLength = 0;
      chunks.push(...splitFixedWindows(segment, chunkSize, overlap));
      continue;
    }

    const addedLen = currentSegments.length === 0 ? segment.length : separator.length + segment.length;

    if (currentLength + addedLen <= chunkSize) {
      currentSegments.push(segment);
      currentLength += addedLen;
    } else {
      flushChunk();

      // Build overlap tail from the end of currentSegments
      const overlapSegments: string[] = [];
      let overlapLen = 0;
      if (overlap > 0) {
        for (let i = currentSegments.length - 1; i >= 0; i--) {
          const seg = currentSegments[i];
          const nextLen =
            overlapSegments.length === 0 ? seg.length : overlapLen + separator.length + seg.length;
          if (nextLen <= overlap && nextLen + separator.length + segment.length <= chunkSize) {
            overlapSegments.unshift(seg);
            overlapLen = nextLen;
          } else {
            break;
          }
        }
      }

      currentSegments = [...overlapSegments, segment];
      currentLength = currentSegments.join(separator).length;
    }
  }

  flushChunk();
  return chunks;
}

const textChunkerTool: TextToolDefinition = {
  id: 'text-chunker',
  name: 'Text Chunker for AI (RAG)',
  category: 'AI Helpers',
  description: 'Split long documents into overlapping chunks for RAG and LLM pipelines.',
  keywords: ['Split Text into Chunks (for AI / RAG)', 'text chunker', 'chunk', 'split', 'rag', 'overlap', 'document', 'embedding', 'llm', 'text'],
  kind: 'text',
  inputPlaceholder: 'Paste document or text to split into chunks...',
  outputPlaceholder: 'Chunked output will appear here...',
  options: [
    {
      id: 'chunkSize',
      label: 'Chunk size (chars)',
      type: 'number',
      defaultValue: 500,
      min: 10,
      max: 100000,
      step: 50,
    },
    {
      id: 'overlap',
      label: 'Overlap (chars)',
      type: 'number',
      defaultValue: 50,
      min: 0,
      max: 50000,
      step: 10,
    },
    {
      id: 'separator',
      label: 'Separator',
      type: 'text',
      defaultValue: '\\n\\n',
      placeholder: '\\n\\n, \\n, space, or empty',
      description: 'Use \\n for newline, \\t for tab, or leave empty for fixed character windows.',
    },
  ],
  run(input: string, options: ToolOptionValues) {
    if (!input.trim()) {
      return { output: '' };
    }

    try {
      const chunkSize = Number(options.chunkSize ?? 500);
      const overlap = Number(options.overlap ?? 50);
      const rawSep = typeof options.separator === 'string' ? options.separator : '\\n\\n';
      const separator = unescapeSeparator(rawSep);

      if (!Number.isFinite(chunkSize) || chunkSize < 1) {
        return {
          output: '',
          error: 'Chunk size must be a positive number (at least 1).',
        };
      }

      if (!Number.isFinite(overlap) || overlap < 0 || overlap >= chunkSize) {
        return {
          output: '',
          error: 'Overlap must be 0 or greater and strictly less than chunk size.',
        };
      }

      const chunks = chunkText(input, Math.floor(chunkSize), Math.floor(overlap), separator);
      const totalChars = chunks.reduce((sum, c) => sum + c.length, 0);
      const avgChars = chunks.length > 0 ? Math.round(totalChars / chunks.length) : 0;

      const formatted = chunks
        .map((chunk, idx) => `--- Chunk ${idx + 1}/${chunks.length} (${chunk.length} chars) ---\n${chunk}`)
        .join('\n\n');

      return {
        output: formatted,
        info: `${chunks.length} chunk${chunks.length === 1 ? '' : 's'} (avg ${avgChars} chars)`,
      };
    } catch (err) {
      const detail = err instanceof Error ? err.message : 'Failed to chunk text.';
      return {
        output: '',
        error: `Could not chunk text: ${detail}`,
      };
    }
  },
};

export default textChunkerTool;
