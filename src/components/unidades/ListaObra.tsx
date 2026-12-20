'use client';

import React from 'react';
import { DollarSign, CheckCircle2, Trash2 } from 'lucide-react';
import { BloqueObra, TrabajoExtra } from '@/lib/unidades/tiposUnidades';
import { TarjetaBloque } from './TarjetaBloque';

interface Props {
  idioma: 'es' | 'en';
  bloques: BloqueObra[];
  extras: TrabajoExtra[];
  onActualizarAvance: (
    bloqueId: string,
    campo: 'completadas_rough' | 'completadas_hang_set' | 'completadas_trim',
    nuevoValor: number
  ) => void;
  onEliminarBloque: (bloqueId: string) => void;
  onToggleExtra: (extraId: string) => void;
  onEliminarExtra: (extraId: string) => void;
}

export function ListaObra({
  idioma,
  bloques,
  extras,
  onActualizarAvance,
  onEliminarBloque,
  onToggleExtra,
  onEliminarExtra,
}: Props) {
  return (
    <div className="space-y-5">
      <div className="space-y-4">
        {bloques.length === 0 ? (
          <div className="bg-white p-8 rounded-2xl border border-slate-200 text-center text-sm text-slate-500">
            {idioma === 'es'
              ? 'Aun no has agregado edificios, fases o Clubhouse. Toca "+ Edificio / Clubhouse" para empezar.'
              : 'No buildings, phases, or Clubhouse added yet. Tap "+ Building / Clubhouse" to start.'}
          </div>
        ) : (
          bloques.map((b) => (
            <TarjetaBloque
              key={b.id}
              bloque={b}
              idioma={idioma}
              onActualizarAvance={onActualizarAvance}
              onEliminarBloque={onEliminarBloque}
            />
          ))
        )}
      </div>

      {extras.length > 0 && (
        <div className="space-y-2.5">
          <h2 className="font-bold text-sm uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
            <DollarSign className="w-4 h-4 text-emerald-600" />
            {idioma === 'es' ? 'Trabajos Extras Registrados' : 'Registered Extra Work'}
          </h2>

          {extras.map((ex) => (
            <div
              key={ex.id}
              className={
                'bg-white p-4 rounded-xl border flex items-center justify-between gap-3 ' +
                (ex.completado ? 'border-emerald-400 bg-emerald-50/30' : 'border-slate-200')
              }
            >
              <div>
                <p
                  className={
                    'text-sm font-bold ' +
                    (ex.completado ? 'line-through text-slate-400' : 'text-slate-900')
                  }
                >
                  {ex.descripcion}
                </p>
                <span className="text-xs font-extrabold text-emerald-700">
                  
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => onToggleExtra(ex.id)}
                  className={
                    'px-3 py-2 rounded-lg text-xs font-bold flex items-center gap-1 ' +
                    (ex.completado ? 'bg-emerald-600 text-white' : 'bg-slate-900 text-white')
                  }
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {ex.completado
                    ? idioma === 'es'
                      ? 'Listo'
                      : 'Done'
                    : idioma === 'es'
                    ? 'Completar'
                    : 'Complete'}
                </button>
                <button
                  onClick={() => onEliminarExtra(ex.id)}
                  className="p-2 text-slate-400 hover:text-red-600"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
