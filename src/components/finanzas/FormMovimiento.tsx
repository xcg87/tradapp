'use client';

import React, { useState, useEffect } from 'react';
import { AlertCircle } from 'lucide-react';
import { MovimientoFinanciero, TipoMovimiento } from '@/lib/finanzas/tiposFinanzas';
import { CamposIngreso } from './CamposIngreso';
import { SubirFotoFactura } from './SubirFotoFactura';
import { SelectorPagoCrew } from './SelectorPagoCrew';

interface Props {
  idioma: 'es' | 'en';
  orgId: string | null;
  modoLocal: boolean;
  tipoInicial: TipoMovimiento;
  saldoPendientePorCobrar: number;
  movimientoAEditar: MovimientoFinanciero | null;
  usuarioActual: string;
  guardando: boolean;
  errorGuardado: string;
  onGuardar: (mov: Omit<MovimientoFinanciero, 'id'>, idEdicion?: string) => Promise<boolean>;
  onCancelar: () => void;
}

const CATEGORIAS_GASTO = [
  { id: 'Pago Crew', labelEs: 'Pago Crew', labelEn: 'Crew Pay' },
  { id: 'Gasolina', labelEs: 'Gasolina', labelEn: 'Gas / Fuel' },
  { id: 'Comida', labelEs: 'Comida', labelEn: 'Food / Meals' },
  { id: 'Estadia', labelEs: 'Estadia', labelEn: 'Lodging' },
  { id: 'Herramientas', labelEs: 'Herramientas', labelEn: 'Tools' },
  { id: 'Extra', labelEs: 'Extra', labelEn: 'Extra' },
];

