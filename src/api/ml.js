import { apiClient } from './client';

export async function getModeloInfo() {
  const { data } = await apiClient.get('/admin/ml/modelo');
  return data;
}

export async function updateConfiguracion({ umbral_confianza, umbral_revision }) {
  const { data } = await apiClient.put('/admin/ml/configuracion', {
    umbral_confianza,
    umbral_revision,
  });
  return data;
}

export async function probarMensaje({ mensaje_texto }) {
  const { data } = await apiClient.post('/admin/ml/probar', {
    mensaje_texto,
  });
  return data;
}

export async function getDistribucion(dias = 14) {
  const { data } = await apiClient.get('/admin/ml/distribucion', {
    params: { dias },
  });
  return data;
}

export async function getReservados() {
  const { data } = await apiClient.get('/admin/ml/reservados');
  return data;
}

export async function getColaRevision({ filtro = 'baja_confianza', page = 1, page_size = 20 } = {}) {
  const { data } = await apiClient.get('/admin/ml/cola', {
    params: { filtro, page, page_size },
  });
  return data;
}

export async function guardarEtiqueta({ chat_log_id, intencion_gold, mensaje_texto_revisado = null, nota = null }) {
  const { data } = await apiClient.post('/admin/ml/etiquetas', {
    chat_log_id,
    intencion_gold,
    mensaje_texto_revisado,
    nota,
  });
  return data;
}

export async function getEtiquetasResumen() {
  const { data } = await apiClient.get('/admin/ml/etiquetas/resumen');
  return data;
}

export async function exportarEtiquetasCsv() {
  const response = await apiClient.get('/admin/ml/etiquetas/exportar', {
    responseType: 'blob',
  });
  return response.data;
}

export async function getPredicciones({ page = 1, page_size = 20, origen = null } = {}) {
  const params = { page, page_size };
  if (origen) {
    params.origen = origen;
  }
  const { data } = await apiClient.get('/admin/ml/predicciones', {
    params,
  });
  return data;
}
