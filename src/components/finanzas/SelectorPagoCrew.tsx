'use client';

import React, { useEffect, useState } from 'react';
import { Users, UserPlus, X } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';

export type ModalidadPagoCrew = 'DIA' | 'SEMANA' | 'HORA';

export interface IntegranteCrew {
  id: string;
  nombre: string;
  modalidad_pago: ModalidadPagoCrew;
}

interface Props {
  idioma: 'es' | 'en';
  orgId: string | null;
  modoLocal: boolean;
  onSeleccionarPago: (conceptoAuto: string) => void;
}

export function SelectorPagoCrew({ idioma, orgId, modoLocal, onSeleccionarPago }: Props) {
  const supabase = createClient();
  const [integrantes, setIntegrantes] = useState<IntegranteCrew[]>([]);
  const [seleccionadoId, setSeleccionadoId] = useState<string>('');
  const [modalidad, setModalidad] = useState<ModalidadPagoCrew>('DIA');

  const [agregando, setAgregando] = useState<boolean>(false);
  const [nuevoNombre, setNuevoNombre] = useState<string>('');
  const [nuevaModalidad, setNuevaModalidad] = useState<ModalidadPagoCrew>('DIA');

  useEffect(() => {
    cargarIntegrantes();
  }, [orgId, modoLocal]);

  const cargarIntegrantes = async () => {
    if (modoLocal || !orgId) {
      const guardados = localStorage.getItem('tradapp_crew');
      if (guardados) {
        let lista: IntegranteCrew[] = []; try { const d = JSON.parse(guardados); if (Array.isArray(d)) lista = d; } catch {}
        setIntegrantes(lista);
        if (lista.length > 0 && !seleccionadoId) {
          elegirIntegrante(lista[0], lista[0].modalidad_pago);
        }
      } else {
        setAgregando(true);
      }
      return;
    }

    const { data } = await supabase
      .from('integrantes_crew')
      .select('id, nombre, modalidad_pago')
      .eq('organizacion_id', orgId)
      .eq('activo', true)
      .order('created_at', { ascending: true });

    if (data && data.length > 0) {
      const lista = data as IntegranteCrew[];
      setIntegrantes(lista);
      elegirIntegrante(lista[0], lista[0].modalidad_pago);
    } else {
      setAgregando(true);
    }
  };

  const labelModalidad = (mod: ModalidadPagoCrew) => {
    if (mod === 'DIA') return idioma === 'es' ? 'Por Dia' : 'Per Day';
    if (mod === 'SEMANA') return idioma === 'es' ? 'Semanal' : 'Weekly';
    return idioma === 'es' ? 'Por Hora' : 'Hourly';
  };

  const elegirIntegrante = (persona: IntegranteCrew, mod: ModalidadPagoCrew) => {
    setSeleccionadoId(persona.id);
    setModalidad(mod);
    onSeleccionarPago('Pago Crew: ' + persona.nombre + ' (' + labelModalidad(mod) + ')');
  };

  const cambiarModalidad = (mod: ModalidadPagoCrew) => {
    setModalidad(mod);
    const persona = integrantes.find((i) => i.id === seleccionadoId);
    if (persona) {
      onSeleccionarPago('Pago Crew: ' + persona.nombre + ' (' + labelModalidad(mod) + ')');
    }
  };

  const handleAgregarIntegrante = async () => {
    const nombreLimpio = nuevoNombre.trim();
    if (!nombreLimpio) return;

    const nuevo: IntegranteCrew = {
      id: 'crew-' + Date.now(),
      nombre: nombreLimpio,
      modalidad_pago: nuevaModalidad,
    };

    if (modoLocal || !orgId) {
      const lista = [...integrantes, nuevo];
      setIntegrantes(lista);
      localStorage.setItem('tradapp_crew', JSON.stringify(lista));
      elegirIntegrante(nuevo, nuevaModalidad);
    } else {
      const { data } = await supabase
        .from('integrantes_crew')
        .insert({
          organizacion_id: orgId,
          nombre: nombreLimpio,
          modalidad_pago: nuevaModalidad,
        })
        .select('id, nombre, modalidad_pago')
        .single();

      if (data) {
        const creado = data as IntegranteCrew;
        setIntegrantes([...integrantes, creado]);
        elegirIntegrante(creado, creado.modalidad_pago);
      }
    }

    setNuevoNombre('');
    setAgregando(false);
  };

  const handleQuitarIntegrante = async (id: string) => {
    const filtrados = integrantes.filter((i) => i.id !== id);
    setIntegrantes(filtrados);
    if (modoLocal || id.startsWith('crew-')) {
      localStorage.setItem('tradapp_crew', JSON.stringify(filtrados));
      return;
    }
    await supabase.from('integrantes_crew').update({ activo: false }).eq('id', id);
  };

  return (
    <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
          <Users className="w-4 h-4 text-blue-600" />
          {idioma === 'es'
            ? 'Integrantes del Crew (' + integrantes.length + ')'
            : 'Crew Members (' + integrantes.length + ')'}
        </span>

        <button
          type="button"
          onClick={() => setAgregando(!agregando)}
          className="text-xs font-bold text-blue-600 flex items-center gap-1 hover:underline"
        >
          <UserPlus className="w-3.5 h-3.5" />
          {idioma === 'es' ? '+ Integrante' : '+ Member'}
        </button>
      </div>

      {agregando && (
        <div className="bg-white p-3 rounded-xl border border-blue-200 space-y-2">
          <input
            type="text"
            placeholder={idioma === 'es' ? 'Nombre del integrante (Ej. Carlos)' : 'Member name (e.g. Carlos)'}
            value={nuevoNombre}
            onChange={(e) => setNuevoNombre(e.target.value)}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-semibold"
          />
          <div className="flex items-center justify-between gap-2">
            <select
              value={nuevaModalidad}
              onChange={(e) => setNuevaModalidad(e.target.value as ModalidadPagoCrew)}
              className="px-2.5 py-2 border border-slate-300 rounded-lg text-xs font-bold bg-white"
            >
              <option value="DIA">{idioma === 'es' ? 'Pago Por Dia' : 'Daily Pay'}</option>
              <option value="SEMANA">{idioma === 'es' ? 'Pago Semanal' : 'Weekly Pay'}</option>
              <option value="HORA">{idioma === 'es' ? 'Pago Por Hora' : 'Hourly Pay'}</option>
            </select>
            <button
              type="button"
              onClick={handleAgregarIntegrante}
              className="px-4 py-2 rounded-lg bg-blue-600 text-white text-xs font-bold"
            >
              {idioma === 'es' ? 'Guardar' : 'Save'}
            </button>
          </div>
        </div>
      )}

      {integrantes.length > 0 && (
        <>
          {/* 1. Elegir Integrante por Nombre */}
          <div className="flex flex-wrap gap-1.5">
            {integrantes.map((persona) => {
              const activo = persona.id === seleccionadoId;
              return (
                <div key={persona.id} className="flex items-center">
                  <button
                    type="button"
                    onClick={() => elegirIntegrante(persona, persona.modalidad_pago)}
                    className={
                      'px-3 py-2 rounded-l-xl text-xs font-extrabold border transition ' +
                      (activo
                        ? 'bg-blue-600 text-white border-blue-600'
                        : 'bg-white text-slate-800 border-slate-300')
                    }
                  >
                    {persona.nombre}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleQuitarIntegrante(persona.id)}
                    className="px-1.5 py-2 rounded-r-xl border border-l-0 border-slate-300 bg-slate-100 text-slate-400 hover:text-red-600"
                    title="Quitar"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>

          {/* 2. Elegir Modalidad de este pago: Por Dia / Semanal / Por Hora */}
          <div className="grid grid-cols-3 gap-1.5 pt-1">
            {(['DIA', 'SEMANA', 'HORA'] as const).map((mod) => (
              <button
                type="button"
                key={mod}
                onClick={() => cambiarModalidad(mod)}
                className={
                  'py-2 rounded-lg text-xs font-bold border transition ' +
                  (modalidad === mod
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-700 border-slate-300')
                }
              >
                {labelModalidad(mod)}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
