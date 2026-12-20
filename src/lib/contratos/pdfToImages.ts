import * as pdfjsLib from 'pdfjs-dist';

pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';

export interface PaginaExtraida {
  pagina: number;
  tipo: 'texto' | 'imagen';
  texto?: string;
  base64?: string;
}

const MIN_CHARS_TEXTO_VALIDO = 80;

export async function convertirPdfAImagenes(
  file: File,
  onProgreso?: (paginaActual: number, totalPaginas: number) => void
): Promise<PaginaExtraida[]> {
  const arrayBuffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
  const totalPaginas = pdf.numPages;
  const paginas: PaginaExtraida[] = [];

  for (let numPagina = 1; numPagina <= totalPaginas; numPagina++) {
    if (onProgreso) onProgreso(numPagina, totalPaginas);

    const page = await pdf.getPage(numPagina);

    // 1. Intentar extraer texto nativo del PDF primero (costo casi cero, sin imagen)
    const textContent = await page.getTextContent();
    const textoLimpio = textContent.items
      .map((item: any) => ('str' in item ? item.str : ''))
      .join(' ')
      .replace(/\s+/g, ' ')
      .trim();

    if (textoLimpio.length >= MIN_CHARS_TEXTO_VALIDO) {
      paginas.push({
        pagina: numPagina,
        tipo: 'texto',
        texto: textoLimpio,
      });
      continue;
    }

    // 2. Fallback a imagen JPEG solo si la pagina es escaneada o tiene muy poco texto
    const viewport = page.getViewport({ scale: 1.4 });
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    if (!context) throw new Error('No se pudo crear el contexto de imagen');

    canvas.height = viewport.height;
    canvas.width = viewport.width;

    await page.render({
      canvas: canvas,
      canvasContext: context,
      viewport: viewport,
    }).promise;

    const base64 = canvas.toDataURL('image/jpeg', 0.72);
    paginas.push({
      pagina: numPagina,
      tipo: 'imagen',
      base64,
    });

    canvas.width = 0;
    canvas.height = 0;
  }

  return paginas;
}
