import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  CheckCircle2,
  AlertTriangle,
  XCircle,
  RotateCcw,
  Sliders,
  Info,
  Calendar,
  Layers,
  BarChart2,
  Table as TableIcon,
  Save,
  AlertCircle
} from 'lucide-react';
import { getModeloInfo, updateConfiguracion, getDistribucion } from '../../../api/ml';
import { Button } from '../../ui/Button';
import { Skeleton } from '../../ui/Skeleton';
import { Modal } from '../../ui/Modal';
import { INTENT_INFO } from '../../../utils/intent';

export function ResumenTab({ showToast }) {
  const queryClient = useQueryClient();
  const [diasDistribucion, setDiasDistribucion] = useState(14);
  const [mostrarTablaDistribucion, setMostrarTablaDistribucion] = useState(false);

  // Formulario de umbrales
  const [confianzaInput, setConfianzaInput] = useState('');
  const [revisionInput, setRevisionInput] = useState('');
  const [isFormDirty, setIsFormDirty] = useState(false);
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [formError, setFormError] = useState(null);

  // Consulta de información del modelo
  const {
    data: modelo,
    isLoading: isLoadingModelo,
    isError: isErrorModelo,
    error: errorModelo,
    refetch: refetchModelo,
  } = useQuery({
    queryKey: ['admin', 'ml', 'modelo'],
    queryFn: async () => {
      const data = await getModeloInfo();
      // Inicializar campos de edición si el usuario no los ha modificado
      if (!isFormDirty) {
        setConfianzaInput(
          data.umbral_confianza !== null && data.umbral_confianza !== undefined
            ? String(data.umbral_confianza)
            : ''
        );
        setRevisionInput(
          data.umbral_revision !== null && data.umbral_revision !== undefined
            ? String(data.umbral_revision)
            : '0.80'
        );
      }
      return data;
    },
    staleTime: 1000 * 60 * 5,
  });

  // Consulta de distribución
  const {
    data: distribucion,
    isLoading: isLoadingDistribucion,
    isError: isErrorDistribucion,
    error: errorDistribucion,
    refetch: refetchDistribucion,
  } = useQuery({
    queryKey: ['admin', 'ml', 'distribucion', diasDistribucion],
    queryFn: () => getDistribucion(diasDistribucion),
    staleTime: 1000 * 60 * 2,
  });

  // Mutación para actualizar umbrales
  const mutationConfig = useMutation({
    mutationFn: updateConfiguracion,
    onSuccess: (updatedData) => {
      queryClient.setQueryData(['admin', 'ml', 'modelo'], updatedData);
      setIsFormDirty(false);
      setIsConfirmOpen(false);
      setFormError(null);
      showToast('Configuración de umbrales actualizada con éxito', 'success');
    },
    onError: (err) => {
      const detail = err.response?.data?.detail || err.message || 'Error al actualizar configuración';
      setFormError(detail);
      setIsConfirmOpen(false);
      showToast(detail, 'error');
    },
  });

  const validarFormulario = () => {
    const confVal = confianzaInput === '' ? null : parseFloat(confianzaInput);
    const revVal = parseFloat(revisionInput);

    if (confVal !== null) {
      if (isNaN(confVal) || confVal < 0.30 || confVal > 0.95) {
        setFormError('El umbral de confianza debe estar entre 0.30 y 0.95 (o vacío para el valor por defecto).');
        return false;
      }
    }

    if (isNaN(revVal) || revVal < 0.50 || revVal > 0.99) {
      setFormError('El umbral de revisión debe estar entre 0.50 y 0.99.');
      return false;
    }

    const confEfectiva = confVal !== null ? confVal : (modelo?.umbral_por_defecto ?? 0.50);
    if (revVal < confEfectiva) {
      setFormError(`El umbral de revisión (${revVal}) no puede ser menor que la confianza efectiva (${confEfectiva}).`);
      return false;
    }

    setFormError(null);
    return true;
  };

  const handleGuardarClick = (e) => {
    e.preventDefault();
    if (validarFormulario()) {
      setIsConfirmOpen(true);
    }
  };

  const confirmarGuardado = () => {
    const confVal = confianzaInput === '' ? null : parseFloat(confianzaInput);
    const revVal = parseFloat(revisionInput);
    mutationConfig.mutate({
      umbral_confianza: confVal,
      umbral_revision: revVal,
    });
  };

  const restaurarPorDefecto = () => {
    if (modelo) {
      setConfianzaInput('');
      setRevisionInput(String(modelo.umbral_revision ?? '0.80'));
      setIsFormDirty(true);
      setFormError(null);
    }
  };

  if (isLoadingModelo) {
    return (
      <div className="space-y-6">
        <div className="bg-white rounded-card border border-steel-200 p-6 shadow-sm">
          <Skeleton className="w-48 h-6 mb-4" />
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-24 w-full" />
          </div>
        </div>
        <p className="text-xs text-steel-500 text-center animate-pulse">
          Cargando ficha del modelo... Si tarda, el servidor de Render puede estar despertando.
        </p>
      </div>
    );
  }

  if (isErrorModelo) {
    const isNetwork = errorModelo?.message === 'Network Error' || !errorModelo?.response;
    return (
      <div className="bg-white rounded-card border border-red-200 p-8 text-center space-y-4">
        <AlertCircle className="w-10 h-10 text-red-500 mx-auto" />
        <h3 className="text-base font-bold text-navy-900">No se pudo cargar la información del modelo</h3>
        <p className="text-xs text-steel-600 max-w-md mx-auto">
          {errorModelo?.response?.data?.detail || errorModelo?.message || 'Error de conexión con el servidor.'}
        </p>
        {isNetwork && (
          <p className="text-xs text-amber-700 bg-amber-50 p-2 rounded border border-amber-200">
            Aviso: el servidor de backend puede estar en modo reposo o iniciando.
          </p>
        )}
        <Button variant="outline" size="sm" onClick={() => refetchModelo()}>
          Reintentar
        </Button>
      </div>
    );
  }

  const estadoBadge = {
    activo: {
      label: 'Activo',
      icon: CheckCircle2,
      class: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    },
    desactivado: {
      label: 'Desactivado',
      icon: AlertTriangle,
      class: 'bg-amber-50 text-amber-800 border-amber-200',
    },
    error_carga: {
      label: 'Error de carga',
      icon: XCircle,
      class: 'bg-red-50 text-red-800 border-red-200',
    },
  }[modelo?.estado || 'activo'] || {
    label: modelo?.estado || 'Desconocido',
    icon: Info,
    class: 'bg-slate-50 text-slate-800 border-slate-200',
  };

  const EstadoIcon = estadoBadge.icon;

  // Fechas y formateos seguros
  const fechaEntrenamiento = modelo?.fecha_entrenamiento
    ? new Date(modelo.fecha_entrenamiento).toLocaleDateString('es-PE', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : 'No registrado';

  const f1Porcentaje =
    modelo?.f1_macro_prueba !== null && modelo?.f1_macro_prueba !== undefined
      ? `${(modelo.f1_macro_prueba * 100).toFixed(1)}%`
      : 'No registrado';

  const accPorcentaje =
    modelo?.accuracy_prueba !== null && modelo?.accuracy_prueba !== undefined
      ? `${(modelo.accuracy_prueba * 100).toFixed(1)}%`
      : 'No registrado';

  return (
    <div className="space-y-6">
      {/* 1. Ficha del modelo */}
      <section className="bg-white rounded-card border border-steel-200 p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-steel-100">
          <div>
            <div className="flex items-center gap-3">
              <h2 className="text-lg font-bold text-navy-900">
                {modelo?.modelo || 'Modelo de Intención'}
              </h2>
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${estadoBadge.class}`}
              >
                <EstadoIcon className="w-3.5 h-3.5 shrink-0" />
                {estadoBadge.label}
              </span>
            </div>
            <p className="text-xs text-steel-500 mt-1">
              Versión: <span className="font-mono text-navy-800">{modelo?.version || 'No registrado'}</span> · 
              Entrenado: <span className="text-navy-800">{fechaEntrenamiento}</span>
            </p>
          </div>

          <div className="text-right sm:border-l sm:border-steel-100 sm:pl-4">
            <span className="text-[11px] font-bold text-steel-500 uppercase tracking-wide block">
              Librerías principales
            </span>
            <span className="text-xs text-navy-900 font-mono">
              scikit-learn {modelo?.librerias?.sklearn || '—'} · pandas {modelo?.librerias?.pandas || '—'} · numpy {modelo?.librerias?.numpy || '—'}
            </span>
          </div>
        </div>

        {/* Advertencia destacada */}
        {modelo?.advertencia && (
          <div className="mt-4 p-3 rounded-lg bg-amber-50 border border-amber-200 flex items-start gap-2.5 text-xs text-amber-900">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <strong className="font-semibold">Nota del modelo: </strong>
              {modelo.advertencia}
            </div>
          </div>
        )}

        {/* Métricas clave en tarjetas */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-5">
          <div className="bg-steel-50/60 p-4 rounded-btn border border-steel-200">
            <span className="text-[11px] font-bold text-steel-500 uppercase tracking-wide block">
              F1-Macro (Prueba)
            </span>
            <div className="text-xl font-extrabold text-navy-900 mt-1">{f1Porcentaje}</div>
            <span className="text-[10px] text-steel-500 leading-tight block mt-1">
              Medido en la partición de prueba; no garantiza ese resultado con chats reales.
            </span>
          </div>

          <div className="bg-steel-50/60 p-4 rounded-btn border border-steel-200">
            <span className="text-[11px] font-bold text-steel-500 uppercase tracking-wide block">
              Exactitud global
            </span>
            <div className="text-xl font-extrabold text-navy-900 mt-1">{accPorcentaje}</div>
            <span className="text-[10px] text-steel-500 leading-tight block mt-1">
              Porcentaje de aciertos sobre el total de prueba.
            </span>
          </div>

          <div className="bg-steel-50/60 p-4 rounded-btn border border-steel-200">
            <span className="text-[11px] font-bold text-steel-500 uppercase tracking-wide block">
              Dataset utilizado
            </span>
            <div className="text-base font-bold text-navy-900 mt-1">
              {modelo?.filas_entrenamiento ?? '—'} ent. / {modelo?.filas_prueba ?? '—'} test
            </div>
            <span className="text-[10px] text-steel-500 leading-tight block mt-1">
              Mensajes simulados + reales del APF3.
            </span>
          </div>

          <div className="bg-steel-50/60 p-4 rounded-btn border border-steel-200">
            <span className="text-[11px] font-bold text-steel-500 uppercase tracking-wide block">
              Umbrales vigentes
            </span>
            <div className="text-base font-bold text-navy-900 mt-1">
              Conf: {(modelo?.umbral_confianza ?? 0.5).toFixed(2)} · Rev: {(modelo?.umbral_revision ?? 0.8).toFixed(2)}
            </div>
            <span className="text-[10px] text-steel-500 leading-tight block mt-1">
              Defecto meta: {(modelo?.umbral_por_defecto ?? 0.5).toFixed(2)}
            </span>
          </div>
        </div>
      </section>

      {/* 2. Formulario de umbrales */}
      <section className="bg-white rounded-card border border-steel-200 p-6 shadow-sm">
        <div className="flex items-center gap-2 mb-3">
          <Sliders className="w-5 h-5 text-brand-600" />
          <h3 className="text-base font-bold text-navy-900">Ajuste de Umbrales de Confianza</h3>
        </div>

        <p className="text-xs text-steel-600 mb-4 max-w-2xl leading-relaxed">
          Configura la sensibilidad del sistema. Por debajo del umbral de confianza, el mensaje se trata como consulta general y no genera alertas a Telegram ni WhatsApp. Los mensajes entre la confianza y el umbral de revisión se derivan a la cola para etiquetado manual.
        </p>

        {formError && (
          <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-red-500" />
            <span>{formError}</span>
          </div>
        )}

        <form onSubmit={handleGuardarClick} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 items-end">
          <div>
            <label className="block text-xs font-bold text-steel-600 uppercase tracking-wide mb-1.5">
              Umbral de Confianza (0.30 - 0.95)
            </label>
            <input
              type="number"
              step="0.01"
              min="0.30"
              max="0.95"
              placeholder={`Por defecto (${modelo?.umbral_por_defecto ?? 0.50})`}
              value={confianzaInput}
              onChange={(e) => {
                setConfianzaInput(e.target.value);
                setIsFormDirty(true);
                setFormError(null);
              }}
              className="w-full rounded-btn border border-steel-200 bg-white p-2.5 text-sm text-navy-900 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 outline-none"
            />
            <span className="text-[10px] text-steel-500 mt-1 block">
              Dejar vacío para usar el valor sugerido por el modelo ({modelo?.umbral_por_defecto ?? 0.50}).
            </span>
          </div>

          <div>
            <label className="block text-xs font-bold text-steel-600 uppercase tracking-wide mb-1.5">
              Umbral de Revisión (0.50 - 0.99)
            </label>
            <input
              type="number"
              step="0.01"
              min="0.50"
              max="0.99"
              value={revisionInput}
              onChange={(e) => {
                setRevisionInput(e.target.value);
                setIsFormDirty(true);
                setFormError(null);
              }}
              className="w-full rounded-btn border border-steel-200 bg-white p-2.5 text-sm text-navy-900 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 outline-none"
              required
            />
            <span className="text-[10px] text-steel-500 mt-1 block">
              Mensajes con confianza menor a este valor entran en la cola de revisión.
            </span>
          </div>

          <div className="flex gap-2.5">
            <Button
              type="submit"
              variant="blue"
              size="sm"
              disabled={!isFormDirty || mutationConfig.isPending}
              isLoading={mutationConfig.isPending}
              icon={Save}
            >
              Guardar cambios
            </Button>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={restaurarPorDefecto}
              icon={RotateCcw}
              disabled={mutationConfig.isPending}
            >
              Restaurar por defecto
            </Button>
          </div>
        </form>

        {/* Modal de confirmación para guardar umbrales */}
        <Modal
          isOpen={isConfirmOpen}
          onClose={() => setIsConfirmOpen(false)}
          title="Confirmar cambio de umbrales"
        >
          <div className="p-6 space-y-4">
            <p className="text-sm text-steel-700">
              ¿Estás seguro de que deseas actualizar los umbrales del modelo en producción?
            </p>
            <div className="bg-steel-50 p-3.5 rounded-lg border border-steel-200 text-xs space-y-1.5">
              <div>
                <strong>Umbral de confianza:</strong>{' '}
                {confianzaInput === '' ? `Por defecto (${modelo?.umbral_por_defecto})` : confianzaInput}
              </div>
              <div>
                <strong>Umbral de revisión:</strong> {revisionInput}
              </div>
            </div>
            <p className="text-xs text-amber-800 bg-amber-50 p-2.5 rounded border border-amber-200">
              Esta modificación afectará de inmediato la activación de handoff a WhatsApp y alertas prioritarias de compra en el chat en vivo.
            </p>
            <div className="flex justify-end gap-3 pt-3">
              <Button variant="outline" size="sm" onClick={() => setIsConfirmOpen(false)}>
                Cancelar
              </Button>
              <Button
                variant="blue"
                size="sm"
                onClick={confirmarGuardado}
                isLoading={mutationConfig.isPending}
              >
                Confirmar y aplicar
              </Button>
            </div>
          </div>
        </Modal>
      </section>

      {/* 3. Tabla "Qué hace el sistema según la intención" */}
      <section className="bg-white rounded-card border border-steel-200 p-6 shadow-sm">
        <div className="flex items-center gap-2 mb-4">
          <Layers className="w-5 h-5 text-brand-600" />
          <h3 className="text-base font-bold text-navy-900">
            Qué hace el sistema según la intención detectada
          </h3>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-steel-200 bg-steel-50/50">
                <th className="py-2.5 px-3 font-bold text-steel-600 uppercase tracking-wide">Intención</th>
                <th className="py-2.5 px-3 font-bold text-steel-600 uppercase tracking-wide">Acción técnica</th>
                <th className="py-2.5 px-3 font-bold text-steel-600 uppercase tracking-wide">Significado real</th>
                <th className="py-2.5 px-3 font-bold text-steel-600 uppercase tracking-wide">Qué debes hacer</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-steel-100">
              {modelo?.acciones?.map((acc) => {
                const infoClase = INTENT_INFO[acc.intencion_id] || {
                  label: acc.intencion,
                  className: 'bg-slate-100 text-slate-800',
                };
                return (
                  <tr key={acc.intencion_id} className="hover:bg-steel-50/40 transition-colors">
                    <td className="py-3 px-3">
                      <span className={`inline-flex px-2 py-0.5 rounded-full font-bold border text-[11px] ${infoClase.className}`}>
                        {infoClase.label}
                      </span>
                    </td>
                    <td className="py-3 px-3 font-mono text-[11px] text-steel-700">
                      {acc.accion}
                    </td>
                    <td className="py-3 px-3 text-steel-800 font-medium">
                      {acc.significado}
                    </td>
                    <td className="py-3 px-3 text-navy-900">
                      {acc.que_hacer}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* 4. Distribución por día */}
      <section className="bg-white rounded-card border border-steel-200 p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
          <div className="flex items-center gap-2">
            <BarChart2 className="w-5 h-5 text-brand-600" />
            <div>
              <h3 className="text-base font-bold text-navy-900">Distribución de Intenciones en el Chat</h3>
              <p className="text-xs text-steel-500">Agrupado por día en zona horaria America/Lima.</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="inline-flex rounded-btn border border-steel-200 p-0.5 bg-steel-50">
              {[7, 14, 30].map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDiasDistribucion(d)}
                  className={`px-3 py-1 text-xs font-semibold rounded-md transition-all ${
                    diasDistribucion === d
                      ? 'bg-white text-navy-900 shadow-xs'
                      : 'text-steel-600 hover:text-navy-900'
                  }`}
                >
                  {d} días
                </button>
              ))}
            </div>

            <Button
              variant="outline"
              size="sm"
              icon={TableIcon}
              onClick={() => setMostrarTablaDistribucion(!mostrarTablaDistribucion)}
            >
              {mostrarTablaDistribucion ? 'Ocultar tabla' : 'Ver tabla'}
            </Button>
          </div>
        </div>

        {/* Leyenda de colores */}
        <div className="flex flex-wrap items-center gap-4 text-xs mb-5 p-3 rounded-lg bg-steel-50/70 border border-steel-100">
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-xs bg-slate-400"></span>
            <span className="text-steel-700">Consulta</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-xs bg-blue-500"></span>
            <span className="text-steel-700">Cotización</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-xs bg-red-500"></span>
            <span className="text-steel-700">Reclamo</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-xs bg-emerald-500"></span>
            <span className="text-steel-700">Compra</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-xs bg-amber-400"></span>
            <span className="text-steel-700">Baja confianza</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-xs bg-slate-200 border border-slate-300"></span>
            <span className="text-steel-700">Sin predicción</span>
          </div>
        </div>

        {isLoadingDistribucion ? (
          <div className="space-y-3 py-8">
            <Skeleton className="w-full h-32 rounded-lg" />
            <p className="text-xs text-steel-500 text-center animate-pulse">Cargando distribución...</p>
          </div>
        ) : isErrorDistribucion ? (
          <div className="p-6 text-center text-xs text-red-600 bg-red-50 rounded-lg">
            Error al cargar la distribución diaria.{' '}
            <button onClick={() => refetchDistribucion()} className="underline font-bold ml-1">
              Reintentar
            </button>
          </div>
        ) : distribucion?.items?.length === 0 ? (
          <p className="text-xs text-steel-500 text-center py-6">No hay actividad en el rango seleccionado.</p>
        ) : (
          <div className="space-y-4">
            {/* Gráfico de barras apiladas puro con divs */}
            <div className="space-y-2">
              {distribucion?.items?.map((item) => {
                const total =
                  item.consulta +
                  item.cotizacion +
                  item.reclamo +
                  item.compra +
                  item.baja_confianza +
                  item.sin_prediccion;

                const pct = (val) => (total > 0 ? (val / total) * 100 : 0);

                return (
                  <div key={item.fecha} className="flex items-center gap-3 text-xs">
                    <span className="w-20 font-mono text-[11px] text-steel-600 shrink-0">
                      {item.fecha.slice(5)}
                    </span>

                    <div className="flex-1 h-6 bg-steel-100 rounded-sm overflow-hidden flex shadow-inner">
                      {total === 0 ? (
                        <div className="w-full h-full flex items-center justify-center text-[10px] text-steel-400 italic">
                          0 msgs
                        </div>
                      ) : (
                        <>
                          {item.consulta > 0 && (
                            <div
                              style={{ width: `${pct(item.consulta)}%` }}
                              className="h-full bg-slate-400 hover:opacity-90 transition-opacity"
                              title={`Consulta: ${item.consulta}`}
                            />
                          )}
                          {item.cotizacion > 0 && (
                            <div
                              style={{ width: `${pct(item.cotizacion)}%` }}
                              className="h-full bg-blue-500 hover:opacity-90 transition-opacity"
                              title={`Cotización: ${item.cotizacion}`}
                            />
                          )}
                          {item.reclamo > 0 && (
                            <div
                              style={{ width: `${pct(item.reclamo)}%` }}
                              className="h-full bg-red-500 hover:opacity-90 transition-opacity"
                              title={`Reclamo: ${item.reclamo}`}
                            />
                          )}
                          {item.compra > 0 && (
                            <div
                              style={{ width: `${pct(item.compra)}%` }}
                              className="h-full bg-emerald-500 hover:opacity-90 transition-opacity"
                              title={`Compra: ${item.compra}`}
                            />
                          )}
                          {item.baja_confianza > 0 && (
                            <div
                              style={{ width: `${pct(item.baja_confianza)}%` }}
                              className="h-full bg-amber-400 hover:opacity-90 transition-opacity"
                              title={`Baja confianza: ${item.baja_confianza}`}
                            />
                          )}
                          {item.sin_prediccion > 0 && (
                            <div
                              style={{ width: `${pct(item.sin_prediccion)}%` }}
                              className="h-full bg-slate-300 hover:opacity-90 transition-opacity"
                              title={`Sin predicción: ${item.sin_prediccion}`}
                            />
                          )}
                        </>
                      )}
                    </div>

                    <span className="w-12 text-right font-bold text-steel-700 text-[11px] shrink-0">
                      {total}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Tabla accesible de datos */}
            {mostrarTablaDistribucion && (
              <div className="mt-6 pt-4 border-t border-steel-200 overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-steel-200 bg-steel-50/60 font-bold text-steel-700">
                      <th className="py-2 px-2.5">Fecha</th>
                      <th className="py-2 px-2.5 text-right">Consulta</th>
                      <th className="py-2 px-2.5 text-right">Cotización</th>
                      <th className="py-2 px-2.5 text-right">Reclamo</th>
                      <th className="py-2 px-2.5 text-right">Compra</th>
                      <th className="py-2 px-2.5 text-right">Baja conf.</th>
                      <th className="py-2 px-2.5 text-right">Sin pred.</th>
                      <th className="py-2 px-2.5 text-right font-black">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-steel-100 font-mono">
                    {distribucion?.items?.map((row) => {
                      const t =
                        row.consulta +
                        row.cotizacion +
                        row.reclamo +
                        row.compra +
                        row.baja_confianza +
                        row.sin_prediccion;
                      return (
                        <tr key={row.fecha} className="hover:bg-steel-50/50">
                          <td className="py-1.5 px-2.5 font-sans font-medium text-navy-900">{row.fecha}</td>
                          <td className="py-1.5 px-2.5 text-right">{row.consulta}</td>
                          <td className="py-1.5 px-2.5 text-right text-blue-700 font-bold">{row.cotizacion}</td>
                          <td className="py-1.5 px-2.5 text-right text-red-700 font-bold">{row.reclamo}</td>
                          <td className="py-1.5 px-2.5 text-right text-emerald-700 font-bold">{row.compra}</td>
                          <td className="py-1.5 px-2.5 text-right text-amber-700">{row.baja_confianza}</td>
                          <td className="py-1.5 px-2.5 text-right text-slate-500">{row.sin_prediccion}</td>
                          <td className="py-1.5 px-2.5 text-right font-black text-navy-900">{t}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
