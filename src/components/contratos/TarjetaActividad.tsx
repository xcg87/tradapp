'use client';

import React from 'react';
import { Check } from 'lucide-react';
import { ActividadContrato } from '@/lib/contratos/promptContrato';

interface Props {
  item: ActividadContrato;
  idioma: 'es' | 'en';
  onToggle: (id: string) => void;
}

export function TarjetaActividad({ item, idioma, onToggle }: Props) {
  const montoTexto =
    item.valor_total_actividad !== null
      ? '$' + item.valor_total_actividad.toLocaleString()
      : item.valor_unitario !== null
      ? '$' + item.valor_unitario.toLocaleString() + ' / ' + (item.unidad_medida || 'u')
      : idioma === 'es'
      ? 'Incluido / Sin monto'
      : 'Included / No amount';

  return (
    <div
      className={
        'bg-white rounded-xl p-5 border-2 transition shadow-sm flex flex-col justify-between ' +
        (item.confirmadaPorUsuario ? 'border-emerald-500 bg-emerald-50/10' : 'border-slate-200')
      }
    >
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-bold uppercase tracking-wider px-2.5 py-1 rounded-md bg-blue-100 text-blue-800">
            {item.fase} | Pag. {item.pagina}
          </span>
          <span className="text-base font-bold text-slate-900">{montoTexto}</span>
        </div>

        <h3 className="font-semibold text-slate-900 text-base">
          {idioma === 'es' ? item.actividad_resumen_es : item.actividad_resumen_en}
        </h3>

        <div className="bg-slate-100 border border-slate-200 rounded-lg p-3 text-xs text-slate-700">
          <span className="font-semibold block text-slate-900 mb-0.5">
            {idioma === 'es' ? 'Observacion:' : 'Observation:'}
          </span>
          {idioma === 'es' ? item.observacion_riesgo_es : item.observacion_riesgo_en}
        </div>

        <div className="text-xs text-slate-500 italic border-l-2 border-slate-300 pl-2.5">
          &ldquo;{item.cita_original}&rdquo;
        </div>
      </div>

      <button
        onClick={() => onToggle(item.id)}
        className={
          'mt-4 w-full py-2.5 px-4 rounded-lg font-semibold text-sm flex items-center justify-center gap-2 transition ' +
          (item.confirmadaPorUsuario
            ? 'bg-emerald-600 text-white hover:bg-emerald-700'
            : 'bg-slate-900 text-white hover:bg-slate-800')
        }
      >
        <Check className="w-4 h-4" />
        {item.confirmadaPorUsuario
          ? idioma === 'es'
            ? 'Actividad Confirmada'
            : 'Activity Confirmed'
          : idioma === 'es'
          ? 'Confirmar Actividad'
          : 'Confirm Activity'}
      </button>
    </div>
  );
}
