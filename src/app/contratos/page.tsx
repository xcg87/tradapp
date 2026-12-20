'use client';
import ModuleHeader from '@/components/ModuleHeader';

import React, { useState, useEffect } from 'react';
import { useObra } from '@/context/ObraContext';
import { FileText, CheckCircle2, AlertTriangle, FileSpreadsheet, Loader2 } from 'lucide-react';
import { convertirPdfAImagenes } from '@/lib/contratos/pdfToImages';
import { ActividadContrato } from '@/lib/contratos/promptContrato';
import { exportarReporteContratoExcel } from '@/lib/contratos/exportarExcel';
import { TarjetaActividad } from '@/components/contratos/TarjetaActividad';

export default function ContratosPage() {
  const { obraActiva } = useObra();
  const obraKey = obraActiva?.id || 'default';
  const [idioma, setIdioma] = useState<'es' | 'en'>('es');
  const [archivoNombre, setArchivoNombre] = useState<string>('');
  const [cargando, setCargando] = useState<boolean>(false);
  const [progreso, setProgreso] = useState<string>('');
  const [error, setError] = useState<string>('');
  const [actividades, setActividades] = useState<ActividadContrato[]>([]);
  const [totalContratoTexto, setTotalContratoTexto] = useState<number | null>(null);
  const [paginasLeidas, setPaginasLeidas] = useState<number>(0);

  useEffect(() => {
    try {
      const raw = localStorage.getItem('tradapp_contrato_' + obraKey);
      if (raw) {
        const saved = JSON.parse(raw);
        setArchivoNombre(saved.archivoNombre || '');
        setActividades(Array.isArray(saved.actividades) ? saved.actividades : []);
        setTotalContratoTexto(saved.totalContratoTexto ?? null);
        setPaginasLeidas(saved.paginasLeidas || 0);
      } else {
        setArchivoNombre('');
        setActividades([]);
        setTotalContratoTexto(null);
        setPaginasLeidas(0);
      }
    } catch {
      setActividades([]);
    }
  }, [obraKey]);

  const handleSubirPdf = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const hoy = new Date().toISOString().slice(0, 10);
    const usoKey = 'tradapp_beta_scans_' + hoy;
    const usadosHoy = Number(localStorage.getItem(usoKey) || '0');
    if (usadosHoy >= 3) {
      setError(idioma === 'es'
        ? 'Limite de Beta alcanzado: maximo 3 contratos analizados por dia para proteger la cuota gratuita de IA.'
        : 'Beta limit reached: maximum 3 contract scans per day to protect free AI quota.');
      return;
    }

    setArchivoNombre(file.name);
    setCargando(true);
    setError('');
    setActividades([]);
    setTotalContratoTexto(null);
    setPaginasLeidas(0);

    try {
      const paginas = await convertirPdfAImagenes(file, (actual, total) => {
        setProgreso(idioma === 'es' ? 'Preparando pagina ' + actual + ' de ' + total + '...' : 'Preparing page ' + actual + ' of ' + total + '...');
      });

      if (paginas.length > 15) {
        throw new Error(idioma === 'es'
          ? `Este PDF tiene ${paginas.length} paginas. En la version Beta el maximo es 15 paginas por archivo.`
          : `This PDF has ${paginas.length} pages. Beta version supports up to 15 pages per file.`);
      }
      setPaginasLeidas(paginas.length);
      const tamanoLote = 1;
      let acumuladas: ActividadContrato[] = [];
      let totalDetectado: number | null = null;

      for (let i = 0; i < paginas.length; i += tamanoLote) {
        const lote = paginas.slice(i, i + tamanoLote);
        const inicio = lote[0].pagina;
        const fin = lote[lote.length - 1].pagina;
        setProgreso(idioma === 'es' ? 'Analizando paginas ' + inicio + ' a ' + fin + ' de ' + paginas.length + ' con IA...' : 'Analyzing pages ' + inicio + ' to ' + fin + ' of ' + paginas.length + ' with AI...');

        const res = await fetch('/api/contratos/analizar-lote', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ paginas: lote }),
        });

        const rawText = await res.text();
        let data;
        try {
          data = JSON.parse(rawText);
        } catch {
          throw new Error(idioma === 'es' ? 'Tiempo agotado en servidor al leer la pagina ' + inicio + '. Intenta de nuevo.' : 'Server timeout reading page ' + inicio + '. Please try again.');
        }
        if (!res.ok) throw new Error(data.error || 'Error analizando paginas');
        if (data.total_contrato_detectado !== null && data.total_contrato_detectado !== undefined) totalDetectado = Number(data.total_contrato_detectado);

        if (Array.isArray(data.actividades)) {
          const nuevas = data.actividades.map((item: ActividadContrato, idx: number) => ({
            ...item,
            id: item.pagina + '-' + i + '-' + idx + '-' + Date.now(),
            confirmadaPorUsuario: false,
          }));
          acumuladas = [...acumuladas, ...nuevas];
          setActividades([...acumuladas]);
        }
      }

      setTotalContratoTexto(totalDetectado);
      setProgreso('');
    } catch (err: any) {
      setError(err.message || 'Ocurrio un error al leer el contrato');
    } finally {
      setCargando(false);
    }
  };

  const guardarCambiosActividades = (lista: ActividadContrato[]) => {
    try {
      const raw = localStorage.getItem('tradapp_contrato_' + obraKey);
      const prev = raw ? JSON.parse(raw) : {};
      localStorage.setItem('tradapp_contrato_' + obraKey, JSON.stringify({ ...prev, actividades: lista }));
    } catch {}
  };
  const toggleConfirmar = (id: string) => setActividades((prev) => {
    const next = prev.map((act) => (act.id === id ? { ...act, confirmadaPorUsuario: !act.confirmadaPorUsuario } : act));
    guardarCambiosActividades(next);
    return next;
  });
  const confirmarTodas = () => setActividades((prev) => prev.map((act) => (act.categoria === 'CONFIRMADA' ? { ...act, confirmadaPorUsuario: true } : act)));

  const listaConfirmadas = actividades.filter((a) => a.categoria === 'CONFIRMADA');
  const listaDudas = actividades.filter((a) => a.categoria === 'DUDA');
  const totalConfirmadasPorUsuario = listaConfirmadas.filter((a) => a.confirmadaPorUsuario).length;

  return (
    <>
      <ModuleHeader titleEs="Auditoria de Contratos" titleEn="Contract Audit" lang={idioma} />
      <div className="min-h-screen bg-slate-50 p-4 md:p-8 text-slate-900">
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-xl shadow-sm border border-slate-200">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
              <FileText className="w-6 h-6 text-blue-600" />
              {idioma === 'es' ? 'Tradapp - Auditoria de Contratos PDF' : 'Tradapp - PDF Contract Audit'}
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              {idioma === 'es' ? 'Modulo aislado: genera reporte en Sheets/Excel (3 pestanas) sin afectar ingresos ni egresos.' : 'Isolated module: exports a 3-tab Sheets/Excel report without touching income or expenses.'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={() => setIdioma('es')} className={'px-3 py-1.5 rounded-lg text-sm font-medium ' + (idioma === 'es' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700')}>Espanol</button>
            <button onClick={() => setIdioma('en')} className={'px-3 py-1.5 rounded-lg text-sm font-medium ' + (idioma === 'en' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700')}>English</button>
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
          <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-300 rounded-xl p-8 cursor-pointer hover:border-blue-500 hover:bg-blue-50/40 transition">
            <FileText className="w-10 h-10 text-blue-600 mb-2" />
            <span className="font-semibold text-slate-800">
              {idioma === 'es' ? 'Seleccionar Contrato PDF Completo' : 'Select Full PDF Contract'}
            </span>
            <input type="file" accept="application/pdf" onChange={handleSubirPdf} disabled={cargando} className="hidden" />
          </label>
          {cargando && (
            <div className="mt-4 flex items-center gap-3 text-blue-700 bg-blue-50 p-4 rounded-lg border border-blue-200">
              <Loader2 className="w-5 h-5 animate-spin shrink-0" />
              <span className="text-sm font-medium">{progreso}</span>
            </div>
          )}
          {error && (
            <div className="mt-4 text-sm text-red-700 bg-red-50 p-4 rounded-lg border border-red-200">{error}</div>
          )}
        </div>

        {actividades.length > 0 && (
          <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="text-sm text-slate-600">
                <strong>{paginasLeidas}</strong> {idioma === 'es' ? 'paginas leidas | ' : 'pages read | '}
                <strong className="text-emerald-700">{listaConfirmadas.length}</strong> {idioma === 'es' ? 'explicitas | ' : 'explicit | '}
                <strong className="text-amber-700">{listaDudas.length}</strong> {idioma === 'es' ? 'dudas (Pestana 2)' : 'doubts (Tab 2)'}
              </div>
              {paginasLeidas > 0 && totalContratoTexto !== null && (
                <div className="text-sm font-semibold text-slate-800">
                  {idioma === 'es' ? 'Total contrato: $' : 'Contract total: $'}{totalContratoTexto.toLocaleString()}
                </div>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <button onClick={confirmarTodas} className="px-4 py-2.5 rounded-lg border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-100">
                {idioma === 'es' ? 'Confirmar todas' : 'Confirm all'}
              </button>
              <button onClick={() => exportarReporteContratoExcel(archivoNombre || 'Contrato', actividades, totalContratoTexto)} disabled={totalConfirmadasPorUsuario === 0 && listaDudas.length === 0} className="flex items-center gap-2 px-5 py-2.5 rounded-lg bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 disabled:opacity-50">
                <FileSpreadsheet className="w-4 h-4" />
                {idioma === 'es' ? 'Generar Excel/Sheets (3 Pestanas)' : 'Export Excel/Sheets (3 Tabs)' }
              </button>
            </div>
          </div>
        )}

        {listaDudas.length > 0 && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div className="text-sm text-amber-900">
              <strong>{listaDudas.length} {idioma === 'es' ? 'Dudas o actividades sin costo detectadas: ' : 'Doubts /no-cost items detected: '}</strong>
              {idioma === 'es' ? 'Se encian a la Pestana 2 del Excel/Sheets para gestionarse aparte.' : 'Will be included in Tab 2 of the Excel/Sheets report.'}
            </div>
          </div>
        )}

        {listaConfirmadas.length > 0 && (
          <div className="space-y-4">
            <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-emerald-600" />
              {idioma === 'es' ? 'Actividades Explicitas (Tarjetas)' : 'Explicit Activities (Cards)'}
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {listaConfirmadas.map((item) => (
                <TarjetaActividad key={item.id} item={item} idioma={idioma} onToggle={toggleConfirmar} />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
    </>
  );
}

