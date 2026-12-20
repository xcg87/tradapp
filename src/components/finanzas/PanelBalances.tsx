'use client';

import React from 'react';
import { Plus, Minus, ShieldAlert, FileSpreadsheet } from 'lucide-react';
import { TipoMovimiento } from '@/lib/finanzas/tiposFinanzas';

export type FiltroBalance = 'TODOS' | 'INGRESO' | 'PENDIENTE' | 'EGRESO' | 'RETENCION';

interface Props {
  idioma: 'es' | 'en';
  valorTotalObra: number;
  totalGanadoAvance: number;
  pagosNetosRecibidos: number;
  pendientePorCobrarObraTotal: number;
  pendientePorCobrarAvance: number;
  totalGastos: number;
  retencionNetaPorLiberar: number;
  totalBackCharges: number;
  pagosMenosCostos: number;
  filtroActivo: FiltroBalance;
  onSeleccionarFiltro: (filtro: FiltroBalance) => void;
  onAbrirNuevo: (tipo: TipoMovimiento) => void;
  onExportarReporte: () => void;
}

export function PanelBalances({
  idioma,
  valorTotalObra,
  totalGanadoAvance,
  pagosNetosRecibidos,
  pendientePorCobrarObraTotal,
  pendientePorCobrarAvance,
  totalGastos,
  retencionNetaPorLiberar,
  totalBackCharges,
  pagosMenosCostos,
  filtroActivo,
  onSeleccionarFiltro,
  onAbrirNuevo,
  onExportarReporte,
}: Props) {
  const toggleFiltro = (f: FiltroBalance) => {
    onSeleccionarFiltro(filtroActivo === f ? 'TODOS' : f);
  };

  const formatear = (n: number) => '$' + Number(n || 0).toLocaleString();

  return (
    <div className="space-y-4">
      <div className="bg-slate-900 text-white p-5 rounded-2xl shadow-md space-y-2.5">
        <div className="flex items-center justify-between border-b border-slate-800 pb-2 mb-1">
          <span className="text-xs uppercase tracking-wider text-slate-400">
            {idioma === 'es' ? 'Resumen Financiero del Proyecto' : 'Project Financial Summary'}
          </span>
          {filtroActivo !== 'TODOS' && (
            <button
              type="button"
              onClick={() => onSeleccionarFiltro('TODOS')}
              className="text-xs text-blue-400 underline"
            >
              {idioma === 'es' ? 'Ver todos' : 'Show all'}
            </button>
          )}
        </div>

        {/* Tamaño homogéneo (text-base font-normal) en todas las filas, solo Total Avance en bold */}
        <div className="space-y-1.5 text-base font-normal">
          <div className="flex items-center justify-between py-1 px-2">
            <span className="text-slate-300">
              {idioma === 'es' ? 'Valor total:' : 'Total value:'}
            </span>
            <span className="text-white">{formatear(valorTotalObra)}</span>
          </div>

          <button
            type="button"
            onClick={() => toggleFiltro('INGRESO')}
            className={
              'w-full flex items-center justify-between py-1.5 px-2 rounded-lg transition text-left ' +
              (filtroActivo === 'INGRESO' ? 'bg-emerald-900/60 ring-1 ring-emerald-400' : 'hover:bg-white/5')
            }
          >
            <span className="text-emerald-300">
              {idioma === 'es' ? 'Ingresos recibido:' : 'Payments received:'}
            </span>
            <span className="text-emerald-400">{formatear(pagosNetosRecibidos)}</span>
          </button>

          <button
            type="button"
            onClick={() => toggleFiltro('EGRESO')}
            className={
              'w-full flex items-center justify-between py-1.5 px-2 rounded-lg transition text-left ' +
              (filtroActivo === 'EGRESO' ? 'bg-red-900/60 ring-1 ring-red-400' : 'hover:bg-white/5')
            }
          >
            <span className="text-red-300">
              {idioma === 'es' ? 'Gastos:' : 'Expenses:'}
            </span>
            <span className="text-red-400">{formatear(totalGastos)}</span>
          </button>

          {/* Única fila en BOLD: Total Avance de proyecto */}
          <div className="bg-white/10 border border-slate-700 py-2.5 px-3 rounded-xl flex items-center justify-between my-1 text-base font-bold">
            <span className="text-white">
              {idioma === 'es' ? 'Total Avance de proyecto:' : 'Total Project Progress:'}
            </span>
            <span className={pagosMenosCostos >= 0 ? 'text-emerald-400' : 'text-red-400'}>
              {formatear(pagosMenosCostos)}
            </span>
          </div>

          <button
            type="button"
            onClick={() => toggleFiltro('PENDIENTE')}
            className={
              'w-full flex items-center justify-between py-1.5 px-2 rounded-lg transition text-left ' +
              (filtroActivo === 'PENDIENTE' ? 'bg-blue-900/60 ring-1 ring-blue-400' : 'hover:bg-white/5')
            }
          >
            <span className="text-blue-300">
              {idioma === 'es' ? 'Por cobrar:' : 'Pending due:'}
            </span>
            <span className="text-blue-300">{formatear(pendientePorCobrarObraTotal)}</span>
          </button>

          <button
            type="button"
            onClick={() => toggleFiltro('RETENCION')}
            className={
              'w-full flex items-center justify-between py-1.5 px-2 rounded-lg transition text-left ' +
              (filtroActivo === 'RETENCION' ? 'bg-amber-900/60 ring-1 ring-amber-400' : 'hover:bg-white/5')
            }
          >
            <span className="text-amber-300">
              {idioma === 'es' ? 'Retencion:' : 'Holdback:'}
              {totalBackCharges > 0 ? ' (-' + formatear(totalBackCharges) + ' BC)' : ''}
            </span>
            <span className="text-amber-400">{formatear(retencionNetaPorLiberar)}</span>
          </button>
        </div>
      </div>

      {filtroActivo === 'PENDIENTE' && (
        <div className="bg-blue-50 border border-blue-200 rounded-2xl p-4 space-y-1.5 text-xs text-blue-950">
          <div className="flex items-center justify-between">
            <strong className="text-sm">
              {idioma === 'es' ? 'Detalle de Saldos Por Cobrar' : 'Pending Due Details'}
            </strong>
            <button type="button" onClick={() => onSeleccionarFiltro('TODOS')} className="underline font-bold">
              {idioma === 'es' ? 'Cerrar' : 'Close'}
            </button>
          </div>
          <p>
            {idioma === 'es' ? 'Por cobrar sobre Valor Total: ' : 'Due on Total Project Value: '}
            <strong>{formatear(pendientePorCobrarObraTotal)}</strong>
          </p>
          <p>
            {idioma === 'es' ? 'Por cobrar ya terminado (Avance Units Manager ' : 'Due on Completed Progress ('}
            {formatear(totalGanadoAvance)}):{' '}
            <strong>{formatear(pendientePorCobrarAvance)}</strong>
          </p>
        </div>
      )}

      <div className="grid grid-cols-3 gap-2">
        <button
          type="button"
          onClick={() => onAbrirNuevo('INGRESO')}
          className="py-3 px-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-1 shadow-sm active:scale-95 cursor-pointer"
        >
          <Plus className="w-4 h-4 shrink-0" />
          {idioma === 'es' ? 'Pago Obra' : 'Payment'}
        </button>

        <button
          type="button"
          onClick={() => onAbrirNuevo('EGRESO')}
          className="py-3 px-2 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-1 shadow-sm active:scale-95 cursor-pointer"
        >
          <Minus className="w-4 h-4 shrink-0" />
          {idioma === 'es' ? 'Gasto' : 'Expense'}
        </button>

        <button
          type="button"
          onClick={() => onAbrirNuevo('BACK_CHARGE')}
          className="py-3 px-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-1 shadow-sm active:scale-95 cursor-pointer"
        >
          <ShieldAlert className="w-4 h-4 shrink-0" />
          Back-charge
        </button>
      </div>

      <button
        type="button"
        onClick={onExportarReporte}
        className="w-full py-3 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-sm cursor-pointer"
      >
        <FileSpreadsheet className="w-4 h-4 text-emerald-400 shrink-0" />
        <span>
          {idioma === 'es'
            ? 'Generar Reporte Ingresos, Gastos, Pendientes y Retenciones (Excel/Sheets)'
            : 'Export Financial Report (Excel/Sheets)'}
        </span>
      </button>
    </div>
  );
}
