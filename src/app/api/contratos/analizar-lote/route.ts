import { NextResponse } from 'next/server';
import { GoogleGenAI } from '@google/genai';
import { CONTRACT_EXTRACTION_PROMPT } from '@/lib/contratos/promptContrato';

export const maxDuration = 60;

const MODELOS_FALLBACK = ['gemini-3.5-flash-lite', 'gemini-3.8-flash', 'gemini-4-hydrogen'];

function limpiarYParsearJson(texto: string) {
  let limpio = texto.trim();
  limpio = limpio.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '');
  limpio = limpio.replace(/,\s*([}\]])/g, '');
  return JSON.parse(limpio);
}

async function generarConReintentos(ai: GoogleGenAI, contents: any[]) {
  let ultimoError: any = null;

  for (let ronda = 1; ronda <= 2; ronda++) {
    for (const modelo of MODELOS_FALLBACK) {
      try {
        const response = await ai.models.generateContent({
          model: modelo,
          contents,
          config: {
            responseMimeType: 'application/json',
            maxOutputTokens: 8192,
          },
        });
        if (response.text) {
          return limpiarYParsearJson(response.text);
        }
      } catch (err: any) {
        ultimoError = err;
        const msg = String(err?.message || '');
        if (
          msg.includes('503') ||
          msg.includes('UNAVAILABLE') ||
          msg.includes('429') ||
          msg.includes('404') ||
          msg.includes('NOT_FOUND') ||
          err instanceof SyntaxError
        ) {
          await new Promise((r) => setTimeout(r, 2000 * ronda));
          continue;
        }
        throw err;
      }
    }
  }

  throw ultimoError || new Error('Los servidores de IA estan ocupados temporalmente. Intenta en unos segundos.');
}

export async function POST(req: Request) {
  try {
    const { paginas } = await req.json();

    if (!paginas || !Array.isArray(paginas) || paginas.length === 0) {
      return NextResponse.json({ error: 'No se recibieron paginas para analizar' }, { status: 400 });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: 'Falta configurar GEMINI_API_KEY en Vercel' }, { status: 500 });
    }

    const ai = new GoogleGenAI({ apiKey, apiVersion: 'v1beta' });

    const contents: any[] = [
      CONTRACT_EXTRACTION_PROMPT +
        '\n\nAnaliza las siguientes paginas del contrato. Respeta el numero de pagina indicado antes de cada imagen:',
    ];

    for (const p of paginas) {
      contents.push('--- PAGINA ' + p.pagina + ' ---');
      const base64Data = p.base64.split(',')[1];
      contents.push({
        inlineData: {
          mimeType: 'image/jpeg',
          data: base64Data,
        },
      });
    }

    const parsed = await generarConReintentos(ai, contents);
    return NextResponse.json(parsed);
  } catch (error: any) {
    console.error('Error en analizar-lote:', error);
    return NextResponse.json(
      { error: error.message || 'Error interno analizando el PDF' },
      { status: 500 }
    );
  }
}
