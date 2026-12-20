'use client';

import React, { useState } from 'react';
import { ShieldCheck, Loader2 } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';

interface Props {
  idioma: 'es' | 'en';
  onSesionIniciada: () => void;
  onModoLocal: () => void;
}

export function AuthOrganizacion({ idioma, onSesionIniciada, onModoLocal }: Props) {
  const supabase = createClient();
  const [esRegistro, setEsRegistro] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [nombreOrg, setNombreOrg] = useState('');
  const [tipoOrg, setTipoOrg] = useState<'CUADRILLA' | 'COMPANIA_HVAC'>('CUADRILLA');
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setCargando(true);
    setError('');

    try {
      if (esRegistro) {
        const { data: authData, error: signUpError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
        });
        if (signUpError) throw signUpError;

        const userId = authData.user?.id;
        if (userId) {
          const { data: orgData, error: orgError } = await supabase
            .from('organizaciones')
            .insert({
              nombre: nombreOrg.trim() || 'Mi Cuadrilla HVAC',
              tipo: tipoOrg,
            })
            .select('id')
            .single();

          if (orgError) throw orgError;

          if (orgData?.id) {
            const { error: perfilError } = await supabase.from('perfiles').insert({
              id: userId,
              organizacion_id: orgData.id,
              rol: 'ADMIN',
              idioma_preferido: idioma,
            });
            if (perfilError) throw perfilError;
          }
        }
        onSesionIniciada();
      } else {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (signInError) throw signInError;
        onSesionIniciada();
      }
    } catch (err: any) {
      setError(err.message || 'Error de autenticacion');
    } finally {
      setCargando(false);
    }
  };

  return (
    <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
      <div className="flex items-center gap-2 text-slate-900">
        <ShieldCheck className="w-5 h-5 text-blue-600" />
        <h2 className="font-extrabold text-base">
          {esRegistro
            ? idioma === 'es' ? 'Registrar Cuadrilla / Empresa' : 'Register Crew / Company'
            : idioma === 'es' ? 'Iniciar Sesion en Tradapp' : 'Sign In to Tradapp'}
        </h2>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 p-3 rounded-xl text-xs">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-3">
        {esRegistro && (
          <>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {idioma === 'es' ? 'Nombre de Cuadrilla o Empresa HVAC' : 'Crew or HVAC Company Name'}
              </label>
              <input
                type="text"
                required
                placeholder="Ej. Suarez HVAC Crew"
                value={nombreOrg}
                onChange={(e) => setNombreOrg(e.target.value)}
                className="w-full px-3 py-2.5 border border-slate-300 rounded-xl text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setTipoOrg('CUADRILLA')}
                className={'py-2 rounded-xl text-xs font-bold border ' + (tipoOrg === 'CUADRILLA' ? 'bg-blue-600 text-white border-blue-600' : 'bg-slate-50 text-slate-700 border-slate-300')}
              >
                {idioma === 'es' ? 'Cuadrilla (Crew)' : 'HVAC Crew'}
              </button>
              <button
                type="button"
                onClick={() => setTipoOrg('COMPANIA_HVAC')}
                className={'py-2 rounded-xl text-xs font-bold border ' + (tipoOrg === 'COMPANIA_HVAC' ? 'bg-blue-600 text-white border-blue-600' : 'bg-slate-50 text-slate-700 border-slate-300')}
              >
                {idioma === 'es' ? 'Compania HVAC' : 'HVAC Company'}
              </button>
            </div>
          </>
        )}

        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">Email</label>
          <input
            type="email"
            required
            placeholder="crew@ejemplo.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full px-3 py-2.5 border border-slate-300 rounded-xl text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">
            {idioma === 'es' ? 'Contrasena' : 'Password'}
          </label>
          <input
            type="password"
            required
            minLength={6}
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full px-3 py-2.5 border border-slate-300 rounded-xl text-sm"
          />
        </div>

        <button
          type="submit"
          disabled={cargando}
          className="w-full py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-extrabold text-sm flex items-center justify-center gap-2"
        >
          {cargando && <Loader2 className="w-4 h-4 animate-spin" />}
          {esRegistro
            ? idioma === 'es' ? 'Crear Cuenta y Entrar' : 'Create Account'
            : idioma === 'es' ? 'Entrar a mi Obra' : 'Sign In'}
        </button>
      </form>

      <div className="pt-2 border-t border-slate-100 flex flex-col gap-2 text-center">
        <button
          type="button"
          onClick={() => {
            setEsRegistro(!esRegistro);
            setError('');
          }}
          className="text-xs font-bold text-blue-600 hover:underline"
        >
          {esRegistro
            ? idioma === 'es' ? '¿Ya tienes cuenta? Inicia sesion' : 'Already have an account? Sign in'
            : idioma === 'es' ? '¿Primera vez? Registra tu cuadrilla o empresa' : 'First time? Register your crew'}
        </button>

        <button
          type="button"
          onClick={onModoLocal}
          className="text-xs text-slate-500 hover:text-slate-800 underline"
        >
          {idioma === 'es' ? 'Continuar en Modo Prueba Local (sin cuenta)' : 'Continue in Local Demo Mode'}
        </button>
      </div>
    </div>
  );
}
