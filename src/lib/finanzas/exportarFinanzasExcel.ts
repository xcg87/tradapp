import * as XLSX from 'xlsx';
import { MovimientoFinanciero } from './tiposFinanzas';

export interface ResumenFinancieroExport {
  valorTotalObra: number;
  totalGanadoAvance: number;
  pagosNetosRecibidos: number;
  pendientePorCobrarObraTotal: number;
  pendientePorCobrarAvance: number;
  totalGastos: number;
  retencionesBrutas: number;
  totalBackCharges: number;
  retencionNetaPorLiberar: number;
  pagosMenosCostos: number;
}

export function exportarReporteFinanzasExcel(
  resumen: ResumenFinancieroExport,
  movimientos: MovimientoFinanciero[]
) {
  // PESTAÑA 1: Resumen General de Balances
  const dataResumen = [
    { 'Concepto del Balance': '1. Valor Total del Proyecto / Obra ($)', 'Monto ($)': resumen.valorTotalObra },
    { 'Concepto del Balance': '2. Valor Ganado segun Avance (Units Manager) ($)', 'Monto ($)': resumen.totalGanadoAvance },
    { 'Concepto del Balance': '3. Total Cobros / Cheques / Transferencias Recibidas ($)', 'Monto ($)': resumen.pagosNetosRecibidos },
    { 'Concepto del Balance': '4. Pendiente por Cobrar (Sobre Total Obra) ($)', 'Monto ($)': resumen.pendientePorCobrarObraTotal },
    { 'Concepto del Balance': '5. Pendiente por Cobrar (Sobre Avance Terminado) ($)', 'Monto ($)': resumen.pendientePorCobrarAvance },
    { 'Concepto del Balance': '6. Total Gastos de la Crew ($)', 'Monto ($)': resumen.totalGastos },
    { 'Concepto del Balance': '7. Total Avance del Proyecto / Obra (Ingresos - Gastos) ($)', 'Monto ($)': resumen.pagosMenosCostos },
    { 'Concepto del Balance': '8. Retenciones Acumuladas (Holdbacks) ($)', 'Monto ($)': resumen.retencionesBrutas },
    { 'Concepto del Balance': '9. Back-charges Descontados de Retencion ($)', 'Monto ($)': resumen.totalBackCharges },
    { 'Concepto del Balance': '10. Retencion Neta Pendiente por Liberar ($)', 'Monto ($)': resumen.retencionNetaPorLiberar },
  ];

  // PESTAÑA 2: Detalle de Ingresos (Cheques y Transferencias)
  const ingresos = movimientos.filter((m) => m.tipo === 'INGRESO');
  const dataIngresos = ingresos.map((m) => ({
    'Fecha': m.fecha,
    'Tipo Pago': m.subtipo === 'PAGO_TOTAL' ? 'Pago Total' : 'Pago Parcial',
    'Metodo': m.metodo_pago || 'N/A',
    'No. Cheque / Transferencia': m.numero_referencia || '-',
    'Descripcion': m.concepto,
    'Monto Bruto ($)': Number(m.monto) + Number(m.monto_retenido || 0),
    'Retencion (%)': Number(m.retencion_porcentaje || 0),
    'Monto Retenido ($)': Number(m.monto_retenido || 0),
    'Neto Recibido ($)': Number(m.monto),
    'Historial Edicion': m.historial_edicion || '',
  }));

  // PESTAÑA 3: Detalle de Gastos y Back-charges
  const egresosYBackCharges = movimientos.filter((m) => m.tipo !== 'INGRESO');
  const dataEgresos = egresosYBackCharges.map((m) => ({
    'Fecha': m.fecha,
    'Tipo': m.tipo === 'BACK_CHARGE' ? 'Back-charge (Descuento Retencion)' : 'Gasto Crew',
    'Categoria': m.subtipo,
    'Descripcion / Motivo': m.concepto,
    'Monto ($)': Number(m.monto),
    'Historial Edicion': m.historial_edicion || '',
  }));

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(dataResumen), '1. Resumen Balances');
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(dataIngresos), '2. Ingresos y Cheques');
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(dataEgresos), '3. Gastos y BackCharges');

  const fechaHoy = new Date().toISOString().split('T')[0];
  XLSX.writeFile(wb, 'Tradapp_Reporte_Finanzas_' + fechaHoy + '.xlsx');
}

