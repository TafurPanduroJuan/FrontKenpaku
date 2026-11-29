import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Inbox,
  Filter,
  Download,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  RotateCcw,
  Tag,
  Info,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  ShieldCheck,
  Calendar,
  MessageSquare,
  AlertCircle
} from 'lucide-react';
import {
  getColaRevision,
  getEtiquetasResumen,
  exportarEtiquetasCsv,
  guardarEtiqueta,
} from '../../../api/ml';
import { Button } from '../../ui/Button';
import { Textarea } from '../../ui/Textarea';
import { Modal } from '../../ui/Modal';
import { Skeleton } from '../../ui/Skeleton';
import { INTENT_INFO } from '../../../utils/intent';

const FILTROS = [
  { id: 'baja_confianza', label: 'Baja confianza' },
  { id: 'desacuerdo', label: 'Desacuerdo con la regla' },
  { id: 'todos', label: 'Todos' },
];

const INTENCIONES = [
  { id: 0, key: 'consulta', label: 'Consulta', desc: 'Dudas sobre productos, horarios, envíos o ubicación' },
  { id: 1, key: 'cotizacion', label: 'Cotización', desc: 'Petición de precios, medidas, stock o proforma' },
  { id: 2, key: 'reclamo', label: 'Reclamo', desc: 'Quejas, pedidos dañados, demoras o disconformidad' },
  { id: 3, key: 'compra', label: 'Compra', desc: 'Intención explícita de pago o confirmación de pedido' },
];

