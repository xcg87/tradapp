'use client';

import React, { useState } from 'react';
import { Camera, Loader2, CheckCircle2, AlertCircle } from 'lucide-react';
import { comprimirFotoRecibo } from '@/lib/finanzas/comprimirImagen';

interface Props {
  idioma: 'es' | 'en';
  categoriaGasto: string;
  conceptoActual: string;
  onDetectado: (total: number, comercio?: string) => void;
}

export function SubirFotoFactura({ idioma, categoriaGasto, conceptoActual, onDetectado }: Props) {
  const [leyendo, setLeyendo] = useState(false);
  const [alerta, setAlerta] = useState<{ tipo: 'ok' | 'error'; texto: string } | null>(null);

  const handleArchivo = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setLeyendo(true);
    setAlerta(null);

    try {
      const imagenBase64 = await comprimirFotoRecibo(file);
      const res = await fetch('/api/finanzas/leer-recibo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imagenBase64 }),
      });

      const raw = await res.text(); const data = raw ? JSON.parse(raw) : {};

      if (data.legible && data.total !== null && Number(data.total) > 0) {
        const valor = Number(data.total);
        const nota = data.comercio && !conceptoActual.trim() ? categoriaGasto + ' - ' + data.comercio : undefined;
        onDetectado(valor, nota);
        setAlerta({
          tipo: 'ok',
          texto:
            idioma === 'es'
              ? 'Factura leida: $' + valor.toLocaleString() + ' ingresado en Monto.'
              : 'Receipt read: $' + valor.toLocaleString() + ' entered in Amount.',
        });
      } else {
        setAlerta({
          tipo: 'error',
          texto:
            idioma === 'es'
              ? 'No se pudo leer el total de la factura. Ingresa el valor manualmente en Monto.'
              : 'Could not read receipt total. Please enter the amount manually.',
        });
      }
    } catch {
      setAlerta({
        tipo: 'error',
        texto:
          idioma === 'es'
            ? 'Error leyendo foto. Por favor ingresa el valor manualmente en Monto.'
            : 'Error reading photo. Please enter the amount manually.',
      });
    } finally {
      setLeyendo(false);
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-2">
      <label className="w-full py-2.5 px-4 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 hover:bg-slate-100 text-slate-800 font-bold text-xs flex items-center justify-center gap-2 cursor-pointer transition">
        {leyendo ? (
          <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
        ) : (
          <Camera className="w-4 h-4 text-blue-600" />
        )}
        <span>
          {leyendo
            ? idioma === 'es' ? 'Analizando factura con IA...' : 'Scanning receipt...'
            : idioma === 'es' ? 'Subir / Tomar Foto de Factura' : 'Upload / Take Receipt Photo'}
        </span>
        <input
          type="file"
          accept="image/*"
          capture="environment"
          onChange={handleArchivo}
          disabled={leyendo}
          className="hidden"
        />
      </label>

      {alerta && (
        <div
          className={
            'p-2.5 rounded-xl text-xs flex items-start gap-2 border ' +
            (alerta.tipo === 'ok'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-amber-50 border-amber-300 text-amber-900 font-medium')
          }
        >
          {alerta.tipo === 'ok' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
          ) : (
            <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          )}
          <span>{alerta.texto}</span>
        </div>
      )}
    </div>
  );
}
