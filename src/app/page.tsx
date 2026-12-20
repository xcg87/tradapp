'use client';
import { SelectorObra } from '@/components/SelectorObra';
import { useObra } from '@/context/ObraContext';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Building2, DollarSign, FileText, LogOut, ArrowRight, Wrench } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { BloqueObra, TrabajoExtra, calcularTotalesObra } from '@/lib/unidades/tiposUnidades';
import { AuthOrganizacion } from '@/components/inicio/AuthOrganizacion';

export default function HomePage() {
  const supabase = createClient();
  const { obraActiva } = useObra();
  const [idioma, setIdioma] = useState<'es' | 'en'>('es');
  const [usuarioEmail, setUsuarioEmail] = useState<string | null>(null);
  const [nombreOrg, setNombreOrg] = useState<string>('');
  const [modoLocal, setModoLocal] = useState<boolean>(false);
  const [cargando, setCargando] = useState<boolean>(true);

  const [valorTotalObra, setValorTotalObra] = useState<number>(0);
  const [totalGanado, setTotalGanado] = useState<number>(0);

  useEffect(() => {
    setValorTotalObra(0);
    setTotalGanado(0);
    verificarSesion();
  }, [obraActiva?.id]);

  const verificarSesion = async () => {
    setCargando(true);
    const { data: userData } = await supabase.auth.getUser();

    if (userData?.user) {
      setUsuarioEmail(userData.user.email || 'Usuario');
      setModoLocal(false);

      const { data: perfil } = await supabase
        .from('perfiles')
        .select('organizacion_id, organizaciones(nombre)')
        .eq('id', userData.user.id)
        .single();

      const orgInfo: any = perfil?.organizaciones;
      if (orgInfo?.nombre) setNombreOrg(orgInfo.nombre);

      const pid = obraActiva?.id;
      if (pid) {
        const { data: bData } = await supabase.from('bloques_obra').select('*').eq('proyecto_id', pid);
        const { data: eData } = await supabase.from('trabajos_extras').select('*').eq('proyecto_id', pid);
        const tot = calcularTotalesObra((bData as BloqueObra[]) || [], (eData as TrabajoExtra[]) || []);
        setValorTotalObra(tot.totalContratado);
        setTotalGanado(tot.totalGanado);
      } else {
        setValorTotalObra(0);
        setTotalGanado(0);
      }
    } else {
      cargarResumenLocal();
    }
    setCargando(false);
  };

  const cargarResumenLocal = () => {
    const k = obraActiva?.id || 'default';
    const bLocal = localStorage.getItem('tradapp_bloques_' + k) || (k === 'default' ? localStorage.getItem('tradapp_bloques') : null);
    const eLocal = localStorage.getItem('tradapp_extras_' + k) || (k === 'default' ? localStorage.getItem('tradapp_extras') : null);
    const safeParse = (v: string | null) => {
      if (!v || !v.trim()) return [];
      try { const d = JSON.parse(v); return Array.isArray(d) ? d : []; } catch { return []; }
    };
    const tot = calcularTotalesObra(safeParse(bLocal), safeParse(eLocal));
    setValorTotalObra(tot.totalContratado);
    setTotalGanado(tot.totalGanado);
  };

  const cerrarSesion = async () => {
    await supabase.auth.signOut();
    setUsuarioEmail(null);
    setNombreOrg('');
    setModoLocal(false);
  };

  const autenticadoOPrueba = Boolean(usuarioEmail) || modoLocal;

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-8 text-slate-900">
      <div className="max-w-xl mx-auto space-y-6">
        {/* Cabecera Tradapp */}
        <div className="flex items-center justify-between bg-slate-900 text-white p-5 rounded-2xl shadow-md">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-blue-600">
              <Wrench className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight">Tradapp</h1>
              <p className="text-xs text-slate-400">
                {nombreOrg || (idioma === 'es' ? 'Control HVAC en Obra' : 'HVAC Field Operations')}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setIdioma('es')}
              className={'px-2.5 py-1 rounded-lg text-xs font-bold ' + (idioma === 'es' ? 'bg-blue-600 text-white' : 'bg-slate-800 text-slate-300')}
            >
              ES
            </button>
            <button
              onClick={() => setIdioma('en')}
              className={'px-2.5 py-1 rounded-lg text-xs font-bold ' + (idioma === 'en' ? 'bg-blue-600 text-white' : 'bg-slate-800 text-slate-300')}
            >
              EN
            </button>
            {usuarioEmail && (
              <button
                onClick={cerrarSesion}
                className="p-2 rounded-lg bg-slate-800 text-slate-300 hover:text-white"
                title={idioma === 'es' ? 'Cerrar sesion' : 'Sign out'}
              >
                <LogOut className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {!cargando && !autenticadoOPrueba ? (
          <AuthOrganizacion
            idioma={idioma}
            onSesionIniciada={verificarSesion}
            onModoLocal={() => {
              setModoLocal(true);
              cargarResumenLocal();
            }}
          />
        ) : (
          <div className="space-y-4">
            <div className="bg-white p-3.5 rounded-2xl border-2 border-blue-100 shadow-sm">
              <SelectorObra lang={idioma} fullWidth />
            </div>

            {/* Tarjeta 1: Units Manager */}
            <Link
              href="/unidades"
              className="block bg-white p-5 rounded-2xl border-2 border-slate-200 hover:border-blue-600 shadow-sm transition group"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3.5">
                  <div className="p-3 rounded-xl bg-blue-50 text-blue-600">
                    <Building2 className="w-6 h-6" />
                  </div>
                  <div>
                    <h2 className="text-lg font-extrabold text-slate-900">Units Manager</h2>
                    <p className="text-xs text-slate-500">
                      {idioma === 'es'
                        ? 'Edificios, Fases (ROUGH, HANG/SET, TRIM), Clubhouse y Extras'
                        : 'Buildings, Phases (ROUGH, HANG/SET, TRIM), Clubhouse & Extras'}
                    </p>
                  </div>
                </div>
                <ArrowRight className="w-5 h-5 text-slate-400 group-hover:text-blue-600" />
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 flex justify-between text-xs">
                <span className="text-slate-500">
                  {idioma === 'es' ? 'Valor total obra: ' : 'Total project: '}
                  <strong className="text-slate-900">${valorTotalObra.toLocaleString()}</strong>
                </span>
                <span className="text-emerald-700 font-bold">
                  {idioma === 'es' ? 'Avance: ' : 'Earned: '}${totalGanado.toLocaleString()}
                </span>
              </div>
            </Link>

            {/* Tarjeta 2: Finanzas */}
            <Link
              href="/finanzas"
              className="block bg-white p-5 rounded-2xl border-2 border-slate-200 hover:border-emerald-600 shadow-sm transition group"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3.5">
                  <div className="p-3 rounded-xl bg-emerald-50 text-emerald-600">
                    <DollarSign className="w-6 h-6" />
                  </div>
                  <div>
                    <h2 className="text-lg font-extrabold text-slate-900">
                      {idioma === 'es' ? 'Finanzas de Obra' : 'Job Finances'}
                    </h2>
                    <p className="text-xs text-slate-500">
                      {idioma === 'es'
                        ? 'Cobros, Retenciones, Back-charges, Pago Crew y Foto Facturas'
                        : 'Payments, Holdbacks, Back-charges, Crew Pay & Receipt Scan'}
                    </p>
                  </div>
                </div>
                <ArrowRight className="w-5 h-5 text-slate-400 group-hover:text-emerald-600" />
              </div>
            </Link>

            {/* Tarjeta 3: Auditoria de Contratos PDF (Aislada) */}
            <Link
              href="/contratos"
              className="block bg-white p-5 rounded-2xl border-2 border-slate-200 hover:border-amber-500 shadow-sm transition group"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3.5">
                  <div className="p-3 rounded-xl bg-amber-50 text-amber-600">
                    <FileText className="w-6 h-6" />
                  </div>
                  <div>
                    <h2 className="text-lg font-extrabold text-slate-900">
                      {idioma === 'es' ? 'Auditoria de Contratos PDF' : 'PDF Contract Audit'}
                    </h2>
                    <p className="text-xs text-slate-500">
                      {idioma === 'es'
                        ? 'Modulo aislado: lee PDF completo y exporta Excel/Sheets (3 pestanas)'
                        : 'Isolated module: reads full PDF and exports 3-tab Excel/Sheets'}
                    </p>
                  </div>
                </div>
                <ArrowRight className="w-5 h-5 text-slate-400 group-hover:text-amber-600" />
              </div>
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
