import { NextResponse } from 'next/server';
import { GoogleGenAI } from '@google/genai';

export const maxDuration = 30;

const MODELOS = ['gemini-3.8-flash', 'gemini-3.5-flash-lite'];

export async function POST(req: Request) {
  try {
    const { imagenBase64 } = await req.json();

    if (!imagenBase64) {
      return NextResponse.json({ legible: false, error: 'No se recibio imagen' }, { status: 400 });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ legible: false, error: 'Falta GEMINI_API_KEY' }, { status: 500 });
    }

    const ai = new GoogleGenAI({ apiKey });
    const base64Data = imagenBase64.includes(',') ? imagenBase64.split(',')[1] : imagenBase64;

    const prompt = `Analiza esta foto de un recibo o factura de compra (gasolina, comida, hotel, herramientas, ferreteria).
REGLAS ESTRICTAS:
1. Busca el monto TOTAL final pagado (Total / Amount Due / Grand Total).
2. Si la imagen esta borrosa, cortada, oscura o no se distingue con seguridad el numero total, devuelve "legible": false y "total": null. Nunca adivines ni inventes numeros.
3. Extrae tambien el nombre corto del comercio o tienda si es legible.

Responde UNICAMENTE con este JSON:
{
  "legible": boolean,
  "total": number | null,
  "comercio": string | null
}`;

    let ultimoError: any = null;

    for (const modelo of MODELOS) {
      try {
        const response = await ai.models.generateContent({
          model: modelo,
          contents: [
            prompt,
            {
              inlineData: {
                mimeType: 'image/jpeg',
                data: base64Data,
              },
            },
          ],
          config: {
            responseMimeType: 'application/json',
            temperature: 0.1,
          },
        });

        if (response.text) {
          const limpio = response.text.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '');
          const parsed = JSON.parse(limpio);
          return NextResponse.json(parsed);
        }
      } catch (err: any) {
        ultimoError = err;
        const msg = String(err?.message || '');
        if (msg.includes('503') || msg.includes('429') || msg.includes('404')) {
          continue;
        }
        throw err;
      }
    }

    throw ultimoError || new Error('No se pudo procesar la imagen');
  } catch (error: any) {
    console.error('Error leyendo recibo:', error);
    return NextResponse.json({ legible: false, total: null, error: error.message }, { status: 200 });
  }
}
