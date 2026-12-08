import { NextRequest, NextResponse } from 'next/server';
import {
  authenticateUser,
  badRequestResponse,
  serverErrorResponse,
} from '@/middleware/auth';
import { extractReceiptData } from '@/lib/receipt-ocr';

const ALLOWED_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/heic',
  'image/heif',
];
const MAX_FILE_SIZE = 5 * 1024 * 1024;

export async function POST(request: NextRequest) {
  try {
    const auth = await authenticateUser(request);
    if (!auth.authenticated) {
      return NextResponse.json({ error: auth.error }, { status: 401 });
    }

    const formData = await request.formData();
    const file = formData.get('file') as File | null;

    if (!file) {
      return badRequestResponse('Missing required field: file');
    }

    if (!ALLOWED_MIME_TYPES.includes(file.type)) {
      return badRequestResponse(
        'Invalid file type. Allowed: JPEG, PNG, WebP, HEIC, HEIF'
      );
    }

    if (file.size > MAX_FILE_SIZE) {
      return badRequestResponse('File size exceeds 5MB limit');
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const ocr = await extractReceiptData(buffer, file.type);

    return NextResponse.json(
      {
        success: true,
        merchant: ocr.merchant ?? null,
        amount: ocr.amount ?? null,
        date: ocr.date ?? null,
        text: ocr.text || '',
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('Error scanning receipt:', error);
    return serverErrorResponse('Failed to scan receipt');
  }
}
