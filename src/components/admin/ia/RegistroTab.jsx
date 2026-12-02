import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  ListFilter,
  Eye,
  RotateCcw,
  XCircle,
  Clock,
  Cpu,
  Layers,
  ChevronLeft,
  ChevronRight,
  Info,
  Calendar,
  Zap,
  Activity
} from 'lucide-react';
import { getPredicciones } from '../../../api/ml';
import { Button } from '../../ui/Button';
import { Modal } from '../../ui/Modal';
import { Skeleton } from '../../ui/Skeleton';
import { INTENT_INFO, INTENT_NEGOCIO, NEGOCIO_BAJA_CONFIANZA } from '../../../utils/intent';

const ORIGENES = [
  { id: '', label: 'Todos los orígenes' },
  { id: 'chat', label: 'Chat' },
  { id: 'api', label: 'API externa' },
  { id: 'probador', label: 'Probador admin' },
  { id: 'reservados', label: 'Evaluación reservados' },
];

export function RegistroTab() {
  const [origenFiltro, setOrigenFiltro] = useState('');
  const [page, setPage] = useState(1);
  const pageSize = 15;
  const [detalleItem, setDetalleItem] = useState(null);

  const {
    data: prediccionesData,
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ['admin', 'ml', 'predicciones', origenFiltro, page],
    queryFn: () =>
      getPredicciones({
        origen: origenFiltro || undefined,
        page,
        page_size: pageSize,
      }),
    staleTime: 1000 * 60,
    keepPreviousData: true,
  });

  const items = prediccionesData?.items || [];
  const total = prediccionesData?.total || 0;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <div className="space-y-6">
      {/* Control de filtros y cabecera */}
      <div className="bg-white rounded-xl border border-steel-200 shadow-sm overflow-hidden">
        <div className="p-5 border-b border-steel-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Activity className="w-5 h-5 text-brand-600" />
            <h3 className="text-base font-bold text-navy-900">Registro de predicciones</h3>
            <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-steel-100 text-steel-700">
              {total}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-steel-500 whitespace-nowrap">Origen:</span>
            <select
              value={origenFiltro}
              onChange={(e) => {
                setOrigenFiltro(e.target.value);
                setPage(1);
              }}
              className="text-xs rounded-lg border border-steel-300 py-1.5 px-3 bg-white text-navy-900 focus:outline-none focus:ring-1 focus:ring-brand-500"
            >
              {ORIGENES.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Estado de carga */}
        {isLoading && (
          <div className="p-6 space-y-4">
            <div className="bg-amber-50/70 border border-amber-200 rounded-lg p-3 text-xs text-amber-800 flex items-center gap-2">
              <Info className="w-4 h-4 text-amber-600 shrink-0" />
              <span>Cargando registro de predicciones... Si el servidor está en Render, puede estar despertando.</span>
            </div>
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        )}

        {/* Estado de error */}
        {isError && !isLoading && (
          <div className="p-8 text-center space-y-3">
            <XCircle className="w-8 h-8 text-red-500 mx-auto" />
            <p className="text-sm font-semibold text-navy-900">
              No se pudo cargar el registro de predicciones
            </p>
            <p className="text-xs text-steel-600 max-w-md mx-auto">
              {error?.response?.data?.detail || error?.message || 'Error al conectar con el servidor.'}
            </p>
            <Button variant="outline" size="sm" onClick={() => refetch()} className="gap-2">
              <RotateCcw className="w-4 h-4" />
              Reintentar
            </Button>
          </div>
        )}

        {/* Estado vacío */}
        {!isLoading && !isError && items.length === 0 && (
          <div className="p-12 text-center max-w-md mx-auto space-y-3">
            <div className="w-12 h-12 rounded-full bg-steel-100 flex items-center justify-center mx-auto text-steel-400">
              <ListFilter className="w-6 h-6" />
            </div>
            <h4 className="text-sm font-bold text-navy-900">No hay predicciones registradas</h4>
            <p className="text-xs text-steel-600">
              {origenFiltro
                ? `No se encontraron predicciones con origen "${origenFiltro}".`
                : 'Aún no se han ejecutado predicciones en el sistema.'}
            </p>
          </div>
        )}

        {/* Tabla de predicciones */}
        {!isLoading && !isError && items.length > 0 && (
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm border-collapse">
              <thead>
                <tr className="border-b border-steel-200 bg-steel-50/70 text-xs text-steel-600 font-semibold uppercase tracking-wider">
                  <th className="py-3 px-4">Fecha / Hora</th>
                  <th className="py-3 px-3">Origen</th>
                  <th className="py-3 px-4">Mensaje</th>
                  <th className="py-3 px-3">Predicción</th>
                  <th className="py-3 px-3">Probabilidad</th>
                  <th className="py-3 px-3">Fuente</th>
                  <th className="py-3 px-3">Latencia</th>
                  <th className="py-3 px-4 text-right">Detalle</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-steel-100">
                {items.map((item) => {
                  const info = item.intencion_id !== null ? INTENT_INFO[item.intencion_id] : null;

                  return (
                    <tr
                      key={item.id}
                      onClick={() => setDetalleItem(item)}
                      className="hover:bg-steel-50/50 cursor-pointer transition-colors"
                    >
                      <td className="py-3 px-4 whitespace-nowrap text-xs text-steel-600 font-mono">
                        {item.created_at
                          ? new Date(item.created_at).toLocaleString('es-PE')
                          : 'No registrado'}
                      </td>

                      <td className="py-3 px-3 whitespace-nowrap">
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold uppercase tracking-wider bg-steel-100 text-steel-700">
                          {item.origen || 'No registrado'}
                        </span>
                      </td>

                      <td className="py-3 px-4 max-w-xs md:max-w-md font-sans text-navy-900">
                        <span className="line-clamp-1 text-xs" title={item.mensaje_texto}>
                          {item.mensaje_texto}
                        </span>
                      </td>

                      <td className="py-3 px-3 whitespace-nowrap">
                        {info ? (
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${info.className}`}
                          >
                            {info.label}
                          </span>
                        ) : (
                          <span className="text-xs text-steel-400">Sin predicción</span>
                        )}
                      </td>

                      <td className="py-3 px-3 whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono text-xs text-steel-800">
                            {item.probabilidad !== null && item.probabilidad !== undefined
                              ? `${(item.probabilidad * 100).toFixed(1)}%`
                              : 'No registrado'}
                          </span>
                          {item.baja_confianza && (
                            <span className="px-1.5 py-0.2 rounded text-[10px] font-semibold bg-amber-100 text-amber-800">
                              baja
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="py-3 px-3 whitespace-nowrap text-xs text-steel-600 font-mono">
                        {item.fuente || 'No registrado'}
                      </td>

                      <td className="py-3 px-3 whitespace-nowrap text-xs text-steel-500 font-mono">
                        {item.latencia_ms !== null && item.latencia_ms !== undefined
                          ? `${item.latencia_ms.toFixed(1)} ms`
                          : 'No registrado'}
                      </td>

                      <td className="py-3 px-4 whitespace-nowrap text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            setDetalleItem(item);
                          }}
                          className="p-1 h-7 text-steel-500 hover:text-navy-900"
                        >
                          <Eye className="w-4 h-4" />
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Paginación */}
        {!isLoading && !isError && totalPages > 1 && (
          <div className="p-4 border-t border-steel-200 flex items-center justify-between">
            <span className="text-xs text-steel-600">
              Página <span className="font-semibold text-navy-900">{page}</span> de{' '}
              <span className="font-semibold text-navy-900">{totalPages}</span> ({total} resultados)
            </span>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1}
                className="gap-1 text-xs"
              >
                <ChevronLeft className="w-4 h-4" />
                Anterior
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page >= totalPages}
                className="gap-1 text-xs"
              >
                Siguiente
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Modal de detalle de la predicción */}
      <Modal
        isOpen={Boolean(detalleItem)}
        onClose={() => setDetalleItem(null)}
        title="Detalle de predicción registrada"
        maxWidth="max-w-xl"
      >
        {detalleItem && (
          <div className="p-6 space-y-5 text-sm">
            {/* Mensaje de entrada */}
            <div className="space-y-1.5">
              <span className="text-xs font-bold text-steel-500 uppercase tracking-wider block">
                Texto del mensaje analizado
              </span>
              <div className="p-3 bg-steel-50 rounded-lg border border-steel-200 text-navy-900 font-sans text-sm leading-relaxed">
                {detalleItem.mensaje_texto}
              </div>
            </div>

            {detalleItem.intencion_id !== null && detalleItem.intencion_id !== undefined && (() => {
              const n = detalleItem.baja_confianza ? NEGOCIO_BAJA_CONFIANZA : INTENT_NEGOCIO[detalleItem.intencion_id];
              return n ? (
                <div className="rounded-lg border border-steel-200 bg-steel-50 p-3 text-sm">
                  <p className="font-semibold text-navy-900">Qué significa: <span className="font-normal">{n.significado}</span></p>
                  <p className="mt-1 font-semibold text-navy-900">Qué hacer: <span className="font-normal">{n.que_hacer}</span></p>
                </div>
              ) : null;
            })()}

            {/* Cuadrícula de metadatos de clasificación */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <span className="text-xs font-medium text-steel-500 block">Intención clasificada</span>
                {detalleItem.intencion_id !== null ? (
                  <span
                    className={`inline-flex items-center px-2.5 py-1 rounded text-xs font-semibold ${INTENT_INFO[detalleItem.intencion_id]?.className || 'bg-steel-100 text-steel-800'
                      }`}
                  >
                    {INTENT_INFO[detalleItem.intencion_id]?.label || `Clase ${detalleItem.intencion_id}`}
                  </span>
                ) : (
                  <span className="text-xs text-steel-400 font-mono">Sin predicción</span>
                )}
              </div>

              <div className="space-y-1">
                <span className="text-xs font-medium text-steel-500 block">Probabilidad</span>
                <span className="text-sm font-mono font-bold text-navy-900">
                  {detalleItem.probabilidad !== null && detalleItem.probabilidad !== undefined
                    ? `${(detalleItem.probabilidad * 100).toFixed(2)}%`
                    : 'No registrado'}
                </span>
                {detalleItem.baja_confianza && (
                  <span className="ml-2 px-1.5 py-0.5 rounded text-[10px] font-semibold bg-amber-100 text-amber-800">
                    Baja confianza
                  </span>
                )}
              </div>

              <div className="space-y-1">
                <span className="text-xs font-medium text-steel-500 block">Acción ejecutada</span>
                <span className="text-xs font-mono text-steel-800">
                  {detalleItem.accion || 'No registrado'}
                </span>
              </div>

              <div className="space-y-1">
                <span className="text-xs font-medium text-steel-500 block">Fuente de predicción</span>
                <span className="text-xs font-mono text-steel-800">
                  {detalleItem.fuente || 'No registrado'}
                </span>
              </div>

              <div className="space-y-1">
                <span className="text-xs font-medium text-steel-500 block">Versión del modelo</span>
                <span className="text-xs font-mono text-steel-800">
                  {detalleItem.modelo_version || 'No registrado'}
                </span>
              </div>

              <div className="space-y-1">
                <span className="text-xs font-medium text-steel-500 block">Umbral de confianza</span>
                <span className="text-xs font-mono text-steel-800">
                  {detalleItem.umbral_usado !== null && detalleItem.umbral_usado !== undefined
                    ? Number(detalleItem.umbral_usado).toFixed(2)
                    : 'No registrado'}
                </span>
              </div>

              <div className="space-y-1">
                <span className="text-xs font-medium text-steel-500 block">Latencia de cómputo</span>
                <span className="text-xs font-mono text-steel-800">
                  {detalleItem.latencia_ms !== null && detalleItem.latencia_ms !== undefined
                    ? `${detalleItem.latencia_ms.toFixed(1)} ms`
                    : 'No registrado'}
                </span>
              </div>

              <div className="space-y-1">
                <span className="text-xs font-medium text-steel-500 block">Origen del evento</span>
                <span className="text-xs font-mono text-steel-800">
                  {detalleItem.origen || 'No registrado'}
                </span>
              </div>
            </div>

            {/* Fecha y timestamp de entrada */}
            <div className="pt-2 border-t border-steel-100 space-y-1 text-xs text-steel-500 font-mono">
              <div>
                <span className="font-semibold text-steel-700">Timestamp de entrada exacto:</span>{' '}
                {detalleItem.timestamp_entrada || 'No registrado'}
              </div>
              <div>
                <span className="font-semibold text-steel-700">Fecha de registro:</span>{' '}
                {detalleItem.created_at
                  ? new Date(detalleItem.created_at).toLocaleString('es-PE')
                  : 'No registrado'}
              </div>
            </div>

            {/* Botón cerrar */}
            <div className="pt-3 border-t border-steel-100 flex justify-end">
              <Button variant="ghost" size="sm" onClick={() => setDetalleItem(null)}>
                Cerrar
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
