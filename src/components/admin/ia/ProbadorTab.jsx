import React, { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import {
  Send,
  Sparkles,
  AlertTriangle,
  XCircle,
  HelpCircle,
  CheckCircle2,
  Clock,
  Cpu,
  Layers,
  Sliders,
  AlertCircle
} from 'lucide-react';
import { probarMensaje } from '../../../api/ml';
import { Button } from '../../ui/Button';
import { Textarea } from '../../ui/Textarea';
import { INTENT_INFO } from '../../../utils/intent';

const EJEMPLOS = [
  'mi pedido llegó con los tubos doblados, quiero que lo cambien',
  'quiero comprar 10 planchas',
  'cuanto cuesta el tubo cuadrado 40x40',
  'necesito precio y lo compro si me conviene',
];

export function ProbadorTab() {
  const [mensajeTexto, setMensajeTexto] = useState('');
  const [errorValidacion, setErrorValidacion] = useState(null);
  const [resultado, setResultado] = useState(null);

  const mutationProbar = useMutation({
    mutationFn: (vars) => probarMensaje(vars),
    onSuccess: (data) => {
      setResultado(data);
      setErrorValidacion(null);
    },
    onError: (err) => {
      let mensaje = 'Error al probar el mensaje.';
      if (err.response?.status === 422) {
        mensaje = err.response.data?.detail || 'El mensaje no cumple las validaciones de longitud.';
      } else if (err.response?.status === 429) {
        mensaje = 'Límite de solicitudes alcanzado. Por favor, espera un momento antes de volver a probar.';
      } else if (err.message === 'Network Error' || !err.response) {
        mensaje = 'Error de conexión con el servidor. Si está en Render, puede estar iniciando.';
      } else if (err.response?.data?.detail) {
        mensaje = err.response.data.detail;
      }
      setErrorValidacion(mensaje);
    },
  });

  const handleProbar = (e) => {
    e?.preventDefault();
    const trimmed = mensajeTexto.trim();

    if (!trimmed) {
      setErrorValidacion('El mensaje no puede estar vacío ni contener solo espacios.');
      return;
    }

    if (mensajeTexto.length > 500) {
      setErrorValidacion(`El mensaje no puede superar los 500 caracteres (${mensajeTexto.length}/500).`);
      return;
    }

    setErrorValidacion(null);
    mutationProbar.mutate({ mensaje_texto: mensajeTexto });
  };

  const setEjemplo = (texto) => {
    setMensajeTexto(texto);
    setErrorValidacion(null);
  };

  const charCount = mensajeTexto.length;
  const isTooLong = charCount > 500;

  return (
    <div className="space-y-6">
      {/* Caja del probador */}
      <section className="bg-white rounded-card border border-steel-200 p-6 shadow-sm">
        <div className="flex items-center justify-between gap-4 mb-2">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-brand-600" />
            <h2 className="text-base font-bold text-navy-900">Probador de Intención en Vivo</h2>
          </div>
          <span
            className={`text-xs font-mono font-bold ${
              isTooLong ? 'text-red-600' : charCount > 450 ? 'text-amber-600' : 'text-steel-500'
            }`}
          >
            {charCount}/500
          </span>
        </div>

        <p className="text-xs text-steel-600 mb-4">
          Ingresa un mensaje para evaluar cómo lo interpretará el modelo de lenguaje en el chat y qué acción ejecutará el sistema.
        </p>

        {/* Botones de ejemplo */}
        <div className="mb-4">
          <span className="text-[11px] font-bold text-steel-500 uppercase tracking-wide block mb-2">
            Mensajes de ejemplo rápido:
          </span>
          <div className="flex flex-wrap gap-2">
            {EJEMPLOS.map((ej, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setEjemplo(ej)}
                className="text-left text-xs bg-steel-50 hover:bg-steel-100 text-steel-700 hover:text-navy-900 px-3 py-1.5 rounded-btn border border-steel-200 transition-colors"
              >
                "{ej}"
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={handleProbar} className="space-y-3">
          <div>
            <Textarea
              rows={3}
              placeholder="Escribe el mensaje que simularás del cliente..."
              value={mensajeTexto}
              onChange={(e) => {
                setMensajeTexto(e.target.value);
                if (errorValidacion) setErrorValidacion(null);
              }}
              error={errorValidacion}
              className="resize-none"
            />
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
            <p className="text-[11px] text-steel-500 flex items-center gap-1.5">
              <HelpCircle className="w-3.5 h-3.5 text-steel-400 shrink-0" />
              <span>El probador no envía alertas ni crea conversaciones en la base de datos.</span>
            </p>

            <Button
              type="submit"
              onClick={handleProbar}
              variant="blue"
              size="md"
              icon={Send}
              isLoading={mutationProbar.isPending}
              disabled={mutationProbar.isPending}
            >
              Probar mensaje
            </Button>
          </div>
        </form>
      </section>

      {/* Resultados de la predicción */}
      {resultado && (
        <section className="bg-white rounded-card border border-steel-200 p-6 shadow-sm space-y-6 animate-fade-in">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-steel-100">
            <div>
              <span className="text-[11px] font-bold text-steel-500 uppercase tracking-wide block mb-1">
                Intención clasificada
              </span>
              <div className="flex items-center gap-3">
                <span
                  className={`text-2xl font-black capitalize ${
                    resultado.intencion_id === 2
                      ? 'text-red-700'
                      : resultado.intencion_id === 3
                      ? 'text-emerald-700'
                      : resultado.intencion_id === 1
                      ? 'text-blue-700'
                      : 'text-navy-900'
                  }`}
                >
                  {INTENT_INFO[resultado.intencion_id]?.label || resultado.intencion}
                </span>

                <span
                  className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-bold border ${
                    INTENT_INFO[resultado.intencion_id]?.className || 'bg-slate-100 text-slate-800'
                  }`}
                >
                  Clase {resultado.intencion_id}
                </span>
              </div>

              <p className="text-xs text-steel-600 mt-1 font-medium">{resultado.significado}</p>
            </div>

            {/* Avisos de respaldo y baja confianza */}
            <div className="flex flex-col gap-2 max-w-sm">
              {resultado.fuente === 'regla_respaldo' && (
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-btn text-xs text-slate-800 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-slate-600 shrink-0 mt-0.5" />
                  <div>
                    <strong className="font-bold">Regla determinista: </strong>
                    determinada por regla determinista de respaldo, no por el modelo estadístico.
                  </div>
                </div>
              )}

              {resultado.baja_confianza && (
                <div className="p-3 bg-amber-50 border border-amber-200 rounded-btn text-xs text-amber-900 flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <strong className="font-bold">El modelo no está seguro: </strong>
                    confianza por debajo del umbral de decisión ({resultado.umbral_usado}). Se atenderá como consulta general.
                  </div>
                </div>
              )}

              {!resultado.baja_confianza && resultado.fuente === 'modelo' && (
                <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-btn text-xs text-emerald-800 flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <div>
                    <strong className="font-bold">Predicción confiable: </strong>
                    superó el umbral configurado.
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Bloque: QUÉ DEBES HACER */}
          <div className="p-4 rounded-xl bg-steel-50/80 border border-steel-200">
            <span className="text-[11px] font-bold text-steel-500 uppercase tracking-wide block mb-1">
              Qué debes hacer tú (Administrador / Asesor)
            </span>
            <p className="text-sm font-semibold text-navy-900 leading-relaxed">
              {resultado.que_hacer}
            </p>
            <div className="mt-2 text-xs text-steel-600 font-mono">
              Acción en sistema: <span className="font-bold text-navy-800">{resultado.accion}</span>
            </div>
          </div>

          {/* Probabilidad y marca de umbral */}
          {resultado.probabilidad !== null && resultado.probabilidad !== undefined && (
            <div className="space-y-4">
              <div>
                <div className="flex justify-between items-center text-xs mb-1.5 font-bold">
                  <span className="text-steel-600">Confianza de la predicción</span>
                  <span className="text-navy-900 text-sm font-extrabold">
                    {(resultado.probabilidad * 100).toFixed(1)}%
                  </span>
                </div>

                {/* Barra con marca de umbral */}
                <div className="relative w-full h-4 bg-steel-100 rounded-full overflow-visible">
                  <div
                    style={{ width: `${Math.min(100, resultado.probabilidad * 100)}%` }}
                    className={`h-full rounded-full transition-all duration-300 ${
                      resultado.baja_confianza ? 'bg-amber-400' : 'bg-brand-600'
                    }`}
                  />
                  {/* Marca del umbral */}
                  <div
                    style={{ left: `${resultado.umbral_usado * 100}%` }}
                    className="absolute top-[-3px] bottom-[-3px] w-0.5 bg-navy-950 z-10"
                    title={`Umbral: ${(resultado.umbral_usado * 100).toFixed(0)}%`}
                  >
                    <span className="absolute bottom-full mb-1 -translate-x-1/2 text-[9px] font-mono font-bold bg-navy-900 text-white px-1 rounded">
                      {(resultado.umbral_usado * 100).toFixed(0)}%
                    </span>
                  </div>
                </div>
              </div>

              {/* Probabilidades de las 4 clases */}
              {resultado.probabilidades && resultado.probabilidades.length > 0 && (
                <div>
                  <span className="text-[11px] font-bold text-steel-500 uppercase tracking-wide block mb-2">
                    Distribución de probabilidades por clase:
                  </span>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {resultado.probabilidades.map((p) => (
                      <div
                        key={p.intencion_id}
                        className={`p-3 rounded-lg border text-xs ${
                          p.intencion_id === resultado.intencion_id
                            ? 'border-brand-500 bg-brand-50/50 font-bold'
                            : 'border-steel-200 bg-white'
                        }`}
                      >
                        <div className="text-steel-600 truncate">{p.intencion}</div>
                        <div className="text-base font-extrabold text-navy-900 mt-0.5">
                          {(p.probabilidad * 100).toFixed(1)}%
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Palabras que más pesaron */}
              {resultado.terminos_influyentes && resultado.terminos_influyentes.length > 0 && (
                <div>
                  <span className="text-[11px] font-bold text-steel-500 uppercase tracking-wide block mb-2">
                    Palabras que más influyeron en esta predicción:
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {resultado.terminos_influyentes.map((term, i) => (
                      <span
                        key={i}
                        className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-semibold bg-steel-100 text-navy-900 border border-steel-200"
                      >
                        {term}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Metadatos técnicos */}
          <div className="pt-4 border-t border-steel-100 flex flex-wrap items-center justify-between text-xs text-steel-500 gap-3 font-mono">
            <div>
              Versión: <span className="text-navy-900 font-bold">{resultado.modelo_version || 'No registrado'}</span> · 
              Umbral: <span className="text-navy-900 font-bold">{resultado.umbral_usado}</span> · 
              Fuente: <span className="text-navy-900 font-bold">{resultado.fuente}</span>
            </div>
            <div className="flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" />
              <span>{resultado.latencia_ms ? `${resultado.latencia_ms} ms` : '—'}</span>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
