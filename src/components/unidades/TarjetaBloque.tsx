'use client';

import React from 'react';
import { Building2, Sparkles, CheckCircle2, Trash2 } from 'lucide-react';
import { BloqueObra } from '@/lib/unidades/tiposUnidades';

interface Props {
  bloque: BloqueObra;
  idioma: 'es' | 'en';
  onActualizarAvance: (
    bloqueId: string,
    campo: 'completadas_rough' | 'completadas_hang_set' | 'completadas_trim',
    nuevoValor: number
  ) => void;
  onEliminarBloque: (bloqueId: string) => void;
}

export function TarjetaBloque({ bloque, idioma, onActualizarAvance, onEliminarBloque }: Props) {
  const esClubhouse = bloque.tipo_bloque === 'CLUBHOUSE';
  const maxUnidades = esClubhouse ? 1 : Math.max(1, bloque.cantidad_unidades);

  const fases = [
    {
      activa: bloque.aplica_rough,
      campo: 'completadas_rough' as const,
      titulo: 'ROUGH',
      subtitulo:
        idioma === 'es' ? 'Vents, Ductos, Cobre' : 'Vents, Ductwork, Copper lines',
      precio: Number(bloque.precio_rough || 0),
      completadas: Number(bloque.completadas_rough || 0),
    },
    {
      activa: bloque.aplica_hang_set,
      campo: 'completadas_hang_set' as const,
      titulo: 'HANG AHU / SET CU',
      subtitulo:
        idioma === 'es'
          ? 'Presurizacion, conexion ductos, soldadura cobre'
          : 'Pressurization, duct connection, copper brazing',
      precio: Number(bloque.precio_hang_set || 0),
      completadas: Number(bloque.completadas_hang_set || 0),
    },
    {
      activa: bloque.aplica_trim,
      campo: 'completadas_trim' as const,
      titulo: 'TRIM',
      subtitulo:
        idioma === 'es'
          ? 'Grilles, Wallcaps y/o Louvers'
          : 'Grilles, Wallcaps and/or Louvers',
      precio: Number(bloque.precio_trim || 0),
      completadas: Number(bloque.completadas_trim || 0),
    },
  ].filter((f) => f.activa);

  const ajustar = (
    campo: 'completadas_rough' | 'completadas_hang_set' | 'completadas_trim',
    valorObjetivo: number
  ) => {
    const seguro = Math.max(0, Math.min(maxUnidades, valorObjetivo));
    onActualizarAvance(bloque.id, campo, seguro);
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 space-y-4">
      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-blue-50 text-blue-600">
            {esClubhouse ? <Sparkles className="w-5 h-5" /> : <Building2 className="w-5 h-5" />}
          </div>
          <div>
            <h3 className="font-bold text-lg text-slate-900 leading-tight">{bloque.nombre}</h3>
            <span className="text-xs font-medium text-slate-500">
              {esClubhouse
                ? idioma === 'es'
                  ? 'Rubro Global (Sin # de unidades)'
                  : 'Lump Sum Item (No unit count)'
                : bloque.cantidad_unidades + (idioma === 'es' ? ' unidades' : ' units')}
            </span>
          </div>
        </div>

        <button
          onClick={() => onEliminarBloque(bloque.id)}
          className="p-2 text-slate-400 hover:text-red-600 rounded-lg"
          title={idioma === 'es' ? 'Eliminar bloque' : 'Delete block'}
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>

      {/* Active Phases */}
      <div className="space-y-3">
        {fases.map((f) => {
          const listo = f.completadas >= maxUnidades;
          const ganadoFase = f.completadas * f.precio;

          return (
            <div
              key={f.campo}
              className={
                'p-3.5 rounded-xl border transition ' +
                (listo ? 'bg-emerald-50/50 border-emerald-300' : 'bg-slate-50 border-slate-200')
              }
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="font-bold text-sm text-slate-900">{f.titulo}</span>
                    {listo && <CheckCircle2 className="w-4 h-4 text-emerald-600" />}
                  </div>
                  <p className="text-[11px] text-slate-500">{f.subtitulo}</p>
                </div>

                <div className="text-right">
                  <span className="text-xs font-bold text-emerald-700 block">
                    
                  </span>
                  <span className="text-[11px] text-slate-500">
                     / {esClubhouse ? 'global' : 'u'}
                  </span>
                </div>
              </div>

              {/* Mobile Quick Controls */}
              <div className="mt-3 flex items-center justify-between gap-2">
                <div className="text-sm font-extrabold text-slate-800">
                  {esClubhouse
                    ? listo
                      ? idioma === 'es'
                        ? 'Completado'
                        : 'Completed'
                      : idioma === 'es'
                      ? 'Pendiente'
                      : 'Pending'
                    : f.completadas + ' / ' + maxUnidades}
                </div>

                {esClubhouse ? (
                  <button
                    onClick={() => ajustar(f.campo, listo ? 0 : 1)}
                    className={
                      'px-4 py-2 rounded-xl text-xs font-bold transition ' +
                      (listo
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-900 text-white hover:bg-slate-800')
                    }
                  >
                    {listo
                      ? idioma === 'es'
                        ? 'Listo'
                        : 'Done'
                      : idioma === 'es'
                      ? 'Marcar Listo'
                      : 'Mark Done'}
                  </button>
                ) : (
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => ajustar(f.campo, f.completadas - 1)}
                      className="w-9 h-9 rounded-lg bg-white border border-slate-300 font-bold text-slate-700 active:scale-95"
                    >
                      -1
                    </button>
                    <button
                      onClick={() => ajustar(f.campo, f.completadas + 1)}
                      className="w-10 h-9 rounded-lg bg-blue-600 text-white font-bold text-sm active:scale-95"
                    >
                      +1
                    </button>
                    {maxUnidades >= 5 && (
                      <button
                        onClick={() => ajustar(f.campo, f.completadas + 5)}
                        className="px-2.5 h-9 rounded-lg bg-blue-100 text-blue-800 font-bold text-xs active:scale-95"
                      >
                        +5
                      </button>
                    )}
                    <button
                      onClick={() => ajustar(f.campo, maxUnidades)}
                      className="px-2.5 h-9 rounded-lg bg-emerald-600 text-white font-bold text-xs active:scale-95"
                    >
                      100%
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

