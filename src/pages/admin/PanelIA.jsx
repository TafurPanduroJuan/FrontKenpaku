import React, { useState } from 'react';
import {
  Sliders,
  Sparkles,
  ShieldCheck,
  Inbox,
  Activity,
  AlertTriangle,
  Bot
} from 'lucide-react';
import { Toast } from '../../components/ui/Toast';
import { ResumenTab } from '../../components/admin/ia/ResumenTab';
import { ProbadorTab } from '../../components/admin/ia/ProbadorTab';
import { ReservadosTab } from '../../components/admin/ia/ReservadosTab';
import { ColaRevisionTab } from '../../components/admin/ia/ColaRevisionTab';
import { RegistroTab } from '../../components/admin/ia/RegistroTab';

const TABS = [
  { id: 'resumen', label: 'Resumen', icon: Sliders },
  { id: 'probador', label: 'Probador', icon: Sparkles },
  { id: 'reservados', label: 'Mensajes reservados', icon: ShieldCheck },
  { id: 'cola', label: 'Cola de revisión', icon: Inbox },
  { id: 'registro', label: 'Registro', icon: Activity },
];

export function PanelIA() {
  const isMockMode = import.meta.env.VITE_USE_MOCKS === 'true';
  const [activeTab, setActiveTab] = useState('resumen');
  const [toastState, setToastState] = useState({
    isVisible: false,
    message: '',
    type: 'success',
  });

  const showToast = (message, type = 'success') => {
    setToastState({
      isVisible: true,
      message,
      type,
    });
  };

  const hideToast = () => {
    setToastState((prev) => ({ ...prev, isVisible: false }));
  };

  // En modo mock está terminantemente prohibido inventar métricas
  if (isMockMode) {
    return (
      <div className="space-y-6 animate-fade-in max-w-4xl mx-auto py-12 px-4">
        <div className="bg-white rounded-2xl border border-amber-200 p-8 shadow-sm text-center space-y-4">
          <div className="w-16 h-16 rounded-full bg-amber-50 border border-amber-200 flex items-center justify-center mx-auto text-amber-600">
            <AlertTriangle className="w-8 h-8" />
          </div>
          <div className="space-y-2">
            <h2 className="text-xl font-bold font-display text-navy-900">
              El Panel IA requiere el backend real
            </h2>
            <p className="text-sm text-steel-600 max-w-lg mx-auto leading-relaxed">
              Las métricas, evaluación del modelo supervisado y la cola de revisión no admiten datos simulados. Para utilizar este panel, desactiva el modo mock en la configuración o conecta el entorno con el servidor de producción.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in pb-12">
      {/* Cabecera del Panel IA */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-brand-50 text-brand-600 border border-brand-100">
              <Bot className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl font-bold font-display text-navy-900">
                Panel IA
              </h1>
              <p className="text-xs sm:text-sm text-steel-500 mt-0.5">
                Supervisión, prueba interactiva y control de calidad del modelo de intención
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Navegación por pestañas */}
      <div className="border-b border-steel-200">
        <nav className="flex space-x-2 sm:space-x-4 overflow-x-auto no-scrollbar py-1" aria-label="Pestañas del Panel IA">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 py-2.5 px-3.5 rounded-lg text-xs sm:text-sm font-semibold transition-all whitespace-nowrap ${
                  isActive
                    ? 'bg-navy-900 text-white shadow-sm'
                    : 'text-steel-600 hover:text-navy-900 hover:bg-steel-100'
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-steel-400'}`} />
                {tab.label}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Contenido de la pestaña activa */}
      <div className="pt-2">
        {activeTab === 'resumen' && <ResumenTab showToast={showToast} />}
        {activeTab === 'probador' && <ProbadorTab />}
        {activeTab === 'reservados' && <ReservadosTab />}
        {activeTab === 'cola' && <ColaRevisionTab showToast={showToast} />}
        {activeTab === 'registro' && <RegistroTab />}
      </div>

      {/* Notificaciones globales tipo Toast */}
      <Toast
        message={toastState.message}
        type={toastState.type}
        isVisible={toastState.isVisible}
        onClose={hideToast}
      />
    </div>
  );
}
