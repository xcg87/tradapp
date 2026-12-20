export type TipoBloque = 'EDIFICIO' | 'FASE_EDIFICIO' | 'UNICA' | 'CLUBHOUSE';

export interface BloqueObra {
  id: string;
  proyecto_id: string;
  nombre: string;
  tipo_bloque: TipoBloque;
  cantidad_unidades: number;
  aplica_rough: boolean;
  precio_rough: number;
  aplica_hang_set: boolean;
  precio_hang_set: number;
  aplica_trim: boolean;
  precio_trim: number;
  completadas_rough: number;
  completadas_hang_set: number;
  completadas_trim: number;
}

export interface TrabajoExtra {
  id: string;
  proyecto_id: string;
  bloque_id: string | null;
  descripcion: string;
  monto: number;
  completado: boolean;
}

export function calcularTotalesObra(bloques: BloqueObra[], extras: TrabajoExtra[]) {
  let totalContratado = 0;
  let totalGanado = 0;

  for (const b of bloques) {
    const multiplicadorTotal = b.tipo_bloque === 'CLUBHOUSE' ? 1 : b.cantidad_unidades;

    if (b.aplica_rough) {
      totalContratado += multiplicadorTotal * Number(b.precio_rough || 0);
      totalGanado += Number(b.completadas_rough || 0) * Number(b.precio_rough || 0);
    }
    if (b.aplica_hang_set) {
      totalContratado += multiplicadorTotal * Number(b.precio_hang_set || 0);
      totalGanado += Number(b.completadas_hang_set || 0) * Number(b.precio_hang_set || 0);
    }
    if (b.aplica_trim) {
      totalContratado += multiplicadorTotal * Number(b.precio_trim || 0);
      totalGanado += Number(b.completadas_trim || 0) * Number(b.precio_trim || 0);
    }
  }

  for (const ex of extras) {
    const val = Number(ex.monto || 0);
    totalContratado += val;
    if (ex.completado) {
      totalGanado += val;
    }
  }

  return { totalContratado, totalGanado };
}
