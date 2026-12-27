import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import ocrWorkerUrl from 'tesseract.js/dist/worker.min.js?url';
import ocrCoreUrl from 'tesseract.js-core/tesseract-core-lstm.wasm.js?url';

const maxBytes = 20 * 1024 * 1024;
const maxPages = 20;

export async function readPurchaseOrderPdf(file, onProgress, signal) {
  if (!file || file.size === 0 || file.size > maxBytes) throw new Error('Choose a PDF no larger than 20 MB.');
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (new TextDecoder().decode(bytes.subarray(0, 5)) !== '%PDF-') throw new Error('The selected file is not a valid PDF.');

  const pdfjs = await import('pdfjs-dist');
  pdfjs.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;
  const assetUrl = path => new URL(path, new URL(import.meta.env.BASE_URL, window.location.href)).href;
  const loadingTask = pdfjs.getDocument({
    data: bytes, wasmUrl: assetUrl('pdf-wasm/'), standardFontDataUrl: assetUrl('pdf-fonts/'),
    cMapUrl: assetUrl('pdf-cmaps/'), cMapPacked: true, isEvalSupported: false
  });
  let ocr;
  const cancelled = new Promise((_, reject) => {
    if (signal?.aborted) reject(new DOMException('Import cancelled.', 'AbortError'));
    else signal?.addEventListener('abort', () => reject(new DOMException('Import cancelled.', 'AbortError')), { once: true });
  });
  const wait = promise => Promise.race([promise, cancelled]);
  try {
    const pdf = await wait(loadingTask.promise);
    if (pdf.numPages > maxPages) throw new Error('Choose a PDF with no more than 20 pages.');
    const pages = [];
    for (let number = 1; number <= pdf.numPages; number += 1) {
      onProgress(`Reading page ${number} of ${pdf.numPages}...`);
      const page = await wait(pdf.getPage(number));
      const content = await wait(page.getTextContent());
      const text = content.items.map(item => `${item.str || ''}${item.hasEOL ? '\n' : ' '}`).join('').trim();
      const length = text.replace(/\s/g, '').length;
      let hasImage = false;
      if (length >= 30 && length < 300) {
        const operators = await wait(page.getOperatorList());
        hasImage = operators.fnArray.some(operation => [pdfjs.OPS.paintImageXObject, pdfjs.OPS.paintInlineImageXObject, pdfjs.OPS.paintImageMaskXObject].includes(operation));
      }
      if (length >= 30 && !hasImage) {
        pages.push(text);
      } else {
        if (!ocr) {
          onProgress('Preparing local text recognition...');
          const { createWorker } = await import('tesseract.js');
          let rejectWorker;
          const workerError = new Promise((_, reject) => { rejectWorker = reject; });
          const startingWorker = createWorker('eng', 1, {
            workerPath: ocrWorkerUrl, corePath: ocrCoreUrl, cacheMethod: 'none',
            langPath: assetUrl('ocr'), errorHandler: error => rejectWorker(new Error(String(error)))
          }).then(worker => {
            if (signal?.aborted) {
              worker.terminate();
              throw new DOMException('Import cancelled.', 'AbortError');
            }
            return worker;
          });
          ocr = await wait(Promise.race([startingWorker, workerError]));
        }
        onProgress(`Recognising page ${number} of ${pdf.numPages}...`);
        const base = page.getViewport({ scale: 1 });
        const scale = Math.min(3, Math.sqrt(12000000 / (base.width * base.height)));
        const viewport = page.getViewport({ scale });
        const canvas = document.createElement('canvas');
        canvas.width = Math.ceil(viewport.width);
        canvas.height = Math.ceil(viewport.height);
        const context = canvas.getContext('2d');
        if (!context) throw new Error('Could not prepare the PDF page for recognition.');
        await wait(page.render({ canvasContext: context, canvas, viewport }).promise);
        const blob = await wait(new Promise(resolve => canvas.toBlob(resolve)));
        if (!blob) throw new Error('Could not prepare the PDF page image.');
        const image = new Uint8Array(await wait(blob.arrayBuffer()));
        const result = await wait(ocr.recognize(image));
        pages.push([text, result.data.text].filter(Boolean).join('\n'));
        canvas.width = 0;
        canvas.height = 0;
      }
      page.cleanup();
    }
    const result = pages.join('\n\n').trim();
    if (!result) throw new Error('No readable text was found in the PDF.');
    return result;
  } finally {
    if (ocr) await ocr.terminate();
    await loadingTask.destroy();
  }
}
