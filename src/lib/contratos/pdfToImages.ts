import * as pdfjsLib from 'pdfjs-dist';

pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';

export interface PaginaRenderizada {
  pagina: number;
  base64: string;
}

export async function convertirPdfAImagenes(
  file: File,
  onProgreso?: (paginaActual: number, totalPaginas: number) => void
): Promise<PaginaRenderizada[]> {
  const arrayBuffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
  const totalPaginas = pdf.numPages;
  const paginas: PaginaRenderizada[] = [];

  for (let numPagina = 1; numPagina <= totalPaginas; numPagina++) {
    if (onProgreso) onProgreso(numPagina, totalPaginas);

    const page = await pdf.getPage(numPagina);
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
    paginas.push({ pagina: numPagina, base64 });

    canvas.width = 0;
    canvas.height = 0;
  }

  return paginas;
}

