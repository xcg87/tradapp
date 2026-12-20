'use client';

import React from 'react';

interface Props {
  idioma: 'es' | 'en';
  tipoPago: 'PAGO_TOTAL' | 'PAGO_PARCIAL';
  setTipoPago: (val: 'PAGO_TOTAL' | 'PAGO_PARCIAL') => void;
  metodoPago: 'CHEQUE' | 'TRANSFERENCIA';
  setMetodoPago: (val: 'CHEQUE' | 'TRANSFERENCIA') => void;
  numeroRef: string;
  setNumeroRef: (val: string) => void;
  aplicaRetencion: boolean;
  setAplicaRetencion: (val: boolean) => void;
  porcentajeRetencion: string;
  setPorcentajeRetencion: (val: string) => void;
}

export function CamposIngreso({
  idioma,
  tipoPago,
  setTipoPago,
  metodoPago,
  setMetodoPago,
  numeroRef,
  setNumeroRef,
  aplicaRetencion,
  setAplicaRetencion,
  porcentajeRetencion,
  setPorcentajeRetencion,
}: Props) {
  return (
    <div className="space-y-3 bg-emerald-50/60 p-3.5 rounded-xl border border-emerald-200">
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => setTipoPago('PAGO_PARCIAL')}
          className={'py-2 rounded-lg text-xs font-bold border ' + (tipoPago === 'PAGO_PARCIAL' ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-700 border-slate-300')}
        >
          {idioma === 'es' ? 'Pago Parcial' : 'Partial Payment'}
        </button>
        <button
          type="button"
          onClick={() => setTipoPago('PAGO_TOTAL')}
          className={'py-2 rounded-lg text-xs font-bold border ' + (tipoPago === 'PAGO_TOTAL' ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-700 border-slate-300')}
        >
          {idioma === 'es' ? 'Pago Total Saldo' : 'Full Balance'}
        </button>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="block text-[11px] font-bold text-slate-700 mb-1">
            {idioma === 'es' ? 'Metodo' : 'Method'}
          </label>
          <select
            value={metodoPago}
            onChange={(e) => setMetodoPago(e.target.value as 'CHEQUE' | 'TRANSFERENCIA')}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-bold bg-white"
          >
            <option value="CHEQUE">Cheque</option>
            <option value="TRANSFERENCIA">Transferencia</option>
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-bold text-slate-700 mb-1">
            {metodoPago === 'CHEQUE' ? '# Cheque (Opcional)' : '# Transferencia (Opcional)'}
          </label>
          <input
            type="text"
            placeholder={metodoPago === 'CHEQUE' ? 'Ej. 1045' : 'Ej. ACH-9821'}
            value={numeroRef}
            onChange={(e) => setNumeroRef(e.target.value)}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white"
          />
        </div>
      </div>

      <div className="bg-white p-3 rounded-lg border border-emerald-200 space-y-2">
        <label className="flex items-center gap-2 text-xs font-bold text-slate-800 cursor-pointer">
          <input
            type="checkbox"
            checked={aplicaRetencion}
            onChange={(e) => setAplicaRetencion(e.target.checked)}
            className="w-4 h-4 accent-amber-600"
          />
          {idioma === 'es' ? 'Aplica Retencion (Holdback)' : 'Apply Retention (Holdback)'}
        </label>

        {aplicaRetencion && (
          <div className="flex items-center justify-between gap-2 pt-1">
            <span className="text-xs text-slate-600 font-semibold">
              {idioma === 'es' ? 'Porcentaje Retencion (%):' : 'Retention %:'}
            </span>
            <input
              type="number"
              step="0.5"
              min="0"
              max="100"
              value={porcentajeRetencion}
              onChange={(e) => setPorcentajeRetencion(e.target.value)}
              className="w-20 px-2.5 py-1.5 border border-amber-300 rounded-lg text-sm font-extrabold text-right"
            />
          </div>
        )}
      </div>
    </div>
  );
}
