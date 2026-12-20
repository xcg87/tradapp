'use client';

import React from 'react';
import { ArrowDownLeft, ArrowUpRight, ShieldAlert, Pencil, Trash2 } from 'lucide-react';
import { MovimientoFinanciero } from '@/lib/finanzas/tiposFinanzas';

interface Props {
  idioma: 'es' | 'en';
  movimientos: MovimientoFinanciero[];
  onEditar: (mov: MovimientoFinanciero) => void;
  onEliminar: (id: string) => void;
}

export function ListaMovimientos({ idioma, movimientos, onEditar, onEliminar }: Props) {
  if (movimientos.length === 0) {
    return (
      <div className="bg-white p-8 rounded-2xl border border-slate-200 text-center text-sm text-slate-500">
        {idioma === 'es'
          ? 'Aun no hay pagos recibidos, gastos o back-charges registrados.'
          : 'No payments, expenses, or back-charges recorded yet.'}
      </div>
    );
  }

  return (
    <div className="space-y-2.5">
      <h2 className="font-bold text-xs uppercase tracking-wider text-slate-500">
        {idioma === 'es' ? 'Historial de Movimientos' : 'Transaction History'}
      </h2>

      {movimientos.map((m) => {
        const esIngreso = m.tipo === 'INGRESO';
        const esBackCharge = m.tipo === 'BACK_CHARGE';

        return (
          <div
            key={m.id}
            className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-2"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <div
                  className={
                    'p-2 rounded-xl mt-0.5 ' +
                    (esIngreso
                      ? 'bg-emerald-50 text-emerald-600'
                      : esBackCharge
                      ? 'bg-amber-50 text-amber-600'
                      : 'bg-red-50 text-red-600')
                  }
                >
                  {esIngreso ? (
                    <ArrowDownLeft className="w-4 h-4" />
                  ) : esBackCharge ? (
                    <ShieldAlert className="w-4 h-4" />
                  ) : (
                    <ArrowUpRight className="w-4 h-4" />
                  )}
                </div>

                <div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] font-extrabold uppercase px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                      {m.subtipo === 'PAGO_TOTAL'
                        ? 'Pago Total'
                        : m.subtipo === 'PAGO_PARCIAL'
                        ? 'Pago Parcial'
                        : m.subtipo === 'BACK_CHARGE'
                        ? 'Back-Charge Retencion'
                        : m.subtipo}
                    </span>

                    {m.metodo_pago && (
                      <span className="text-[11px] font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded">
                        {m.metodo_pago}
                        {m.numero_referencia ? ' #' + m.numero_referencia : ''}
                      </span>
                    )}
                  </div>

                  <p className="font-bold text-sm text-slate-900 mt-1">{m.concepto}</p>
                  <span className="text-[11px] text-slate-400">{m.fecha}</span>

                  {esIngreso && Number(m.monto_retenido || 0) > 0 && (
                    <p className="text-[11px] font-bold text-amber-700 mt-0.5">
                      {idioma === 'es'
                        ? 'Retencion (' + m.retencion_porcentaje + '%): -$' + Number(m.monto_retenido).toLocaleString()
                        : 'Holdback (' + m.retencion_porcentaje + '%): -$' + Number(m.monto_retenido).toLocaleString()}
                    </p>
                  )}
                </div>
              </div>

              <div className="text-right shrink-0">
                <span
                  className={
                    'font-extrabold text-base block ' +
                    (esIngreso
                      ? 'text-emerald-600'
                      : esBackCharge
                      ? 'text-amber-600'
                      : 'text-red-600')
                  }
                >
                  {esIngreso ? '+' : '-'}
                </span>

                <div className="flex items-center justify-end gap-1 mt-1">
                  <button
                    onClick={() => onEditar(m)}
                    className="p-1.5 text-slate-400 hover:text-blue-600 rounded-lg"
                    title={idioma === 'es' ? 'Editar registro' : 'Edit entry'}
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => onEliminar(m.id)}
                    className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg"
                    title={idioma === 'es' ? 'Eliminar' : 'Delete'}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>

            {/* Leyenda de Auditoria si el registro fue modificado */}
            {m.historial_edicion && (
              <div className="bg-amber-50/70 border border-amber-200 rounded-lg px-2.5 py-1.5 text-[11px] text-amber-900 font-medium">
                {m.historial_edicion}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