export function ColaRevisionTab({ showToast }) {
  const queryClient = useQueryClient();
  const [filtro, setFiltro] = useState('baja_confianza');
  const [page, setPage] = useState(1);
  const pageSize = 10;

  // Estado del modal de etiquetado
  const [itemAEtiquetar, setItemAEtiquetar] = useState(null);
  const [mensajeRevisado, setMensajeRevisado] = useState('');
  const [intencionGold, setIntencionGold] = useState(null);
  const [nota, setNota] = useState('');
  const [modalError, setModalError] = useState(null);
  const [descargandoCsv, setDescargandoCsv] = useState(false);

  // Consulta de cola de revisión
  const {
    data: colaData,
    isLoading: isLoadingCola,
    isError: isErrorCola,
    error: errorCola,
    refetch: refetchCola,
  } = useQuery({
    queryKey: ['admin', 'ml', 'cola', filtro, page],
    queryFn: () => getColaRevision({ filtro, page, page_size: pageSize }),
    staleTime: 1000 * 60 * 2,
    keepPreviousData: true,
  });

  // Consulta de resumen de etiquetas
  const {
    data: resumenEtiquetas,
    isLoading: isLoadingResumen,
    refetch: refetchResumen,
  } = useQuery({
    queryKey: ['admin', 'ml', 'etiquetas', 'resumen'],
    queryFn: getEtiquetasResumen,
    staleTime: 1000 * 60 * 5,
  });

  // Mutación para guardar etiqueta
  const mutationGuardar = useMutation({
    mutationFn: (vars) => guardarEtiqueta(vars),
    onSuccess: () => {
      showToast?.('Mensaje etiquetado correctamente.', 'success');
      cerrarModal();
      queryClient.invalidateQueries({ queryKey: ['admin', 'ml', 'cola'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'ml', 'etiquetas', 'resumen'] });
    },
    onError: (err) => {
      let msg = 'No se pudo guardar la etiqueta.';
      if (err.response?.status === 409) {
        msg = err.response.data?.detail || 'Este mensaje pertenece al conjunto reservado.';
      } else if (err.response?.status === 404) {
        msg = 'El registro de chat no fue encontrado en el sistema.';
      } else if (err.response?.data?.detail) {
        msg = err.response.data.detail;
      }
      setModalError(msg);
    },
  });

  const abrirModalEtiquetar = (item) => {
    setItemAEtiquetar(item);
    setMensajeRevisado(item.mensaje_texto || '');
    setIntencionGold(null); // PROHIBIDO preseleccionar ninguna
    setNota('');
    setModalError(null);
  };

  const cerrarModal = () => {
    setItemAEtiquetar(null);
    setMensajeRevisado('');
    setIntencionGold(null);
    setNota('');
    setModalError(null);
  };

  const handleGuardarEtiqueta = (e) => {
    e.preventDefault();
    if (intencionGold === null) {
      setModalError('Debes seleccionar la intención real (gold standard).');
      return;
    }
    if (!mensajeRevisado.trim()) {
      setModalError('El mensaje revisado no puede estar vacío.');
      return;
    }

    setModalError(null);
    mutationGuardar.mutate({
      chat_log_id: itemAEtiquetar.chat_log_id,
      intencion_gold: intencionGold,
      mensaje_texto_revisado: mensajeRevisado.trim(),
      nota: nota.trim() || null,
    });
  };

  const handleDescargarCsv = async () => {
    try {
      setDescargandoCsv(true);
      const blob = await exportarEtiquetasCsv();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `etiquetas_reentrenamiento_${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      showToast?.('Descarga iniciada con éxito.', 'success');
    } catch (err) {
      showToast?.(
        err.response?.data?.detail || 'Error al exportar el archivo CSV de etiquetas.',
        'error'
      );
    } finally {
      setDescargandoCsv(false);
    }
  };

  const items = colaData?.items || [];
  const total = colaData?.total || 0;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <div className="space-y-6">
      {/* Aviso visible de deslinde sobre reentrenamiento */}
      <div className="bg-sky-50 border border-sky-200 rounded-xl p-4 flex items-start gap-3 text-sm text-sky-900">
        <Info className="w-5 h-5 text-sky-600 flex-shrink-0 mt-0.5" />
        <div>
          <p className="font-semibold text-sky-950">
            Etiquetar no cambia el modelo: el reentrenamiento se ejecuta aparte
          </p>
          <p className="text-sky-800 text-xs mt-0.5 leading-relaxed">
            Las etiquetas guardadas aquí se acumulan como base de datos de entrenamiento supervisado. Para actualizar el modelo se debe ejecutar el pipeline de reentrenamiento con el archivo exportado.
          </p>
        </div>
      </div>

      {/* Contadores por clase y botón de descarga CSV */}
      <div className="bg-white rounded-xl border border-steel-200 p-5 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-steel-100">
          <div>
            <h3 className="text-sm font-bold text-navy-900">Resumen de etiquetas acumuladas</h3>
            <p className="text-xs text-steel-500">
              Total disponible para la próxima versión del modelo
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={handleDescargarCsv}
            disabled={descargandoCsv || (resumenEtiquetas?.total || 0) === 0}
            className="gap-2 self-start sm:self-auto"
          >
            <Download className="w-4 h-4 text-steel-600" />
            {descargandoCsv ? 'Generando CSV...' : 'Descargar CSV para reentrenar'}
          </Button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 pt-4">
          <div className="bg-steel-50 rounded-lg p-3 text-center border border-steel-100">
            <span className="text-xs text-steel-500 font-medium block">Total</span>
            <span className="text-xl font-extrabold text-navy-900 mt-1 block">
              {isLoadingResumen ? '...' : resumenEtiquetas?.total ?? 0}
            </span>
          </div>
          {INTENCIONES.map((int) => {
            const count = resumenEtiquetas?.por_clase?.[int.id] ?? resumenEtiquetas?.por_clase?.[int.key] ?? 0;
            return (
              <div key={int.id} className="bg-steel-50 rounded-lg p-3 text-center border border-steel-100">
                <span className="text-xs text-steel-500 font-medium block">{int.label}</span>
                <span className="text-xl font-bold text-navy-800 mt-1 block">
                  {isLoadingResumen ? '...' : count}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Selector de filtros y listado */}
      <div className="bg-white rounded-xl border border-steel-200 shadow-sm overflow-hidden">
        <div className="p-5 border-b border-steel-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Inbox className="w-5 h-5 text-brand-600" />
            <h3 className="text-base font-bold text-navy-900">Cola de mensajes</h3>
            <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-steel-100 text-steel-700">
              {total}
            </span>
          </div>

          {/* Filtro por botones */}
          <div className="inline-flex rounded-lg border border-steel-200 p-1 bg-steel-50 self-start sm:self-auto">
            {FILTROS.map((f) => (
              <button
                key={f.id}
                onClick={() => {
                  setFiltro(f.id);
                  setPage(1);
                }}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all ${
                  filtro === f.id
                    ? 'bg-white text-navy-900 shadow-xs font-semibold'
                    : 'text-steel-600 hover:text-navy-900'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {/* Estado de carga */}
        {isLoadingCola && (
          <div className="p-6 space-y-4">
            <div className="bg-amber-50/70 border border-amber-200 rounded-lg p-3 text-xs text-amber-800 flex items-center gap-2">
              <Info className="w-4 h-4 text-amber-600 shrink-0" />
              <span>Cargando mensajes de la cola... Si el servidor está en Render, puede estar despertando.</span>
            </div>
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-14 w-full" />
          </div>
        )}

        {/* Estado de error */}
        {isErrorCola && !isLoadingCola && (
          <div className="p-6 text-center space-y-3">
            <XCircle className="w-8 h-8 text-red-500 mx-auto" />
            <p className="text-sm font-semibold text-navy-900">
              No se pudo cargar la cola de revisión
            </p>
            <p className="text-xs text-steel-600 max-w-md mx-auto">
              {errorCola?.response?.data?.detail || errorCola?.message || 'Error al conectar con el servidor.'}
            </p>
            <Button variant="outline" size="sm" onClick={() => refetchCola()} className="gap-2">
              <RotateCcw className="w-4 h-4" />
              Reintentar
            </Button>
          </div>
        )}

        {/* Estado vacío */}
        {!isLoadingCola && !isErrorCola && items.length === 0 && (
          <div className="p-12 text-center max-w-md mx-auto space-y-3">
            <div className="w-12 h-12 rounded-full bg-steel-100 flex items-center justify-center mx-auto text-steel-400">
              <Inbox className="w-6 h-6" />
            </div>
            <h4 className="text-sm font-bold text-navy-900">Sin mensajes pendientes</h4>
            <p className="text-xs text-steel-600 leading-relaxed">
              {filtro === 'baja_confianza'
                ? "No hay mensajes bajo el umbral de revisión. Revisa 'Todos': el modelo también puede equivocarse con alta confianza"
                : 'No se encontraron mensajes registrados para este filtro.'}
            </p>
          </div>
        )}

        {/* Tabla de mensajes */}
        {!isLoadingCola && !isErrorCola && items.length > 0 && (
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm border-collapse">
              <thead>
                <tr className="border-b border-steel-200 bg-steel-50/70 text-xs text-steel-600 font-semibold uppercase tracking-wider">
                  <th className="py-3 px-4">Fecha / Conversación</th>
                  <th className="py-3 px-4">Mensaje del usuario</th>
                  <th className="py-3 px-3">Predicción del modelo</th>
                  <th className="py-3 px-3">Regla respaldo</th>
                  <th className="py-3 px-4 text-right">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-steel-100">
                {items.map((item) => {
                  const modeloInfo = INTENT_INFO[item.intencion_modelo];
                  const reglaInfo = INTENT_INFO[item.intencion_regla];

                  return (
                    <tr key={item.chat_log_id} className="hover:bg-steel-50/50 transition-colors">
                      <td className="py-3 px-4 whitespace-nowrap text-xs text-steel-500 font-mono">
                        <div>{item.timestamp ? new Date(item.timestamp).toLocaleString('es-PE') : 'No registrado'}</div>
                        <div className="text-[11px] text-steel-400 truncate max-w-[140px]" title={item.id_conversacion}>
                          Conv: {item.id_conversacion || 'No registrado'}
                        </div>
                      </td>

                      <td className="py-3 px-4 font-sans text-navy-900 max-w-xs md:max-w-md">
                        <p className="line-clamp-2 text-sm leading-snug" title={item.mensaje_texto}>
                          {item.mensaje_texto}
                        </p>
                      </td>

                      <td className="py-3 px-3 whitespace-nowrap">
                        <div className="space-y-1">
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${
                              modeloInfo?.className || 'bg-steel-100 text-steel-800'
                            }`}
                          >
                            {modeloInfo?.label || `Clase ${item.intencion_modelo}`}
                          </span>
                          <div className="text-[11px] font-mono text-steel-500">
                            {item.probabilidad_modelo !== null && item.probabilidad_modelo !== undefined
                              ? `${(item.probabilidad_modelo * 100).toFixed(1)}%`
                              : 'No registrado'}
                          </div>
                        </div>
                      </td>

                      <td className="py-3 px-3 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${
                            reglaInfo?.className || 'bg-steel-100 text-steel-800'
                          }`}
                        >
                          {reglaInfo?.label || (item.intencion_regla !== null ? `Clase ${item.intencion_regla}` : 'Ninguna')}
                        </span>
                      </td>

                      <td className="py-3 px-4 whitespace-nowrap text-right">
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => abrirModalEtiquetar(item)}
                          className="gap-1.5 text-xs"
                        >
                          <Tag className="w-3.5 h-3.5" />
                          Etiquetar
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
        {!isLoadingCola && !isErrorCola && totalPages > 1 && (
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

      {/* Modal para etiquetar mensaje */}
      <Modal
        isOpen={Boolean(itemAEtiquetar)}
        onClose={cerrarModal}
        title="Etiquetar mensaje para reentrenamiento"
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleGuardarEtiqueta} className="p-6 space-y-5">
          {modalError && (
            <div className="bg-red-50 border border-red-200 text-red-700 text-xs rounded-lg p-3 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
              <span>{modalError}</span>
            </div>
          )}

          {/* Mensaje revisado */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-navy-900">
              Texto del mensaje (anonimizado / limpio)
            </label>
            <Textarea
              value={mensajeRevisado}
              onChange={(e) => setMensajeRevisado(e.target.value)}
              rows={3}
              className="text-sm font-sans"
              required
            />
            <p className="text-[11px] text-amber-700 font-medium">
              Borra nombres u otros datos personales
            </p>
          </div>

          {/* Opciones de intención (sin ninguna preseleccionada) */}
          <div className="space-y-2">
            <label className="block text-xs font-bold text-navy-900">
              Intención real (Gold Standard) <span className="text-red-500">*</span>
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {INTENCIONES.map((int) => {
                const isSelected = intencionGold === int.id;
                return (
                  <button
                    key={int.id}
                    type="button"
                    onClick={() => setIntencionGold(int.id)}
                    className={`p-3 rounded-lg border text-left transition-all ${
                      isSelected
                        ? 'border-brand-500 bg-brand-50/70 ring-2 ring-brand-400'
                        : 'border-steel-200 bg-white hover:border-steel-300 hover:bg-steel-50/60'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-navy-900">{int.label}</span>
                      {isSelected && <CheckCircle2 className="w-4 h-4 text-brand-600" />}
                    </div>
                    <p className="text-[11px] text-steel-500 mt-0.5 line-clamp-1">{int.desc}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Nota opcional */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-navy-900">
              Nota opcional
            </label>
            <input
              type="text"
              value={nota}
              onChange={(e) => setNota(e.target.value)}
              placeholder="Ej: cliente insatisfecho con plazo de entrega"
              className="w-full text-xs rounded-lg border border-steel-200 p-2.5 focus:border-brand-500 focus:ring-1 focus:ring-brand-500"
            />
          </div>

          {/* Acciones del modal */}
          <div className="flex items-center justify-end gap-3 pt-3 border-t border-steel-100">
            <Button type="button" variant="ghost" size="sm" onClick={cerrarModal}>
              Cancelar
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              disabled={mutationGuardar.isPending}
            >
              {mutationGuardar.isPending ? 'Guardando...' : 'Guardar etiqueta'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
