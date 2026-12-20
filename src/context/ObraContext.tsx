'use client';

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { createClient } from '@/lib/supabase/client';

export interface Obra {
  id: string;
  organizacion_id: string;
  nombre: string;
  contratista?: string;
  direccion?: string;
  activa?: boolean;
  created_at?: string;
}

interface ObraContextType {
  obras: Obra[];
  obraActiva: Obra | null;
  cargandoObras: boolean;
  seleccionarObra: (obraId: string) => void;
  crearObra: (datos: { nombre: string; contratista?: string; direccion?: string }) => Promise<Obra | null>;
  recargarObras: () => Promise<void>;
}

const ObraContext = createContext<ObraContextType | undefined>(undefined);

export function ObraProvider({ children }: { children: React.ReactNode }) {
  const supabase = createClient();
  const [obras, setObras] = useState<Obra[]>([]);
  const [obraActivaId, setObraActivaId] = useState<string | null>(null);
  const [cargandoObras, setCargandoObras] = useState(true);

  const recargarObras = useCallback(async () => {
    setCargandoObras(true);
    try {
      const { data, error } = await supabase
        .from('proyectos')
        .select('*')
        .order('created_at', { ascending: true });

      if (!error && data && data.length > 0) {
        setObras(data);
        const guardada = typeof window !== 'undefined'
          ? localStorage.getItem('tradapp_obra_activa_id')
          : null;
        const existe = data.find((o) => o.id === guardada);
        const elegida = existe ? existe.id : data[0].id;
        setObraActivaId(elegida);
        if (typeof window !== 'undefined') {
          localStorage.setItem('tradapp_obra_activa_id', elegida);
        }
      } else {
        setObras([]);
        setObraActivaId(null);
      }
    } catch (err) {
      console.error('Error cargando obras:', err);
    } finally {
      setCargandoObras(false);
    }
  }, [supabase]);

  useEffect(() => {
    recargarObras();
  }, [recargarObras]);

  const seleccionarObra = (obraId: string) => {
    setObraActivaId(obraId);
    if (typeof window !== 'undefined') {
      localStorage.setItem('tradapp_obra_activa_id', obraId);
    }
  };

  const crearObra = async (datos: { nombre: string; contratista?: string; direccion?: string }): Promise<Obra | null> => {
    try {
      let orgId = obras[0]?.organizacion_id;
      if (!orgId) {
        const { data: orgs } = await supabase.from('organizaciones').select('id').limit(1);
        orgId = orgs?.[0]?.id;
      }
      if (!orgId) {
        const { data: nuevaOrg } = await supabase
          .from('organizaciones')
          .insert({ nombre: 'Crew Principal', tipo: 'CUADRILLA' })
          .select('id')
          .single();
        orgId = nuevaOrg?.id;
      }

      const { data, error } = await supabase
        .from('proyectos')
        .insert({
          organizacion_id: orgId,
          nombre: datos.nombre.trim(),
          contratista: datos.contratista?.trim() || '',
          direccion: datos.direccion?.trim() || '',
          activa: true,
        })
        .select('*')
        .single();

      if (error || !data) {
        console.error('Error creando obra:', error);
        return null;
      }

      setObras((prev) => [...prev, data]);
      seleccionarObra(data.id);
      return data;
    } catch (err) {
      console.error('Error en crearObra:', err);
      return null;
    }
  };

  const obraActiva = obras.find((o) => o.id === obraActivaId) || obras[0] || null;

  return (
    <ObraContext.Provider
      value={{
        obras,
        obraActiva,
        cargandoObras,
        seleccionarObra,
        crearObra,
        recargarObras,
      }}
    >
      {children}
    </ObraContext.Provider>
  );
}

export function useObra() {
  const ctx = useContext(ObraContext);
  if (!ctx) {
    throw new Error('useObra debe usarse dentro de un ObraProvider');
  }
  return ctx;
}
