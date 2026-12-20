'use client';
import ModuleHeader from '@/components/ModuleHeader';

import React, { useEffect, useState } from 'react';
import { Building2, Plus, Wrench, AlertCircle, ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import { BloqueObra, TrabajoExtra, calcularTotalesObra } from '@/lib/unidades/tiposUnidades';
import { FormNuevoBloque } from '@/components/unidades/FormNuevoBloque';
import { FormTrabajoExtra } from '@/components/unidades/FormTrabajoExtra';
import { ListaObra } from '@/components/unidades/ListaObra';

export default function UnidadesPage() {
  const supabase = createClient();
  const [idioma, setIdioma] = useState<'es' | 'en'>('es');
  const [proyectoId, setProyectoId] = useState<string | null>(null);
  const [modoLocal, setModoLocal] = useState<boolean>(false);
  const [bloques, setBloques] = useState<BloqueObra[]>([]);
  const [extras, setExtras] = useState<TrabajoExtra[]>([]);
  const [mostrarFormBloque, setMostrarFormBloque] = useState<boolean>(false);
  const [mostrarFormExtra, setMostrarFormExtra] = useState<boolean>(false);

  useEffect(() => {
    cargarObra();
  }, []);

  const cargarObra = async () => {
    const { data: userData } = await supabase.auth.getUser();
    if (!userData?.user) {
      setModoLocal(true);
      const bLocal = localStorage.getItem('tradapp_bloques');
      const eLocal = localStorage.getItem('tradapp_extras');
      if (bLocal) setBloques(JSON.parse(bLocal));
      if (eLocal) setExtras(JSON.parse(eLocal));
      return;
    }

    const { data: proyectos } = await supabase.from('proyectos').select('id').limit(1);
    let pid = proyectos?.[0]?.id || null;

    if (!pid) {
      const { data: perfil } = await supabase
        .from('perfiles')
        .select('organizacion_id')
        .eq('id', userData.user.id)
        .single();
      if (perfil?.organizacion_id) {
        const { data: nuevo } = await supabase
          .from('proyectos')
          .insert({ organizacion_id: perfil.organizacion_id, nombre: 'Obra HVAC Activa' })
          .select('id')
          .single();
        pid = nuevo?.id || null;
      }
    }

    setProyectoId(pid);
    if (pid) {
      const { data: bData } = await supabase
        .from('bloques_obra')
        .select('*')
        .eq('proyecto_id', pid)
        .order('created_at', { ascending: true });
      const { data: eData } = await supabase
        .from('trabajos_extras')
        .select('*')
        .eq('proyecto_id', pid)
        .order('created_at', { ascending: true });

      if (bData) setBloques(bData as BloqueObra[]);
      if (eData) setExtras(eData as TrabajoExtra[]);
    }
  };

  const guardarLocal = (nuevosBloques: BloqueObra[], nuevosExtras: TrabajoExtra[]) => {
    localStorage.setItem('tradapp_bloques', JSON.stringify(nuevosBloques));
    localStorage.setItem('tradapp_extras', JSON.stringify(nuevosExtras));
  };

  const handleAgregarBloque = async (nuevoBloque: BloqueObra) => {
    if (modoLocal || !proyectoId) {
      const lista = [...bloques, nuevoBloque];
      setBloques(lista);
      guardarLocal(lista, extras);
    } else {
      const { id, ...sinId } = nuevoBloque;
      const { data } = await supabase.from('bloques_obra').insert(sinId).select('*').single();
      if (data) setBloques([...bloques, data as BloqueObra]);
    }
    setMostrarFormBloque(false);
  };

  const handleActualizarAvance = async (
    bloqueId: string,
    campo: 'completadas_rough' | 'completadas_hang_set' | 'completadas_trim',
    nuevoValor: number
  ) => {
    const actualizados = bloques.map((b) =>
      b.id === bloqueId ? { ...b, [campo]: nuevoValor } : b
    );
    setBloques(actualizados);

    if (modoLocal || bloqueId.startsWith('blk-')) {
      guardarLocal(actualizados, extras);
      return;
    }
    await supabase.from('bloques_obra').update({ [campo]: nuevoValor }).eq('id', bloqueId);
  };

  const handleEliminarBloque = async (bloqueId: string) => {
    const filtrados = bloques.filter((b) => b.id !== bloqueId);
    setBloques(filtrados);
    if (modoLocal || bloqueId.startsWith('blk-')) {
      guardarLocal(filtrados, extras);
      return;
    }
    await supabase.from('bloques_obra').delete().eq('id', bloqueId);
  };

  const handleAgregarExtra = async (nuevoExtra: TrabajoExtra) => {
    if (modoLocal || !proyectoId) {
      const lista = [...extras, nuevoExtra];
      setExtras(lista);
      guardarLocal(bloques, lista);
    } else {
      const { id, ...sinId } = nuevoExtra;
      const { data } = await supabase.from('trabajos_extras').insert(sinId).select('*').single();
      if (data) setExtras([...extras, data as TrabajoExtra]);
    }
    setMostrarFormExtra(false);
  };

  const toggleExtraCompletado = async (extraId: string) => {
    const actualizados = extras.map((ex) =>
      ex.id === extraId ? { ...ex, completado: !ex.completado } : ex
    );
    setExtras(actualizados);

    const target = actualizados.find((ex) => ex.id === extraId);
    if (modoLocal || extraId.startsWith('ext-')) {
      guardarLocal(bloques, actualizados);
      return;
    }
    if (target) {
      await supabase
        .from('trabajos_extras')
        .update({ completado: target.completado })
        .eq('id', extraId);
    }
  };

  const eliminarExtra = async (extraId: string) => {
    const filtrados = extras.filter((ex) => ex.id !== extraId);
    setExtras(filtrados);
    if (modoLocal || extraId.startsWith('ext-')) {
      guardarLocal(bloques, filtrados);
      return;
    }
    await supabase.from('trabajos_extras').delete().eq('id', extraId);
  };

  const { totalContratado, totalGanado } = calcularTotalesObra(bloques, extras);

  return (
    <>
      <ModuleHeader titleEs="Obra y Unidades" titleEn="Units Manager" lang={idioma} />
      <div className="min-h-screen bg-slate-50 p-4 md:p-6 text-slate-900 pb-24">
      <div className="max-w-3xl mx-auto space-y-5">
        <div className="flex items-center justify-between bg-white p-4 rounded-2xl shadow-sm border border-slate-200">
          <div>
            <h1 className="text-xl font-extrabold flex items-center gap-2">
              <Building2 className="w-5 h-5 text-blue-600" />
              {idioma === 'es' ? 'Tradapp - Obra y Unidades' : 'Tradapp - Units Manager'}
            </h1>
            <p className="text-xs text-slate-500">
              {idioma === 'es'
                ? 'Base de produccion conectada a Finanzas'
                : 'Production base linked to Finances'}
            </p>
          </div>
          <div className="flex gap-1.5">
            <button
              onClick={() => setIdioma('es')}
              className={
                'px-2.5 py-1 rounded-lg text-xs font-bold ' +
                (idioma === 'es' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700')
              }
            >
              ES
            </button>
            <button
              onClick={() => setIdioma('en')}
              className={
                'px-2.5 py-1 rounded-lg text-xs font-bold ' +
                (idioma === 'en' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700')
              }
            >
              EN
            </button>
          </div>
        </div>

        {modoLocal && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 flex items-center gap-2 text-xs text-amber-900">
            <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
            <span>
              {idioma === 'es'
                ? 'Modo prueba local activo: tus avances se sincronizan automaticamente con Finanzas.'
                : 'Local test mode active: your progress syncs automatically with Finances.'}
            </span>
          </div>
        )}

        <div className="bg-slate-900 text-white p-5 rounded-2xl shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="grid grid-cols-2 gap-6">
            <div>
              <span className="text-[11px] uppercase tracking-wider text-slate-400 font-bold">
                {idioma === 'es' ? 'Total Obra Activa' : 'Total Active Scope'}
              </span>
              <p className="text-2xl font-extrabold text-white">
                
              </p>
            </div>
            <div>
              <span className="text-[11px] uppercase tracking-wider text-emerald-400 font-bold">
                {idioma === 'es' ? 'Ganado por Avance' : 'Earned from Progress'}
              </span>
              <p className="text-2xl font-extrabold text-emerald-400">
                
              </p>
            </div>
          </div>

          <Link
            href="/finanzas"
            className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center justify-center gap-1.5"
          >
            {idioma === 'es' ? 'Ir a Cobros / Finanzas' : 'Go to Finances'}
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <button
            onClick={() => {
              setMostrarFormBloque(!mostrarFormBloque);
              setMostrarFormExtra(false);
            }}
            className="py-3 px-4 rounded-xl bg-blue-600 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-sm active:scale-95"
          >
            <Plus className="w-4 h-4" />
            {idioma === 'es' ? 'Edificio / Clubhouse' : 'Building / Clubhouse'}
          </button>

          <button
            onClick={() => {
              setMostrarFormExtra(!mostrarFormExtra);
              setMostrarFormBloque(false);
            }}
            className="py-3 px-4 rounded-xl bg-slate-800 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-sm active:scale-95"
          >
            <Wrench className="w-4 h-4" />
            {idioma === 'es' ? 'Trabajo Extra' : 'Extra Work'}
          </button>
        </div>

        {mostrarFormBloque && (
<FormNuevoBloque
idioma={idioma}
proyectoId={proyectoId}
totalBloquesActuales={bloques.length}
onGuardar={handleAgregarBloque}
onCancelar={() => setMostrarFormBloque(false)}
/>
)}
{mostrarFormExtra && (
<FormTrabajoExtra
idioma={idioma}
proyectoId={proyectoId}
bloques={bloques}
onGuardar={handleAgregarExtra}
onCancelar={() => setMostrarFormExtra(false)}
/>
) }
        <ListaObra idioma={idioma} bloques={bloques} extras={extras} onActualizarAvance={handleActualizarAvance} onEliminarBloque={handleEliminarBloque} onToggleExtra={toggleExtraCompletado} onEliminarExtra={eliminarExtra} />
      </div>
    </div>
    </>
  );
}

