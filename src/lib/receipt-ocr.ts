import { type ModelMessage } from 'ai';
import { generateAIVisionObject, safeErrorMessage } from '@/lib/ai/provider';
import { receiptOcrSchema } from '@/lib/ai/schemas';

export interface ReceiptOcrResult {
  text: string;
  merchant?: string;
  amount?: number;
  date?: string;
}

export async function extractReceiptData(
  fileBuffer: Buffer,
  mimeType: string
): Promise<ReceiptOcrResult> {
  if (!mimeType.startsWith('image/')) {
    return { text: '' };
  }

  try {
    const messages: ModelMessage[] = [
      {
        role: 'user',
        content: [
          {
            type: 'text',
            text: 'Extract receipt details. Respond with JSON only: {"merchant": string, "amount": number, "date": string, "raw_text": string}.',
          },
          {
            type: 'file',
            mediaType: mimeType,
            filename: 'receipt',
            data: { type: 'data', data: fileBuffer.toString('base64') },
          },
        ],
      },
    ];

    const result = await generateAIVisionObject({
      schema: receiptOcrSchema,
      messages,
      groqModelId:
        process.env.GROQ_OCR_MODEL || 'meta-llama/llama-4-scout-17b-16e-instruct',
      temperature: 0,
      maxOutputTokens: 600,
      kind: 'receipt.ocr',
    });

    const parsed = result.data;
    const parsedAmount = Number(parsed.amount);
    const amount = Number.isFinite(parsedAmount) && parsedAmount > 0 ? parsedAmount : undefined;
    const rawText = parsed.raw_text || parsed.text || '';
    const lines = [
      parsed.merchant ? `Merchant: ${parsed.merchant}` : '',
      parsed.date ? `Date: ${parsed.date}` : '',
      amount ? `Amount: ${amount.toFixed(2)}` : '',
      rawText,
    ]
      .map((line) => line.trim())
      .filter(Boolean);

    return {
      text: lines.join('\n'),
      merchant: parsed.merchant,
      amount,
      date: parsed.date ?? undefined,
    };
  } catch (error) {
    console.warn('[Receipt OCR] Extraction failed:', safeErrorMessage(error));
    return { text: '' };
  }
}
