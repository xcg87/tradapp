'use client';

import { useState } from 'react';
import { Building2, Plus, X, Check } from 'lucide-react';
import { useObra } from '@/context/ObraContext';

export function SelectorObra({ lang = 'es', fullWidth = false }: { lang?: 'es' | 'en'; fullWidth?: boolean }) {
  const { obras, obraActiva, cargandoObras, seleccionarObra, crearObra } = useObra();
  const [abierto, setAbierto] = useState(false);
  const [nombre, setNombre] = useState('');
  const [contratista, setContratista] = useState('');
  const [guardando, setGuardando] = useState(false);

  const handleCrear = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nombre.trim() || guardando) return;
    setGuardando(true);
    const creada = await crearObra({ nombre, contratista });
    setGuardando(false);
    if (creada) {
      setNombre('');
      setContratista('');
      setAbierto(false);
    }
  };

  return (
    <>
      <div className={`flex items-center gap-1.5 ${fullWidth ? 'w-full' : ''}`}>
        <div className={`flex items-center gap-1.5 bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 ${fullWidth ? 'flex-1' : ''}`}>
          <Building2 className="w-3.5 h-3.5 text-blue-600 shrink-0" />
          <select
            value={obraActiva?.id || ''}
            onChange={(e) => seleccionarObra(e.target.value)}
            disabled={cargandoObras || obras.length === 0}
            className={`bg-transparent text-xs sm:text-sm font-bold text-slate-800 focus:outline-none truncate ${fullWidth ? 'w-full' : 'max-w-[165px] sm:max-w-[220px]'}`}
          >
            {cargandoObras ? (
              <option value="">{lang === 'es' ? 'Cargando obras...' : 'Loading jobs...'}</option>
            ) : obras.length === 0 ? (
              <option value="">{lang === 'es' ? 'Sin obras' : 'No jobs'}</option>
            ) : (
              obras.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.nombre} {o.contratista ? `(${o.contratista})` : ''}
                </option>
              ))
            )}
          </select>
        </div>

        <button
          type="button"
          onClick={() => setAbierto(true)}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>{lang === 'es' ? 'Nueva' : 'New'}</span>
        </button>
      </div>

      {abierto && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-5 border border-slate-200 text-slate-900">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold">
                {lang === 'es' ? 'Nueva Obra / Proyecto' : 'New Job / Project'}
              </h2>
              <button type="button" onClick={() => setAbierto(false)} className="p-1 text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCrear} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {lang === 'es' ? 'Nombre de la Obra *' : 'Job Name *'}
                </label>
                <input
                  type="text"
                  required
                  placeholder={lang === 'es' ? 'Ej. Peachtree Apts 160u' : 'e.g. Peachtree Apts 160u'}
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {lang === 'es' ? 'Compañía HVAC Contratista' : 'HVAC Contractor Company'}
                </label>
                <input
                  type="text"
                  placeholder={lang === 'es' ? 'Ej. CoolAir Mechanical' : 'e.g. CoolAir Mechanical'}
                  value={contratista}
                  onChange={(e) => setContratista(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setAbierto(false)} className="px-3.5 py-2 text-xs font-medium bg-slate-100 rounded-lg">
                  {lang === 'es' ? 'Cancelar' : 'Cancel'}
                </button>
                <button type="submit" disabled={guardando || !nombre.trim()} className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-blue-600 rounded-lg disabled:opacity-50">
                  <Check className="w-4 h-4" />
                  <span>{guardando ? '...' : (lang === 'es' ? 'Guardar' : 'Save')}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
