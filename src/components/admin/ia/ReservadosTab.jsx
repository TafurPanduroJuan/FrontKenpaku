import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  CheckCircle2,
  XCircle,
  AlertTriangle,
  RotateCcw,
  Info,
  Check,
  X,
  Layers,
  Filter,
  ShieldAlert
} from 'lucide-react';
import { getReservados } from '../../../api/ml';
import { Button } from '../../ui/Button';
import { Skeleton } from '../../ui/Skeleton';
import { INTENT_INFO } from '../../../utils/intent';

const CLASES = [
  { id: 0, key: 'consulta', label: 'Consulta' },
  { id: 1, key: 'cotizacion', label: 'Cotización' },
  { id: 2, key: 'reclamo', label: 'Reclamo' },
  { id: 3, key: 'compra', label: 'Compra' },
];

export function ReservadosTab() {
  const [soloErrores, setSoloErrores] = useState(false);

  const {
    data: reservados,
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ['admin', 'ml', 'reservados'],
    queryFn: getReservados,
    staleTime: 1000 * 60 * 5,
  });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="bg-amber-50/70 border border-amber-200 rounded-lg p-4 text-sm text-amber-800 flex items-start gap-3">
          <Info className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
          <div>
            <p className="font-medium text-amber-900">Cargando evaluación de mensajes reservados...</p>
            <p className="text-amber-700 mt-0.5">
              Si el servidor está en Render, puede demorar unos segundos en despertar.
            </p>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-steel-200 p-6 space-y-4 shadow-sm">
          <Skeleton className="h-6 w-1/3" />
          <Skeleton className="h-20 w-full" />
        </div>
        <div className="bg-white rounded-xl border border-steel-200 p-6 space-y-4 shadow-sm">
          <Skeleton className="h-48 w-full" />
        </div>
      </div>
    );
  }

  if (isError) {
    const errorMsg =
      error?.response?.data?.detail ||
      error?.message ||
      'No se pudo cargar la información de mensajes reservados.';
    const isNetwork = error?.message === 'Network Error' || !error?.response;

    return (
      <div className="bg-white rounded-xl border border-red-200 p-6 shadow-sm">
        <div className="flex items-start gap-3">
          <XCircle className="w-6 h-6 text-red-600 flex-shrink-0 mt-0.5" />
          <div className="space-y-2 flex-1">
            <h3 className="font-semibold text-navy-900">Error al consultar mensajes reservados</h3>
            <p className="text-sm text-steel-600">{errorMsg}</p>
            {isNetwork && (
              <p className="text-xs text-amber-700 bg-amber-50 p-2 rounded border border-amber-200">
                Aviso: el servidor de backend puede estar en modo reposo o iniciando.
              </p>
            )}
            <div className="pt-2">
              <Button variant="outline" size="sm" onClick={() => refetch()} className="gap-2">
                <RotateCcw className="w-4 h-4" />
                Reintentar
              </Button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const {
    estado = 'no_creado',
    motivo,
    modelo_version,
    umbral_usado,
    total = 0,
    aciertos = 0,
    matriz = [],
    etiquetas_pendientes_validacion = 0,
    items = [],
  } = reservados || {};

  // Estados no válidos: mostrar tarjeta explicativa y NADA de métricas ni tablas
  if (estado !== 'valido') {
    return (
      <div className="bg-white rounded-xl border border-steel-200 p-8 shadow-sm text-center max-w-2xl mx-auto space-y-4">
        <div className="w-12 h-12 rounded-full bg-steel-100 flex items-center justify-center mx-auto text-steel-500">
          <ShieldAlert className="w-6 h-6" />
        </div>
        <div>
          <h3 className="text-lg font-bold text-navy-900">
            {estado === 'no_creado' && 'Conjunto reservado aún no creado'}
            {estado === 'no_valido' && 'Conjunto reservado no válido'}
            {estado === 'modelo_no_disponible' && 'Modelo no disponible para evaluación'}
            {estado !== 'no_creado' && estado !== 'no_valido' && estado !== 'modelo_no_disponible' && 'Conjunto reservado no disponible'}
          </h3>
          <p className="text-sm text-steel-600 mt-2 leading-relaxed">
            {motivo || 'No hay información suficiente para evaluar los mensajes reservados en este momento.'}
          </p>
        </div>
        <div className="pt-2">
          <Button variant="outline" size="sm" onClick={() => refetch()} className="gap-2">
            <RotateCcw className="w-4 h-4" />
            Actualizar estado
          </Button>
        </div>
      </div>
    );
  }

  // Estado === 'valido'
  const itemsFiltrados = soloErrores ? items.filter((item) => !item.acierto) : items;

  return (
    <div className="space-y-6">
      {/* Alerta de etiquetas pendientes de validación */}
      {etiquetas_pendientes_validacion > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-start gap-3 text-sm text-amber-900">
          <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">
              {etiquetas_pendientes_validacion}{' '}
              {etiquetas_pendientes_validacion === 1
                ? 'etiqueta aún sin validación del equipo'
                : 'etiquetas aún sin validación del equipo'}
            </p>
            <p className="text-amber-700 text-xs mt-0.5">
              Los resultados de esta evaluación podrían variar una vez que se completen las revisiones pendientes.
            </p>
          </div>
        </div>
      )}

      {/* Tarjeta de métrica principal: Aciertos X de N */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border border-steel-200 p-5 shadow-sm">
          <span className="text-xs font-semibold text-steel-500 uppercase tracking-wider block">
            Aciertos sobre conjunto reservado
          </span>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-navy-900">
              {aciertos} de {total}
            </span>
          </div>
          <p className="text-xs text-steel-500 mt-1">
            Se muestra en conteo absoluto para no distorsionar con muestras reducidas.
          </p>
        </div>

        <div className="bg-white rounded-xl border border-steel-200 p-5 shadow-sm">
          <span className="text-xs font-semibold text-steel-500 uppercase tracking-wider block">
            Versión del modelo evaluado
          </span>
          <div className="mt-2">
            <span className="text-xl font-bold font-mono text-navy-800">
              {modelo_version ?? 'No registrado'}
            </span>
          </div>
          <p className="text-xs text-steel-500 mt-1">
            Identificador único del artefacto predictivo
          </p>
        </div>

        <div className="bg-white rounded-xl border border-steel-200 p-5 shadow-sm">
          <span className="text-xs font-semibold text-steel-500 uppercase tracking-wider block">
            Umbral de decisión usado
          </span>
          <div className="mt-2">
            <span className="text-xl font-bold text-navy-800">
              {umbral_usado !== null && umbral_usado !== undefined
                ? Number(umbral_usado).toFixed(2)
                : 'No registrado'}
            </span>
          </div>
          <p className="text-xs text-steel-500 mt-1">
            Corte de confianza aplicado para clasificar
          </p>
        </div>
      </div>

      {/* Matriz de confusión 4x4 */}
      <div className="bg-white rounded-xl border border-steel-200 p-6 shadow-sm">
        <div className="flex items-center gap-2 mb-4">
          <Layers className="w-5 h-5 text-brand-600" />
          <h3 className="text-base font-bold text-navy-900">Matriz de confusión (4x4)</h3>
        </div>
        <p className="text-xs text-steel-600 mb-4">
          Filas = Intención Real comprobada. Columnas = Intención Predicha por el modelo. La diagonal en verde destaca los aciertos exactos.
        </p>

        <div className="overflow-x-auto">
          <table className="min-w-full border-collapse text-center text-sm">
            <thead>
              <tr>
                <th className="p-3 border border-steel-200 bg-steel-50 text-left font-semibold text-steel-700">
                  Real \ Predicha
                </th>
                {CLASES.map((c) => (
                  <th
                    key={c.id}
                    className="p-3 border border-steel-200 bg-steel-50 font-semibold text-steel-700 min-w-[100px]"
                  >
                    {c.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {CLASES.map((realClase, rowIdx) => (
                <tr key={realClase.id}>
                  <td className="p-3 border border-steel-200 bg-steel-50/50 text-left font-medium text-navy-900">
                    {realClase.label}
                  </td>
                  {CLASES.map((predClase, colIdx) => {
                    const count = matriz?.[rowIdx]?.[colIdx] ?? 0;
                    const esDiagonal = rowIdx === colIdx;
                    return (
                      <td
                        key={predClase.id}
                        className={`p-3 border border-steel-200 font-mono text-sm transition-colors ${
                          esDiagonal
                            ? count > 0
                              ? 'bg-emerald-50 text-emerald-800 font-bold border-emerald-300'
                              : 'bg-emerald-50/30 text-emerald-600'
                            : count > 0
                            ? 'bg-red-50 text-red-800 font-medium'
                            : 'bg-white text-steel-400'
                        }`}
                      >
                        {count}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Tabla caso por caso */}
      <div className="bg-white rounded-xl border border-steel-200 p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
          <div>
            <h3 className="text-base font-bold text-navy-900">Detalle caso por caso</h3>
            <p className="text-xs text-steel-600 mt-0.5">
              Listado completo de mensajes del conjunto reservado con su predicción.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <label className="inline-flex items-center gap-2 text-xs font-medium text-navy-800 cursor-pointer select-none bg-steel-50 px-3 py-1.5 rounded-lg border border-steel-200 hover:bg-steel-100">
              <input
                type="checkbox"
                checked={soloErrores}
                onChange={(e) => setSoloErrores(e.target.checked)}
                className="rounded border-steel-300 text-brand-600 focus:ring-brand-500 w-4 h-4"
              />
              <Filter className="w-3.5 h-3.5 text-steel-500" />
              Solo mostrar errores ({items.filter((i) => !i.acierto).length})
            </label>
          </div>
        </div>

        {itemsFiltrados.length === 0 ? (
          <div className="text-center py-10 border border-dashed border-steel-200 rounded-lg">
            <p className="text-sm text-steel-500">
              {soloErrores
                ? '¡Excelente! No hay errores registrados en el conjunto reservado.'
                : 'No hay mensajes en este conjunto.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm border-collapse">
              <thead>
                <tr className="border-b border-steel-200 bg-steel-50 text-xs text-steel-600 font-semibold uppercase tracking-wider">
                  <th className="py-3 px-4">Mensaje</th>
                  <th className="py-3 px-3">Intención Real</th>
                  <th className="py-3 px-3">Predicción</th>
                  <th className="py-3 px-3">Probabilidad</th>
                  <th className="py-3 px-3">Resultado</th>
                  <th className="py-3 px-3">Etiquetado por</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-steel-100">
                {itemsFiltrados.map((item) => {
                  const realInfo = INTENT_INFO[item.intencion_real];
                  const predInfo = INTENT_INFO[item.intencion_predicha];
                  return (
                    <tr key={item.id} className="hover:bg-steel-50/50 transition-colors">
                      <td className="py-3 px-4 max-w-xs md:max-w-md font-sans text-navy-900">
                        <span className="line-clamp-2" title={item.mensaje_texto}>
                          {item.mensaje_texto}
                        </span>
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${
                            realInfo?.className || 'bg-steel-100 text-steel-800'
                          }`}
                        >
                          {realInfo?.label || `Clase ${item.intencion_real}`}
                        </span>
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${
                            predInfo?.className || 'bg-steel-100 text-steel-800'
                          }`}
                        >
                          {predInfo?.label || `Clase ${item.intencion_predicha}`}
                        </span>
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono text-xs font-medium text-steel-800">
                            {item.probabilidad !== null && item.probabilidad !== undefined
                              ? `${(item.probabilidad * 100).toFixed(1)}%`
                              : 'No registrado'}
                          </span>
                          {item.baja_confianza && (
                            <span
                              className="px-1.5 py-0.2 rounded text-[10px] font-semibold bg-amber-100 text-amber-800"
                              title="Baja confianza"
                            >
                              baja
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        {item.acierto ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            <Check className="w-3.5 h-3.5" /> Acierto
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-red-50 text-red-700 border border-red-200">
                            <X className="w-3.5 h-3.5" /> Error
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap text-xs text-steel-500 font-mono">
                        {item.etiquetado_por || 'No registrado'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
