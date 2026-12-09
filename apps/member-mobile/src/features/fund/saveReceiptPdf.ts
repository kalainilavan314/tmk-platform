import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import type { ElementRef, RefObject } from 'react';
import { Platform, View } from 'react-native';
import { captureRef } from 'react-native-view-shot';

import { colors as party } from '@my-people/design-tokens';
import { fontFamilyFor } from '@my-people/mobile-ui';

import { base64Bytes, jpegToPdf } from '@/features/renewal/certificatePdf';

export type ReceiptText = {
  title: string;
  status: string;
  numberLabel: string;
  number: string;
  numberNote: string;
  rows: { label: string; value: string }[];
  note: string;
};

const WIDTH = 1240;
const HEIGHT = 1754; // A4 portrait at 150 dpi
const MARGIN = 110;
const TAMIL = /[஀-௿]/;

/**
 * H18 "Save PDF": the slip receipt as a PDF, as the membership certificate does it. On a phone the
 * on-screen receipt is photographed and handed to the share sheet ("Save to Files"); the copy the
 * app wrote is deleted afterwards. In a browser the same words are drawn and downloaded.
 */
export async function saveReceiptPdf(
  view: RefObject<ElementRef<typeof View> | null>,
  text: ReceiptText,
  fileName: string,
  dialogTitle: string,
): Promise<void> {
  if (Platform.OS === 'web') {
    download(jpegToPdf(base64Bytes(await drawReceiptJpeg(text))), fileName);
    return;
  }
  if (!view.current) throw new Error('Receipt not on screen');
  if (!(await Sharing.isAvailableAsync())) throw new Error('Share sheet unavailable');
  const picture = new File(await captureRef(view.current, { format: 'jpg', quality: 0.92, result: 'tmpfile', width: WIDTH }));
  const pdf = new File(Paths.cache, fileName);
  try {
    pdf.create({ overwrite: true });
    pdf.write(jpegToPdf(await picture.bytes()));
    await Sharing.shareAsync(pdf.uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf', dialogTitle });
  } finally {
    for (const file of [picture, pdf]) {
      try {
        if (file.exists) file.delete();
      } catch {
        // The system clears its cache too.
      }
    }
  }
}

async function drawReceiptJpeg(text: ReceiptText): Promise<string> {
  await document.fonts?.ready;
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');
  ctx.fillStyle = party.card;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  let y = 200;
  const font = (line: string, size: number, weight: 400 | 600 | 700) =>
    `${size}px ${TAMIL.test(line) ? fontFamilyFor('ta', weight) : fontFamilyFor('en', weight)}`;
  const write = (line: string, size: number, weight: 400 | 600 | 700, color: string) => {
    ctx.font = font(line, size, weight);
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    for (const part of wrap(ctx, line, WIDTH - MARGIN * 2)) {
      ctx.fillText(part, WIDTH / 2, y);
      y += Math.round(size * 1.45);
    }
  };

  write(text.title, 64, 700, party.text);
  y += 10;
  write(text.status, 32, 600, party.textSecondary);
  y += 50;
  write(text.numberLabel, 28, 400, party.textSecondary);
  write(text.number, 56, 700, party.text);
  write(text.numberNote, 28, 400, party.textSecondary);
  y += 60;
  for (const row of text.rows) {
    ctx.font = font(row.label, 34, 400);
    ctx.fillStyle = party.textSecondary;
    ctx.textAlign = 'left';
    ctx.fillText(row.label, MARGIN, y);
    ctx.font = font(row.value, 34, 700);
    ctx.fillStyle = party.text;
    ctx.textAlign = 'right';
    ctx.fillText(row.value, WIDTH - MARGIN, y);
    y += 80;
  }
  y += 30;
  write(text.note, 28, 400, party.textSecondary);
  return canvas.toDataURL('image/jpeg', 0.92).split(',')[1] ?? '';
}

function wrap(ctx: CanvasRenderingContext2D, line: string, maxWidth: number): string[] {
  const lines: string[] = [];
  let current = '';
  for (const word of line.split(' ')) {
    const next = current ? `${current} ${word}` : word;
    if (current && ctx.measureText(next).width > maxWidth) {
      lines.push(current);
      current = word;
    } else {
      current = next;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function download(pdf: Uint8Array, fileName: string): void {
  const url = URL.createObjectURL(new Blob([pdf as BlobPart], { type: 'application/pdf' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
