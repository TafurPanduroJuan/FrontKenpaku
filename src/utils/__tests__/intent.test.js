import { describe, it, expect } from 'vitest';
import { resumirIntencion } from '../intent';

const user = (intencion_modelo, probabilidad_modelo) => ({ rol: 'user', intencion_modelo, probabilidad_modelo });

describe('resumirIntencion', () => {
  it('prioriza reclamo sobre compra, cotización y consulta', () => {
    expect(resumirIntencion([user(0, 0.9), user(3, 0.95), user(2, 0.8)])).toEqual({ id: 2, prob: 0.8 });
    expect(resumirIntencion([user(0, 0.9), user(1, 0.7), user(3, 0.6)])).toEqual({ id: 3, prob: 0.6 });
  });

  it('ignora chats anteriores al modelo (sin predicción)', () => {
    expect(resumirIntencion([user(null, null), user(undefined, undefined)])).toBeNull();
  });

  it('ignora predicciones de baja confianza y mensajes del asistente', () => {
    expect(resumirIntencion([user(2, 0.4)])).toBeNull();
    expect(resumirIntencion([{ rol: 'assistant', intencion_modelo: 2, probabilidad_modelo: 0.99 }])).toBeNull();
  });

  it('toma la mayor confianza dentro de la misma clase', () => {
    expect(resumirIntencion([user(1, 0.6), user(1, 0.93)])).toEqual({ id: 1, prob: 0.93 });
  });

  it('respeta umbral_usado si está presente por mensaje (alto, bajo y null)', () => {
    // con umbral_usado alto (0.85), probabilidad 0.70 es baja confianza -> null
    expect(
      resumirIntencion([
        { rol: 'user', intencion_modelo: 2, probabilidad_modelo: 0.70, umbral_usado: 0.85 },
      ])
    ).toBeNull();

    // con umbral_usado bajo (0.60), probabilidad 0.70 es válida
    expect(
      resumirIntencion([
        { rol: 'user', intencion_modelo: 2, probabilidad_modelo: 0.70, umbral_usado: 0.60 },
      ])
    ).toEqual({ id: 2, prob: 0.70 });

    // con umbral_usado null o undefined, usa INTENT_UMBRAL por defecto (0.50)
    expect(
      resumirIntencion([
        { rol: 'user', intencion_modelo: 2, probabilidad_modelo: 0.45, umbral_usado: null },
      ])
    ).toBeNull();

    expect(
      resumirIntencion([
        { rol: 'user', intencion_modelo: 2, probabilidad_modelo: 0.55, umbral_usado: null },
      ])
    ).toEqual({ id: 2, prob: 0.55 });
  });
});
