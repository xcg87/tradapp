export type TipoMovimiento = 'INGRESO' | 'EGRESO' | 'BACK_CHARGE';

export interface MovimientoFinanciero {
  id: string;
  tipo: TipoMovimiento;
  subtipo: string; // 'PAGO_TOTAL' | 'PAGO_PARCIAL' | 'Gasolina' | 'Comida' | 'Estadia' | 'Herramientas' | 'Extra' | 'BACK_CHARGE'
  metodo_pago?: string; // 'CHEQUE' | 'TRANSFERENCIA'
  numero_referencia?: string;
  retencion_porcentaje?: number;
  monto_retenido?: number;
  concepto: string;
  monto: number; // Neto recibido en INGRESO, monto gastado en EGRESO, o monto descontado en BACK_CHARGE
  fecha: string;
  historial_edicion?: string;
}
