'use client';
import ModuleHeader from '@/components/ModuleHeader';

import React, { useEffect, useState } from 'react';
import { DollarSign, Building2 } from 'lucide-react';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import { BloqueObra, TrabajoExtra, calcularTotalesObra } from '@/lib/unidades/tiposUnidades';
import { MovimientoFinanciero, TipoMovimiento } from '@/lib/finanzas/tiposFinanzas';
import { exportarReporteFinanzasExcel } from '@/lib/finanzas/exportarFinanzasExcel';
import { PanelBalances, FiltroBalance } from '@/components/finanzas/PanelBalances';
import { FormMovimiento } from '@/components/finanzas/FormMovimiento';
import { ListaMovimientos } from '@/components/finanzas/ListaMovimientos';
import { useObra } from '@/context/ObraContext';

export default function FinanzasPage() {
  const supabase = createClient();
  const [idioma, setIdioma] = useState<'es' | 'en'>('es');
  const [modoLocal, setModoLocal] = useState<boolean>(false);
  const [orgId, setOrgId] = useState<string | null>(null);
  const { obraActiva } = useObra();
  const proyectoId = obraActiva?.id || null;
  const [usuarioActual, setUsuarioActual] = useState<string>('Usuario Crew');

  const [bloques, setBloques] = useState<BloqueObra[]>([]);
  const [extras, setExtras] = useState<TrabajoExtra[]>([]);
  const [movimientos, setMovimientos] = useState<MovimientoFinanciero[]>([]);
  const [filtroActivo, setFiltroActivo] = useState<FiltroBalance>('TODOS');

  const [mostrarForm, setMostrarForm] = useState<boolean>(false);
  const [tipoFormInicial, setTipoFormInicial] = useState<TipoMovimiento>('INGRESO');
  const [movimientoAEditar, setMovimientoAEditar] = useState<MovimientoFinanciero | null>(null);
  const [guardando, setGuardando] = useState<boolean>(false);
  const [errorGuardado, setErrorGuardado] = useState<string>('');

  useEffect(() => {
    setBloques([]);
    setExtras([]);
    setMovimientos([]);
    cargarTodo();
  }, [proyectoId]);

  const cargarTodo = async () => {
    const { data: userData } = await supabase.auth.getUser();

    if (!userData?.user) {
      setModoLocal(true);
      const k = proyectoId || 'default';
      const bLocal = localStorage.getItem('tradapp_bloques_' + k) || (k === 'default' ? localStorage.getItem('tradapp_bloques') : null);
      const eLocal = localStorage.getItem('tradapp_extras_' + k) || (k === 'default' ? localStorage.getItem('tradapp_extras') : null);
      const mLocal = localStorage.getItem('tradapp_movimientos_' + k) || (k === 'default' ? localStorage.getItem('tradapp_movimientos') : null);
      try { setBloques(bLocal ? JSON.parse(bLocal) : []); } catch { setBloques([]); }
      try { setExtras(eLocal ? JSON.parse(eLocal) : []); } catch { setExtras([]); }
      try { setMovimientos(mLocal ? JSON.parse(mLocal) : []); } catch { setMovimientos([]); }
      return;
    }

    setUsuarioActual(userData.user.email || 'Usuario Crew');

    const { data: perfil } = await supabase
      .from('perfiles')
      .select('organizacion_id')
      .eq('id', userData.user.id)
      .single();

    const oid = perfil?.organizacion_id || null;
    setOrgId(oid);

    const pid = proyectoId;

    if (pid) {
      const { data: bData } = await supabase.from('bloques_obra').select('*').eq('proyecto_id', pid);
      const { data: eData } = await supabase.from('trabajos_extras').select('*').eq('proyecto_id', pid);
      if (bData) setBloques(bData as BloqueObra[]);
      if (eData) setExtras(eData as TrabajoExtra[]);
    }

    if (oid && pid) {
      const { data: mData } = await supabase
        .from('movimientos_financieros')
        .select('*')
        .eq('organizacion_id', oid)
        .eq('proyecto_id', pid)
        .order('fecha', { ascending: false });
      setMovimientos((mData as MovimientoFinanciero[]) || []);
    } else {
      setMovimientos([]);
    }
  };

  const handleGuardarMovimiento = async (
    datos: Omit<MovimientoFinanciero, 'id'>,
    idEdicion?: string
  ): Promise<boolean> => {
    setGuardando(true);
    setErrorGuardado('');

    if (modoLocal || !orgId) {
      const lista = idEdicion
        ? movimientos.map((m) => (m.id === idEdicion ? { ...datos, id: idEdicion } : m))
        : [{ ...datos, id: 'mov-' + Date.now() }, ...movimientos];
      setMovimientos(lista);
      localStorage.setItem('tradapp_movimientos_' + (proyectoId || 'default'), JSON.stringify(lista));
      setGuardando(false);
      setMostrarForm(false);
      setMovimientoAEditar(null);
      return true;
    }

    if (idEdicion) {
      const { data, error } = await supabase
        .from('movimientos_financieros')
        .update(datos)
        .eq('id', idEdicion)
        .select('*')
        .single();

      setGuardando(false);
      if (error) {
        setErrorGuardado('Error al editar (datos conservados): ' + error.message);
        return false;
      }
      if (data) {
        setMovimientos(movimientos.map((m) => (m.id === idEdicion ? (data as MovimientoFinanciero) : m)));
      }
    } else {
      const { data, error } = await supabase
        .from('movimientos_financieros')
        .insert({ ...datos, organizacion_id: orgId, proyecto_id: proyectoId })
        .select('*')
        .single();

      setGuardando(false);
      if (error) {
        setErrorGuardado('Error al guardar (datos conservados): ' + error.message);
        return false;
      }
      if (data) {
        setMovimientos([data as MovimientoFinanciero, ...movimientos]);
      }
    }

    setMostrarForm(false);
    setMovimientoAEditar(null);
    return true;
  };

  const handleEliminar = async (id: string) => {
    if (!window.confirm(idioma === 'es' ? '¿Eliminar este registro?' : 'Delete this entry?')) return;
    const filtrados = movimientos.filter((m) => m.id !== id);
    setMovimientos(filtrados);
    if (modoLocal || id.startsWith('mov-')) {
      localStorage.setItem('tradapp_movimientos_' + (proyectoId || 'default'), JSON.stringify(filtrados));
      return;
    }
    await supabase.from('movimientos_financieros').delete().eq('id', id);
  };

  const abrirNuevo = (tipo: TipoMovimiento) => {
    setMovimientoAEditar(null);
    setTipoFormInicial(tipo);
    setErrorGuardado('');
    setMostrarForm(true);
  };

  const abrirEditar = (mov: MovimientoFinanciero) => {
    setMovimientoAEditar(mov);
    setTipoFormInicial(mov.tipo);
    setErrorGuardado('');
    setMostrarForm(true);
  };

  // Calculos completos de Finanzas
  const { totalContratado: valorTotalObra, totalGanado: totalGanadoAvance } = calcularTotalesObra(
    bloques,
    extras
  );

  const pagosNetosRecibidos = movimientos
    .filter((m) => m.tipo === 'INGRESO')
    .reduce((acc, m) => acc + Number(m.monto || 0), 0);

  const retencionesBrutas = movimientos
    .filter((m) => m.tipo === 'INGRESO')
    .reduce((acc, m) => acc + Number(m.monto_retenido || 0), 0);

  const totalBackCharges = movimientos
    .filter((m) => m.tipo === 'BACK_CHARGE')
    .reduce((acc, m) => acc + Number(m.monto || 0), 0);

  const retencionNetaPorLiberar = Math.max(0, retencionesBrutas - totalBackCharges);

  const totalGastos = movimientos
    .filter((m) => m.tipo === 'EGRESO')
    .reduce((acc, m) => acc + Number(m.monto || 0), 0);

  const pendientePorCobrarObraTotal = Math.max(
    0,
    valorTotalObra - pagosNetosRecibidos - retencionesBrutas
  );

  const pendientePorCobrarAvance = Math.max(
    0,
    totalGanadoAvance - pagosNetosRecibidos - retencionesBrutas
  );

  const pagosMenosCostos = pagosNetosRecibidos - totalGastos;

  const movimientosFiltrados = movimientos.filter((m) => {
    if (filtroActivo === 'INGRESO') return m.tipo === 'INGRESO';
    if (filtroActivo === 'EGRESO') return m.tipo === 'EGRESO';
    if (filtroActivo === 'RETENCION') {
      return (m.tipo === 'INGRESO' && Number(m.monto_retenido || 0) > 0) || m.tipo === 'BACK_CHARGE';
    }
    return true;
  });

  const handleExportarReporte = () => {
    exportarReporteFinanzasExcel(
      {
        valorTotalObra,
        totalGanadoAvance,
        pagosNetosRecibidos,
        pendientePorCobrarObraTotal,
        pendientePorCobrarAvance,
        totalGastos,
        retencionesBrutas,
        totalBackCharges,
        retencionNetaPorLiberar,
        pagosMenosCostos,
      },
      movimientos
    );
  };

  return (
    <>
      <ModuleHeader titleEs="Finanzas" titleEn="Finances" lang={idioma} />
      <div className="min-h-screen bg-slate-50 p-4 md:p-6 text-slate-900 pb-24">
      <div className="max-w-3xl mx-auto space-y-5">
        <div className="flex items-center justify-between bg-white p-4 rounded-2xl shadow-sm border border-slate-200">
          <div>
            <h1 className="text-xl font-extrabold flex items-center gap-2">
              <DollarSign className="w-5 h-5 text-emerald-600" />
              {obraActiva?.nombre || (idioma === 'es' ? 'Tradapp - Finanzas' : 'Tradapp - Finances')}
            </h1>
            <p className="text-xs text-slate-500">
              {idioma === 'es'
                ? 'Obra vs Cobros, Pendientes, Gastos y Retenciones'
                : 'Project vs Payments, Pending Due, Expenses & Holdbacks'}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/unidades"
              className="px-3 py-1.5 rounded-lg bg-blue-50 text-blue-700 text-xs font-bold flex items-center gap-1"
            >
              <Building2 className="w-3.5 h-3.5" />
              {idioma === 'es' ? 'Unidades' : 'Units'}
            </Link>
            <button
              onClick={() => setIdioma('es')}
              className={'px-2.5 py-1 rounded-lg text-xs font-bold ' + (idioma === 'es' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700')}
            >
              ES
            </button>
            <button
              onClick={() => setIdioma('en')}
              className={'px-2.5 py-1 rounded-lg text-xs font-bold ' + (idioma === 'en' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700')}
            >
              EN
            </button>
          </div>
        </div>

        <PanelBalances
          idioma={idioma}
          valorTotalObra={valorTotalObra}
          totalGanadoAvance={totalGanadoAvance}
          pagosNetosRecibidos={pagosNetosRecibidos}
          pendientePorCobrarObraTotal={pendientePorCobrarObraTotal}
pendientePorCobrarAvance={pendientePorCobrarAvance}
totalGastos={totalGastos}
retencionNetaPorLiberar={retencionNetaPorLiberar}
totalBackCharges={totalBackCharges}
pagosMenosCostos={pagosMenosCostos}
filtroActivo={filtroActivo}
onSeleccionarFiltro={setFiltroActivo}
onAbrirNuevo={abrirNuevo}
onExportarReporte={handleExportarReporte}
/>
{mostrarForm && (
<FormMovimiento idioma={idioma} orgId={orgId} modoLocal={modoLocal}
tipoInicial={tipoFormInicial}
saldoPendientePorCobrar={pendientePorCobrarObraTotal}
movimientoAEditar={movimientoAEditar}
usuarioActual={usuarioActual}
guardando={guardando}
errorGuardado={errorGuardado}
onGuardar={handleGuardarMovimiento}
onCancelar={() => {
setMostrarForm(false);
setMovimientoAEditar(null);
}}
/>
)}
{filtroActivo !== 'PENDIENTE' && (<ListaMovimientos idioma={idioma} movimientos={movimientosFiltrados} onEditar={abrirEditar} onEliminar={handleEliminar} />)}
      </div>
    </div>
    </>
  );
}

