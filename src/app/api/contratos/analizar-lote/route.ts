import { NextResponse } from 'next/server';
import { GoogleGenAI } from '@google/genai';
import { CONTRACT_EXTRACTION_PROMPT } from '@/lib/contratos/promptContrato';

export const maxDuration = 60;

const MODELOS_GEMINI = ['gemini-3.5-flash-lite', 'gemini-3.8-flash'];
const MODELOS_OPENROUTER_FREE = [
  'google/gemma-4-31b-it:free',
  'nvidia/nemotron-3.5-super-vl:free',
  'google/gemma-4-26b-a4b-it:free',
];

function limpiarYParsearJson(texto: string) {
  let limpio = texto.trim();
  limpio = limpio.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '');
  limpio = limpio.replace(/,\s*([}\]])/g, '');
  const inicioObj = limpio.indexOf('{');
  const finObj = limpio.lastIndexOf('}');
  if (inicioObj !== -1 && finObj !== -1) {
    limpio = limpio.slice(inicioObj, finObj + 1);
  }
  return JSON.parse(limpio);
}

async function intentarGemini(apiKey: string, paginas: any[]) {
  const ai = new GoogleGenAI({ apiKey, apiVersion: 'v1beta' });
  const contents: any[] = [
    CONTRACT_EXTRACTION_PROMPT +
      '\n\nAnaliza las siguientes paginas del contrato. Respeta el numero de pagina indicado antes de cada bloque:',
  ];

  for (const p of paginas) {
    contents.push(`--- PAGINA ${p.pagina} (${p.tipo === 'imagen' ? 'ESCANEADA' : 'TEXTO'}) ---`);
    if (p.tipo === 'texto' && p.texto) {
      contents.push(p.texto);
    } else if (p.base64) {
      contents.push({
        inlineData: {
          mimeType: 'image/jpeg',
          data: p.base64.split(',')[1],
        },
      });
    }
  }

  let ultimoError: any = null;
  for (const modelo of MODELOS_GEMINI) {
    try {
      const response = await ai.models.generateContent({
        model: modelo,
        contents,
        config: {
          responseMimeType: 'application/json',
          maxOutputTokens: 8192,
        },
      });
      if (response.text) return limpiarYParsearJson(response.text);
    } catch (err: any) {
      ultimoError = err;
    }
  }
  throw ultimoError || new Error('Gemini no disponible');
}

async function intentarOpenRouterFree(apiKey: string, paginas: any[]) {
  const userContent: any[] = [
    {
      type: 'text',
      text:
        CONTRACT_EXTRACTION_PROMPT +
        '\n\nIMPORTANTE: Responde UNICAMENTE con un objeto JSON valido, sin texto extra ni markdown. Analiza las siguientes paginas del contrato:',
    },
  ];

  for (const p of paginas) {
    userContent.push({ type: 'text', text: `--- PAGINA ${p.pagina} ---` });
    if (p.tipo === 'texto' && p.texto) {
      userContent.push({ type: 'text', text: p.texto });
    } else if (p.base64) {
      userContent.push({
        type: 'image_url',
        image_url: { url: p.base64 },
      });
    }
  }

  let ultimoError: any = null;

  for (const modelo of MODELOS_OPENROUTER_FREE) {
    try {
      const res = await fetch('https://openrouter.ai', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
          'HTTP-Referer': 'https://vercel.app',
          'X-Title': 'Tradapp',
        },
        body: JSON.stringify({
          model: modelo,
          messages: [{ role: 'user', content: userContent }],
          max_tokens: 4096,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        ultimoError = new Error(data?.error?.message || `OpenRouter error (${res.status})`);
        continue;
      }

      const text = data.choices?.[0]?.message?.content;
      if (!text) continue;
      return limpiarYParsearJson(text);
    } catch (err: any) {
      ultimoError = err;
    }
  }

  throw ultimoError || new Error('Los modelos gratuitos de respaldo estan ocupados.');
}

export async function POST(req: Request) {
  try {
    const { paginas } = await req.json();
    if (!paginas || !Array.isArray(paginas) || paginas.length === 0) {
      return NextResponse.json({ error: 'No se recibieron paginas para analizar' }, { status: 400 });
    }

    const geminiKey = process.env.GEMINI_API_KEY;
    const openrouterKey = process.env.OPENROUTER_API_KEY;

    if (!geminiKey && !openrouterKey) {
      return NextResponse.json(
        { error: 'Falta configurar GEMINI_API_KEY o OPENROUTER_API_KEY en Vercel' },
        { status: 500 }
      );
    }

    if (geminiKey) {
      try {
        const parsed = await intentarGemini(geminiKey, paginas);
        return NextResponse.json(parsed);
      } catch (geminiErr: any) {
        console.warn('Gemini error, usando OpenRouter free fallback:', geminiErr?.message);
        if (!openrouterKey) throw geminiErr;
      }
    }

    const parsedOR = await intentarOpenRouterFree(openrouterKey!, paginas);
    return NextResponse.json(parsedOR);
  } catch (error: any) {
    console.error('Error en analizar-lote:', error);
    return NextResponse.json(
      { error: error.message || 'Error interno analizando el PDF' },
      { status: 500 }
    );
  }
}
