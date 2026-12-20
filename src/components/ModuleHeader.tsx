'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { SelectorObra } from '@/components/SelectorObra';
import { ArrowLeft, LayoutDashboard, FileText, DollarSign, Wrench } from 'lucide-react';

interface ModuleHeaderProps {
  titleEs: string;
  titleEn: string;
  lang?: 'es' | 'en';
}

export default function ModuleHeader({ titleEs, titleEn, lang = 'es' }: ModuleHeaderProps) {
  const pathname = usePathname();

  const navItems = [
    {
      href: '/',
      labelEs: 'Dashboard',
      labelEn: 'Dashboard',
      icon: LayoutDashboard,
    },
    {
      href: '/contratos',
      labelEs: 'Contratos',
      labelEn: 'Contracts',
      icon: FileText,
    },
    {
      href: '/unidades',
      labelEs: 'Unidades',
      labelEn: 'Units',
      icon: Wrench,
    },
    {
      href: '/finanzas',
      labelEs: 'Finanzas',
      labelEn: 'Finances',
      icon: DollarSign,
    },
  ];

  return (
    <header className="sticky top-0 z-30 bg-white border-b border-slate-200 px-4 py-3 shadow-sm">
      <div className="max-w-6xl mx-auto flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        
        {/* Botón volver al Dashboard + Título del Módulo */}
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Dashboard</span>
          </Link>
          
          <h1 className="text-lg font-bold text-slate-900 truncate">
            {lang === 'es' ? titleEs : titleEn}
          </h1>
        </div>

        <SelectorObra lang={lang} />
        {/* Accesos rápidos a las opciones principales */}
        <nav className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = item.href === '/' 
              ? pathname === '/' 
              : pathname?.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                  isActive
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{lang === 'es' ? item.labelEs : item.labelEn}</span>
              </Link>
            );
          })}
        </nav>

      </div>
    </header>
  );
}
