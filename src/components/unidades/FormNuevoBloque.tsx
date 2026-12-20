'use client';

import React, { useState } from 'react';
import { BloqueObra, TipoBloque } from '@/lib/unidades/tiposUnidades';

interface Props {
  idioma: 'es' | 'en';
  proyectoId: string | null;
  totalBloquesActuales: number;
  onGuardar: (nuevo: BloqueObra) => void;
  onCancelar: () => void;
}

export function FormNuevoBloque({
  idioma,
  proyectoId,
  totalBloquesActuales,
  onGuardar,
  onCancelar,
}: Props) {
  const [tipoBloque, setTipoBloque] = useState<TipoBloque>('EDIFICIO');
  const [nombreBloque, setNombreBloque] = useState<string>('');
  const [cantidadUnidades, setCantidadUnidades] = useState<number>(20);

  const [aplicaRough, setAplicaRough] = useState<boolean>(true);
  const [precioRoughUnit, setPrecioRoughUnit] = useState<string>('');
  const [precioRoughTotal, setPrecioRoughTotal] = useState<string>('');

  const [aplicaHangSet, setAplicaHangSet] = useState<boolean>(true);
  const [precioHangUnit, setPrecioHangUnit] = useState<string>('');
  const [precioHangTotal, setPrecioHangTotal] = useState<string>('');

  const [aplicaTrim, setAplicaTrim] = useState<boolean>(true);
  const [precioTrimUnit, setPrecioTrimUnit] = useState<string>('');
  const [precioTrimTotal, setPrecioTrimTotal] = useState<string>('');

  const esClubhouse = tipoBloque === 'CLUBHOUSE';
  const unidadesSeguras = esClubhouse ? 1 : Math.max(1, Number(cantidadUnidades) || 1);

  const handleCambiarUnidades = (nuevaCant: number) => {
    const cant = Math.max(1, nuevaCant || 1);
    setCantidadUnidades(cant);
    if (precioRoughUnit) setPrecioRoughTotal(String(Number((Number(precioRoughUnit) * cant).toFixed(2))));
    if (precioHangUnit) setPrecioHangTotal(String(Number((Number(precioHangUnit) * cant).toFixed(2))));
    if (precioTrimUnit) setPrecioTrimTotal(String(Number((Number(precioTrimUnit) * cant).toFixed(2))));
  };

  const syncDesdeUnitario = (
    val: string,
    setUnit: (v: string) => void,
    setTot: (v: string) => void
  ) => {
    setUnit(val);
    if (!val || Number(val) === 0) {
      setTot('');
      return;
    }
    setTot(String(Number((Number(val) * unidadesSeguras).toFixed(2))));
  };

  const syncDesdeTotal = (
    val: string,
    setUnit: (v: string) => void,
    setTot: (v: string) => void
  ) => {
    setTot(val);
    if (!val || Number(val) === 0) {
      setUnit('');
      return;
    }
    setUnit(String(Number((Number(val) / unidadesSeguras).toFixed(4))));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nombreFinal =
      nombreBloque.trim() ||
      (esClubhouse
        ? 'Clubhouse / Amenities'
        : tipoBloque === 'UNICA'
        ? 'Obra Principal'
        : 'Edificio ' + (totalBloquesActuales + 1));

    const unitRough = esClubhouse ? Number(precioRoughTotal || 0) : Number(precioRoughUnit || 0);
    const unitHang = esClubhouse ? Number(precioHangTotal || 0) : Number(precioHangUnit || 0);
    const unitTrim = esClubhouse ? Number(precioTrimTotal || 0) : Number(precioTrimUnit || 0);

    onGuardar({
      id: 'blk-' + Date.now(),
      proyecto_id: proyectoId || 'local',
      nombre: nombreFinal,
      tipo_bloque: tipoBloque,
      cantidad_unidades: esClubhouse ? 0 : unidadesSeguras,
      aplica_rough: aplicaRough,
      precio_rough: aplicaRough ? unitRough : 0,
      aplica_hang_set: aplicaHangSet,
      precio_hang_set: aplicaHangSet ? unitHang : 0,
      aplica_trim: aplicaTrim,
      precio_trim: aplicaTrim ? unitTrim : 0,
      completadas_rough: 0,
      completadas_hang_set: 0,
      completadas_trim: 0,
    });
  };

  const renderInputsPrecio = (
    activo: boolean,
    unitVal: string,
    totVal: string,
    setUnit: (v: string) => void,
    setTot: (v: string) => void
  ) => {
    if (!activo) return null;
    if (esClubhouse) {
      return (
        <div className="mt-2">
          <label className="block text-[10px] font-bold text-slate-500 mb-0.5">
            {idioma === 'es' ? 'Valor Total Global ($)' : 'Total Lump Sum ($)'}
          </label>
          <input
            type="number"
            step="any"
            required
            placeholder="$ 0.00"
            value={totVal}
            onChange={(e) => syncDesdeTotal(e.target.value, setUnit, setTot)}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white font-bold"
          />
        </div>
      );
    }
    return (
      <div className="grid grid-cols-2 gap-2 mt-2">
        <div>
          <label className="block text-[10px] font-bold text-blue-700 mb-0.5">
            {idioma === 'es' ? '$ Por Unidad' : '$ Per Unit'}
          </label>
          <input
            type="number"
            step="any"
            required
            placeholder="$ 0.00"
            value={unitVal}
            onChange={(e) => syncDesdeUnitario(e.target.value, setUnit, setTot)}
            className="w-full px-2.5 py-2 border border-blue-300 rounded-lg text-sm bg-white font-bold"
          />
        </div>
        <div>
          <label className="block text-[10px] font-bold text-emerald-700 mb-0.5">
            {idioma === 'es'
              ? '$ Total (' + unidadesSeguras + ' unid.)'
              : '$ Total (' + unidadesSeguras + ' units)'}
          </label>
          <input
            type="number"
            step="any"
            required
            placeholder="$ 0.00"
            value={totVal}
            onChange={(e) => syncDesdeTotal(e.target.value, setUnit, setTot)}
            className="w-full px-2.5 py-2 border border-emerald-300 rounded-lg text-sm bg-white font-bold"
          />
        </div>
      </div>
    );
  };

  return (
    <form onSubmit={handleSubmit} className="bg-white p-5 rounded-2xl border-2 border-blue-500 shadow-md space-y-4">
      <h3 className="font-bold text-base text-slate-900">
        {idioma === 'es' ? 'Configurar Bloque de Obra' : 'Configure Project Block'}
      </h3>

      <div className="grid grid-cols-2 gap-2">
        {[
          { id: 'EDIFICIO', es: 'Edificio (A, B, 1, 2)', en: 'Building (A, B, 1, 2)' },
          { id: 'FASE_EDIFICIO', es: 'Fase de Edificio', en: 'Building Phase' },
          { id: 'UNICA', es: 'Obra Unica', en: 'Single Site' },
          { id: 'CLUBHOUSE', es: 'Clubhouse / Amenities', en: 'Clubhouse / Amenities' },
        ].map((op) => (
          <button
            type="button"
            key={op.id}
            onClick={() => setTipoBloque(op.id as TipoBloque)}
            className={'p-2.5 rounded-xl border text-xs font-bold text-left ' + (tipoBloque === op.id ? 'bg-blue-50 border-blue-600 text-blue-800' : 'bg-slate-50 border-slate-200 text-slate-700')}
          >
            {idioma === 'es' ? op.es : op.en}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">
            {idioma === 'es' ? 'Nombre (Ej. Edificio A / Fase 1)' : 'Name (e.g. Bldg A / Phase 1)'}
          </label>
          <input
            type="text"
            required
            placeholder={esClubhouse ? 'Clubhouse / Amenities' : 'Edificio A'}
            value={nombreBloque}
            onChange={(e) => setNombreBloque(e.target.value)}
            className="w-full px-3 py-2.5 border border-slate-300 rounded-xl text-sm"
          />
        </div>

        {!esClubhouse && (
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              {idioma === 'es' ? 'Cantidad de Unidades' : 'Number of Units'}
            </label>
            <input
              type="number"
              min={1}
              required
              value={cantidadUnidades}
              onChange={(e) => handleCambiarUnidades(Number(e.target.value))}
              className="w-full px-3 py-2.5 border border-slate-300 rounded-xl text-sm font-bold"
            />
          </div>
        )}
      </div>

      <div className="space-y-2.5">
        <p className="text-xs font-bold text-slate-700">
          {idioma === 'es'
            ? 'Ingresa el precio por unidad o el total del edificio (se calculan en vivo):'
            : 'Enter per-unit price or building total (auto-calculated):'}
        </p>

        <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
          <label className="flex items-center gap-2 text-sm font-bold cursor-pointer">
            <input type="checkbox" checked={aplicaRough} onChange={(e) => setAplicaRough(e.target.checked)} className="w-4 h-4" />
            ROUGH (Vents, Ductos, Cobre)
          </label>
          {renderInputsPrecio(aplicaRough, precioRoughUnit, precioRoughTotal, setPrecioRoughUnit, setPrecioRoughTotal)}
        </div>

        <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
          <label className="flex items-center gap-2 text-sm font-bold cursor-pointer">
            <input type="checkbox" checked={aplicaHangSet} onChange={(e) => setAplicaHangSet(e.target.checked)} className="w-4 h-4" />
            HANG AHU / SET CU
          </label>
          {renderInputsPrecio(aplicaHangSet, precioHangUnit, precioHangTotal, setPrecioHangUnit, setPrecioHangTotal)}
        </div>

        <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
          <label className="flex items-center gap-2 text-sm font-bold cursor-pointer">
            <input type="checkbox" checked={aplicaTrim} onChange={(e) => setAplicaTrim(e.target.checked)} className="w-4 h-4" />
            TRIM (Grilles, Wallcaps, Louvers)
          </label>
          {renderInputsPrecio(aplicaTrim, precioTrimUnit, precioTrimTotal, setPrecioTrimUnit, setPrecioTrimTotal)}
        </div>
      </div>

      <div className="flex gap-2 pt-2">
        <button type="button" onClick={onCancelar} className="flex-1 py-2.5 rounded-xl border border-slate-300 text-sm font-bold text-slate-700">
          {idioma === 'es' ? 'Cancelar' : 'Cancel'}
        </button>
<button type="submit" className="flex-1 py-2.5 rounded-xl bg-emerald-600 text-white text-sm font-bold hover:bg-emerald-700">{idioma === 'es' ? 'Guardar Bloque' : 'Save Block'}</button>
      </div>
    </form>
  );
}
