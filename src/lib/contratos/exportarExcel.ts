import * as XLSX from 'xlsx';
import { ActividadContrato } from './promptContrato';

export function exportarReporteContratoExcel(
  nombreArchivo: string,
  actividades: ActividadContrato[],
  totalContratoTexto: number | null
) {
  const confirmadas = actividades.filter(
    (a) => a.categoria === 'CONFIRMADA' && a.confirmadaPorUsuario
  );
  const dudas = actividades.filter((a) => a.categoria === 'DUDA');

  // PESTAÑA 1: Actividades confirmadas con valores descritos
  const dataPestana1 = confirmadas.map((item) => ({
    'Página': item.pagina,
    'Fase': item.fase,
    'Actividad (ES)': item.actividad_resumen_es,
    'Actividad (EN)': item.actividad_resumen_en,
    'Cantidad': item.cantidad_unidades ?? '-',
    'Unidad': item.unidad_medida ?? '-',
    'Valor Unitario ($)': item.valor_unitario ?? 0,
    'Valor Total Actividad ($)': item.valor_total_actividad ?? 0,
    'Observación': item.observacion_riesgo_es,
    'Cita Original (Contrato)': item.cita_original,
  }));

  // PESTAÑA 2: Dudas (No descritas o asumidas sin costo para gestión aparte)
  const dataPestana2 = dudas.map((item) => ({
    'Página': item.pagina,
    'Tipo de Duda': item.subtipo_duda,
    'Fase Relacionada': item.fase,
    'Actividad / Requisito (ES)': item.actividad_resumen_es,
    'Actividad / Requisito (EN)': item.actividad_resumen_en,
    'Motivo de Duda / Riesgo Sin Costo': item.observacion_riesgo_es,
    'Cita Original (Contrato)': item.cita_original,
    'Gestión / Cotización Extra (Usuario)': '',
  }));

  // PESTAÑA 3: Total Valores por Fases y Total de Valor de Contrato
  const resumenFases = new Map<string, { cantidad: number; subtotal: number }>();

  confirmadas.forEach((item) => {
    const fase = item.fase || 'Sin Fase Definida';
    const actual = resumenFases.get(fase) || { cantidad: 0, subtotal: 0 };
    resumenFases.set(fase, {
      cantidad: actual.cantidad + 1,
      subtotal: actual.subtotal + (item.valor_total_actividad || 0),
    });
  });

  const dataPestana3: Array<Record<string, string | number>> = [];
  let sumaConfirmadas = 0;

  resumenFases.forEach((val, fase) => {
    sumaConfirmadas += val.subtotal;
    dataPestana3.push({
      'Fase del Contrato': fase,
      'Actividades Confirmadas': val.cantidad,
      'Total Fase ($)': val.subtotal,
    });
  });

  dataPestana3.push({
    'Fase del Contrato': 'SUBTOTAL ACTIVIDADES CONFIRMADAS ($)',
    'Actividades Confirmadas': confirmadas.length,
    'Total Fase ($)': sumaConfirmadas,
  });

  dataPestana3.push({
    'Fase del Contrato': 'TOTAL GENERAL ESCRITO EN CONTRATO ($)',
    'Actividades Confirmadas': '-',
    'Total Fase ($)': totalContratoTexto ?? 'No especificado en texto',
  });

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(dataPestana1), '1. Confirmadas y Valores');
  XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(dataPestana2), '2. Dudas y Sin Costo');
  XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(dataPestana3), '3. Total por Fases');

  const nombreLimpio = nombreArchivo.replace(/\.pdf$/i, '').replace(/[^a-zA-Z0-9_-]/g, '_');
  const fecha = new Date().toISOString().split('T')[0];
  XLSX.writeFile(workbook, `Tradapp_Contrato_${nombreLimpio}_${fecha}.xlsx`);
}