export function FormMovimiento({
  idioma,
  orgId,
  modoLocal,
  tipoInicial,
  saldoPendientePorCobrar,
  movimientoAEditar,
  usuarioActual,
  guardando,
  errorGuardado,
  onGuardar,
  onCancelar,
}: Props) {
  const [tipo, setTipo] = useState<TipoMovimiento>(movimientoAEditar?.tipo || tipoInicial);
  const [tipoPago, setTipoPago] = useState<'PAGO_TOTAL' | 'PAGO_PARCIAL'>(
    (movimientoAEditar?.subtipo as 'PAGO_TOTAL' | 'PAGO_PARCIAL') || 'PAGO_PARCIAL'
  );
  const [metodoPago, setMetodoPago] = useState<'CHEQUE' | 'TRANSFERENCIA'>(
    (movimientoAEditar?.metodo_pago as 'CHEQUE' | 'TRANSFERENCIA') || 'CHEQUE'
  );
  const [numeroRef, setNumeroRef] = useState<string>(movimientoAEditar?.numero_referencia || '');
  const [aplicaRetencion, setAplicaRetencion] = useState<boolean>(
    (movimientoAEditar?.retencion_porcentaje || 0) > 0
  );
  const [porcentajeRetencion, setPorcentajeRetencion] = useState<string>(
    movimientoAEditar?.retencion_porcentaje ? String(movimientoAEditar.retencion_porcentaje) : '10'
  );
  const [categoriaGasto, setCategoriaGasto] = useState<string>(
    movimientoAEditar?.tipo === 'EGRESO' ? movimientoAEditar.subtipo : 'Pago Crew'
  );
  const [montoBruto, setMontoBruto] = useState<string>(
    movimientoAEditar
      ? String(Number(movimientoAEditar.monto) + Number(movimientoAEditar.monto_retenido || 0))
      : ''
  );
  const [concepto, setConcepto] = useState<string>(movimientoAEditar?.concepto || '');
  const [fecha, setFecha] = useState<string>(
    movimientoAEditar?.fecha || new Date().toISOString().split('T')[0]
  );

  useEffect(() => {
    if (!movimientoAEditar && tipo === 'INGRESO' && tipoPago === 'PAGO_TOTAL') {
      setMontoBruto(saldoPendientePorCobrar > 0 ? String(saldoPendientePorCobrar) : '');
    }
  }, [tipoPago, tipo, saldoPendientePorCobrar, movimientoAEditar]);

  const brutoNum = Number(montoBruto || 0);
  const pctNum = tipo === 'INGRESO' && aplicaRetencion ? Number(porcentajeRetencion || 0) : 0;
  const montoRetenidoCalc = Number(((brutoNum * pctNum) / 100).toFixed(2));
  const montoNetoCalc = Number((brutoNum - montoRetenidoCalc).toFixed(2));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (brutoNum <= 0) return;

    const msg =
      tipo === 'INGRESO'
        ? '¿Confirmas el ingreso de $' + montoNetoCalc.toLocaleString() + ' netos?'
        : tipo === 'EGRESO'
        ? '¿Confirmas el gasto (' + (concepto || categoriaGasto) + ') por $' + brutoNum.toLocaleString() + '?'
        : '¿Confirmas descontar $' + brutoNum.toLocaleString() + ' de retenciones por Back-charge?';

    if (!window.confirm(msg)) return;

    let leyendaEdicion = movimientoAEditar?.historial_edicion || '';
    if (movimientoAEditar) {
      const nota = 'Modificado por ' + usuarioActual + ' - ' + new Date().toLocaleString();
      leyendaEdicion = leyendaEdicion ? leyendaEdicion + ' | ' + nota : nota;
    }

    const conceptoFinal =
      concepto.trim() ||
      (tipo === 'INGRESO'
        ? tipoPago === 'PAGO_TOTAL' ? 'Pago Total Obra' : 'Pago Parcial Obra'
        : tipo === 'EGRESO' ? 'Gasto ' + categoriaGasto : 'Back-charge');

    const exito = await onGuardar(
      {
        tipo,
        subtipo: tipo === 'INGRESO' ? tipoPago : tipo === 'EGRESO' ? categoriaGasto : 'BACK_CHARGE',
        metodo_pago: tipo === 'INGRESO' ? metodoPago : undefined,
        numero_referencia: tipo === 'INGRESO' && numeroRef.trim() ? numeroRef.trim() : undefined,
        retencion_porcentaje: tipo === 'INGRESO' ? pctNum : 0,
        monto_retenido: tipo === 'INGRESO' ? montoRetenidoCalc : 0,
        concepto: conceptoFinal,
        monto: tipo === 'INGRESO' ? montoNetoCalc : brutoNum,
        fecha,
        historial_edicion: leyendaEdicion || undefined,
      },
      movimientoAEditar?.id
    );

    if (exito && !movimientoAEditar) {
      setMontoBruto('');
      if (categoriaGasto !== 'Pago Crew') setConcepto('');
      setNumeroRef('');
    }
  };

  return (
    <form onSubmit={handleSubmit} className="bg-white p-5 rounded-2xl border-2 border-slate-900 shadow-lg space-y-4">
      <h3 className="font-extrabold text-base text-slate-900">
        {movimientoAEditar ? 'Editar Movimiento' : 'Nuevo Registro Financiero'}
      </h3>

      {errorGuardado && (
        <div className="bg-red-50 border border-red-200 text-red-700 p-3 rounded-xl text-xs flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{errorGuardado}</span>
        </div>
      )}

      {!movimientoAEditar && (
        <div className="grid grid-cols-3 gap-2">
          <button type="button" onClick={() => setTipo('INGRESO')} className={'py-2.5 px-2 rounded-xl text-xs font-extrabold border ' + (tipo === 'INGRESO' ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-slate-50 text-slate-700 border-slate-200')}>
            + Cobro Obra
          </button>
          <button type="button" onClick={() => setTipo('EGRESO')} className={'py-2.5 px-2 rounded-xl text-xs font-extrabold border ' + (tipo === 'EGRESO' ? 'bg-red-600 text-white border-red-600' : 'bg-slate-50 text-slate-700 border-slate-200')}>
            - Gasto Crew
          </button>
          <button type="button" onClick={() => setTipo('BACK_CHARGE')} className={'py-2.5 px-2 rounded-xl text-xs font-extrabold border ' + (tipo === 'BACK_CHARGE' ? 'bg-amber-600 text-white border-amber-600' : 'bg-slate-50 text-slate-700 border-slate-200')}>
            - Back-charge
          </button>
        </div>
      )}

      {tipo === 'INGRESO' && (
        <CamposIngreso
          idioma={idioma}
          tipoPago={tipoPago}
          setTipoPago={setTipoPago}
          metodoPago={metodoPago}
          setMetodoPago={setMetodoPago}
          numeroRef={numeroRef}
          setNumeroRef={setNumeroRef}
          aplicaRetencion={aplicaRetencion}
          setAplicaRetencion={setAplicaRetencion}
          porcentajeRetencion={porcentajeRetencion}
          setPorcentajeRetencion={setPorcentajeRetencion}
        />
      )}

      {tipo === 'EGRESO' && (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-1.5">
            {CATEGORIAS_GASTO.map((cat) => (
              <button
                type="button"
                key={cat.id}
                onClick={() => {
                  setCategoriaGasto(cat.id);
                  if (cat.id !== 'Pago Crew') setConcepto('');
                }}
                className={'px-3 py-2 rounded-xl text-xs font-extrabold border ' + (categoriaGasto === cat.id ? 'bg-red-600 text-white border-red-600' : 'bg-slate-100 text-slate-800 border-slate-200')}
              >
                {idioma === 'es' ? cat.labelEs : cat.labelEn}
              </button>
            ))}
          </div>

          {categoriaGasto === 'Pago Crew' ? (
            <SelectorPagoCrew
              idioma={idioma}
              orgId={orgId}
              modoLocal={modoLocal}
              onSeleccionarPago={(autoTexto) => setConcepto(autoTexto)}
            />
          ) : (
            <SubirFotoFactura
              idioma={idioma}
              categoriaGasto={categoriaGasto}
              conceptoActual={concepto}
              onDetectado={(total, nota) => {
                setMontoBruto(String(total));
                if (nota) setConcepto(nota);
              }}
            />
          )}
        </div>
      )}

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">
            {tipo === 'INGRESO' ? 'Monto Bruto ($)' : 'Valor Total ($)'}
          </label>
          <input type="number" step="0.01" min="0.01" required placeholder="0.00" value={montoBruto} onChange={(e) => setMontoBruto(e.target.value)} className="w-full px-3 py-2.5 border border-slate-300 rounded-xl text-base font-extrabold" />
        </div>
        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">Fecha</label>
          <input type="date" required value={fecha} onChange={(e) => setFecha(e.target.value)} className="w-full px-3 py-2.5 border border-slate-300 rounded-xl text-sm" />
        </div>
      </div>

      {tipo === 'INGRESO' && brutoNum > 0 && aplicaRetencion && (
        <div className="bg-amber-50 border border-amber-200 p-3 rounded-xl flex justify-between text-xs">
          <span>Retenido ({pctNum}%): <strong>${montoRetenidoCalc.toLocaleString()}</strong></span>
          <span>Neto Recibido: <strong>${montoNetoCalc.toLocaleString()}</strong></span>
        </div>
      )}

      {!(tipo === 'EGRESO' && categoriaGasto === 'Pago Crew') && (<div><label className="block text-xs font-bold text-slate-700 mb-1">{tipo === 'BACK_CHARGE' ? 'Motivo del Back-charge (Obligatorio)' : 'Nota (Opcional)'}</label><input type="text" required={tipo === 'BACK_CHARGE'} placeholder={tipo === 'BACK_CHARGE' ? 'Ej. Reparacion fuga Edificio A' : 'Nota corta...'} value={concepto} onChange={(e) => setConcepto(e.target.value)} className="w-full px-3 py-2.5 border border-slate-300 rounded-xl text-sm" /></div>)}
      <div className="flex gap-2 pt-1">
        <button type="button" onClick={onCancelar} className="flex-1 py-3 rounded-xl border border-slate-300 text-sm font-bold text-slate-700">{idioma === 'es' ? 'Cancelar' : 'Cancel'}</button>
        <button type="submit" disabled={guardando} className="flex-1 py-3 rounded-xl bg-slate-900 text-white text-sm font-extrabold">{guardando ? '...' : idioma === 'es' ? 'Confirmar y Guardar' : 'Confirm & Save'}</button>
      </div>
    </form>
  );
}
