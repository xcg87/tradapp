'use client';

import React, { useState } from 'react';
import { BloqueObra, TrabajoExtra } from '@/lib/unidades/tiposUnidades';

interface Props {
  idioma: 'es' | 'en';
  proyectoId: string | null;
  bloques: BloqueObra[];
  onGuardar: (nuevo: TrabajoExtra) => void;
  onCancelar: () => void;
}

export function FormTrabajoExtra({ idioma, proyectoId, bloques, onGuardar, onCancelar }: Props) {
  const [descripcion, setDescripcion] = useState<string>('');
  const [monto, setMonto] = useState<string>('');
  const [bloqueId, setBloqueId] = useState<string>('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!descripcion.trim() || !monto) return;

    onGuardar({
      id: 'ext-' + Date.now(),
      proyecto_id: proyectoId || 'local',
      bloque_id: bloqueId || null,
      descripcion: descripcion.trim(),
      monto: Number(monto),
      completado: false,
    });
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white p-5 rounded-2xl border-2 border-slate-900 shadow-md space-y-3"
    >
      <h3 className="font-bold text-base text-slate-900">
        {idioma === 'es' ? 'Agregar Trabajo Extra' : 'Add Extra Work'}
      </h3>

      <div>
        <label className="block text-xs font-bold text-slate-700 mb-1">
          {idioma === 'es' ? 'Descripcion del trabajo extra' : 'Extra work description'}
        </label>
        <input
          type="text"
          required
          placeholder={
            idioma === 'es'
              ? 'Ej. Mover ducto en Edificio B apto 104'
              : 'e.g. Relocate duct in Bldg B unit 104'
          }
          value={descripcion}
          onChange={(e) => setDescripcion(e.target.value)}
          className="w-full px-3 py-2.5 border border-slate-300 rounded-xl text-sm"
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">
            {idioma === 'es' ? 'Valor ($)' : 'Amount ($)'}
          </label>
          <input
            type="number"
            step="0.01"
            required
            placeholder="250.00"
            value={monto}
            onChange={(e) => setMonto(e.target.value)}
            className="w-full px-3 py-2.5 border border-slate-300 rounded-xl text-sm font-bold"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">
            {idioma === 'es' ? 'Edificio (Opcional)' : 'Building (Optional)'}
          </label>
          <select
            value={bloqueId}
            onChange={(e) => setBloqueId(e.target.value)}
            className="w-full px-3 py-2.5 border border-slate-300 rounded-xl text-sm bg-white"
          >
            <option value="">{idioma === 'es' ? 'General Obra' : 'General Site'}</option>
            {bloques.map((b) => (
              <option key={b.id} value={b.id}>
                {b.nombre}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="flex gap-2 pt-2">
        <button
          type="button"
          onClick={onCancelar}
          className="flex-1 py-2.5 rounded-xl border border-slate-300 text-sm font-bold text-slate-700"
        >
          {idioma === 'es' ? 'Cancelar' : 'Cancel'}
        </button>
        <button
          type="submit"
          className="flex-1 py-2.5 rounded-xl bg-emerald-600 text-white text-sm font-bold hover:bg-emerald-700"
        >
          {idioma === 'es' ? 'Agregar Extra' : 'Add Extra'}
        </button>
      </div>
    </form>
  );
}
