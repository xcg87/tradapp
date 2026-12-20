export interface ActividadContrato {
  id: string;
  categoria: 'CONFIRMADA' | 'DUDA';
  subtipo_duda: 'EXPLICITA' | 'IMPLICITA_ASUMIDA' | 'MAL_DESCRITA' | 'SIN_COSTO_ADICIONAL';
  fase: string;
  actividad_resumen_es: string;
  actividad_resumen_en: string;
  cita_original: string;
  observacion_riesgo_es: string;
  observacion_riesgo_en: string;
  cantidad_unidades: number | null;
  unidad_medida: string | null;
  valor_unitario: number | null;
  valor_total_actividad: number | null;
  pagina: number;
  confirmadaPorUsuario?: boolean;
}

export const CONTRACT_EXTRACTION_PROMPT = `
Eres un auditor experto en contratos de subcontratación HVAC (mano de obra, rough-in, trim-out, ductwork, equipos, start-up).
Analiza TODAS las imágenes de páginas proporcionadas y extrae cada actividad, precio u obligación técnica/económica.

REGLAS ESTRICTAS:
1. CITA TEXTUAL: Copia el fragmento exacto en su idioma original ("cita_original") sin traducirlo ni resumirlo.
2. CERO ALUCINACIÓN DE VALORES: Extrae "valor_unitario" y "valor_total_actividad" ÚNICAMENTE si el número aparece explícito en el contrato. Si no hay monto en el texto, devuelve null (nunca asumas ni inventes precios).
3. CLASIFICACIÓN OBLIGATORIA EN DOS GRUPOS:
   - "CONFIRMADA": Actividades explícitas, claramente delimitadas en el contrato y con alcance definido (ej. "Install ductwork for 1BR unit - $380", "Set condenser and air handler").
   - "DUDA":
     a) Actividades implícitas o asumidas (frases como "and all related work", "per local code", "complete working system", "incidental to").
     b) Actividades ambiguas o mal descritas donde falta alcance técnico claro.
     c) Actividades que el contrato pretende que el subcontratista asuma SIN NINGÚN COSTO adicional (ej. consumibles no especificados como cinta foil, mastic, nitrógeno, soldadura, pruebas de presión/vacío no pagadas, limpieza o retrabajos).
4. FASES: Asigna cada actividad a la fase correspondiente del contrato (ej. "Rough-in", "Trim-out", "Start-up / Pruebas", "Extras / Otros", o el nombre de fase escrito en el contrato).

Responde ÚNICAMENTE con un JSON válido siguiendo esta estructura:
{
  "total_contrato_detectado": number | null,
  "actividades": [
    {
      "categoria": "CONFIRMADA" | "DUDA",
      "subtipo_duda": "EXPLICITA" | "IMPLICITA_ASUMIDA" | "MAL_DESCRITA" | "SIN_COSTO_ADICIONAL",
      "fase": "string",
      "actividad_resumen_es": "string",
      "actividad_resumen_en": "string",
      "cita_original": "string",
      "observacion_riesgo_es": "Explicación clara en español de qué se cobra o por qué es una duda/riesgo sin costo",
      "observacion_riesgo_en": "Clear English explanation",
      "cantidad_unidades": number | null,
      "unidad_medida": "string | null",
      "valor_unitario": number | null,
      "valor_total_actividad": number | null,
      "pagina": number
    }
  ]
}
`;
