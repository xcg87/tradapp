import { NextResponse } from 'next/server';
import { GoogleGenAI } from '@google/genai';
import { CONTRACT_EXTRACTION_PROMPT } from '@/lib/contratos/promptContrato';

export const maxDuration = 60;

const MODELOS_GEMINI = ['gemini-3.5-flash-lite', 'gemini-3.8-flash'];
const MODELOS_GROQ_FREE = [
  'meta-llama/llama-4-scout-17b-16e-instruct',
  'llama-3.3-70b-versatile',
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

async function conTimeout<T>(promesa: Promise<T>, ms: number): Promise<T> {
  let timer: NodeJS.Timeout;
  const timeoutPromesa = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(`Timeout tras ${ms}ms`)), ms);
  });
  try {
    return await Promise.race([promesa, timeoutPromesa]);
  } finally {
    clearTimeout(timer!);
  }
}

async function intentarGemini(apiKeys: string[], paginas: any[]) {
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
  for (const key of apiKeys) {
    const ai = new GoogleGenAI({ apiKey: key, apiVersion: 'v1beta' });
    for (const modelo of MODELOS_GEMINI) {
      try {
        const response = await conTimeout(
          ai.models.generateContent({
            model: modelo,
            contents,
            config: {
              responseMimeType: 'application/json',
              maxOutputTokens: 8192,
            },
          }),
          18000
        );
        if (response.text) return limpiarYParsearJson(response.text);
      } catch (err: any) {
        ultimoError = err;
      }
    }
  }
  throw ultimoError || new Error('Gemini no disponible');
}

async function intentarGroqFree(apiKey: string, paginas: any[]) {
  const tieneImagenes = paginas.some((p) => p.tipo === 'imagen');
  const modelosAUsar = tieneImagenes
    ? ['meta-llama/llama-4-scout-17b-16e-instruct']
    : MODELOS_GROQ_FREE;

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

  for (const modelo of modelosAUsar) {
    try {
      const res = await fetch('https://groq.com', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: modelo,
          response_format: { type: 'json_object' },
          messages: [{ role: 'user', content: userContent }],
          max_tokens: 4096,
        }),
        signal: AbortSignal.timeout(18000),
      });

      const data = await res.json();
      if (!res.ok) {
        ultimoError = new Error(data?.error?.message || `Groq error (${res.status})`);
        continue;
      }

      const text = data.choices?.[0]?.message?.content;
      if (!text) continue;
      return limpiarYParsearJson(text);
    } catch (err: any) {
      ultimoError = err;
    }
  }

  throw ultimoError || new Error('Los servidores gratuitos estan ocupados temporalmente.');
}

export async function POST(req: Request) {
  try {
    const { paginas } = await req.json();
    if (!paginas || !Array.isArray(paginas) || paginas.length === 0) {
      return NextResponse.json({ error: 'No se recibieron paginas para analizar' }, { status: 400 });
    }

    const geminiKeys = [process.env.GEMINI_API_KEY, process.env.GEMINI_API_KEY_2].filter(
      Boolean
    ) as string[];
    const groqKey = process.env.GROQ_API_KEY;

    if (geminiKeys.length === 0 && !groqKey) {
      return NextResponse.json(
        { error: 'Falta configurar GEMINI_API_KEY o GROQ_API_KEY en Vercel' },
        { status: 500 }
      );
    }

    if (geminiKeys.length > 0) {
      try {
        const parsed = await intentarGemini(geminiKeys, paginas);
        return NextResponse.json(parsed);
      } catch (geminiErr: any) {
        console.warn('Gemini ocupado/timeout, usando Groq free fallback:', geminiErr?.message);
        if (!groqKey) throw geminiErr;
      }
    }

    const parsedGroq = await intentarGroqFree(groqKey!, paginas);
    return NextResponse.json(parsedGroq);
  } catch (error: any) {
    console.error('Error en analizar-lote:', error);
    return NextResponse.json(
      { error: error.message || 'Error interno analizando el PDF' },
      { status: 500 }
    );
  }
}
