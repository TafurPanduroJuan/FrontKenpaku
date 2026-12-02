// Intención del mensaje según el modelo de ML. 0 consulta, 1 cotización, 2 reclamo, 3 compra.
export const INTENT_UMBRAL = 0.5;

export const INTENT_INFO = {
  0: { label: 'Consulta', className: 'bg-slate-100 text-slate-700 border-slate-200' },
  1: { label: 'Cotización', className: 'bg-blue-100 text-blue-800 border-blue-200' },
  2: { label: 'Reclamo', className: 'bg-red-100 text-red-800 border-red-200' },
  3: { label: 'Compra', className: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
};

export const INTENT_NEGOCIO = {
  0: { significado: 'Consulta general', que_hacer: 'El asesor virtual responde. No necesitas hacer nada.' },
  1: { significado: 'El cliente pide precio o cotización', que_hacer: 'Ofrece una proforma (acción manual).' },
  2: { significado: 'Posible reclamo o problema con un producto o pedido', que_hacer: 'Contacta al cliente hoy; se envió alerta a Telegram.' },
  3: { significado: 'El cliente quiere comprar', que_hacer: 'Contacta al cliente para cerrar la venta; se envió alerta prioritaria.' },
};
export const NEGOCIO_BAJA_CONFIANZA = {
  significado: 'El modelo no está seguro',
  que_hacer: 'Se atiende como consulta general. Revísalo en la Cola de revisión.',
};

// Prioridad para resumir una conversación: lo que requiere acción humana primero.
const PRIORIDAD = [2, 3, 1, 0];

/**
 * Intención dominante de una conversación a partir de sus mensajes de cliente.
 * Ignora mensajes sin predicción (chats anteriores al modelo) o con confianza menor al umbral.
 * Devuelve { id, prob } o null si no hay ninguna predicción confiable.
 */
export function resumirIntencion(mensajes = []) {
  const validos = mensajes.filter((m) => {
    const umbral = m.umbral_usado !== null && m.umbral_usado !== undefined ? Number(m.umbral_usado) : INTENT_UMBRAL;
    return (
      m.rol === 'user' &&
      m.intencion_modelo !== null &&
      m.intencion_modelo !== undefined &&
      Number(m.probabilidad_modelo) >= umbral &&
      INTENT_INFO[m.intencion_modelo]
    );
  });
  for (const id of PRIORIDAD) {
    const delClase = validos.filter((m) => m.intencion_modelo === id);
    if (delClase.length) {
      return { id, prob: Math.max(...delClase.map((m) => Number(m.probabilidad_modelo))) };
    }
  }
  return null;
}
