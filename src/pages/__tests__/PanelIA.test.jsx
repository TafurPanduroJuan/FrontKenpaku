import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { PanelIA } from '../admin/PanelIA';
import * as mlApi from '../../api/ml';

vi.mock('../../api/ml', () => ({
  getModeloInfo: vi.fn(),
  updateConfiguracion: vi.fn(),
  probarMensaje: vi.fn(),
  getDistribucion: vi.fn(),
  getReservados: vi.fn(),
  getColaRevision: vi.fn(),
  guardarEtiqueta: vi.fn(),
  getEtiquetasResumen: vi.fn(),
  exportarEtiquetasCsv: vi.fn(),
  getPredicciones: vi.fn(),
}));

function renderPanelIA() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <PanelIA />
      </MemoryRouter>
    </QueryClientProvider>
  );
}

describe('PanelIA Admin Page', () => {
  beforeEach(() => {
    vi.clearAllMocks();

    // Defaults for standard happy path
    mlApi.getModeloInfo.mockResolvedValue({
      estado: 'activo',
      modelo: 'MultinomialNB_Intent_Classifier',
      version: 'a1b2c3d4e5f6',
      fecha_entrenamiento: null, // "No registrado"
      f1_macro_prueba: 0.924,
      accuracy_prueba: 0.941,
      filas_entrenamiento: 850,
      filas_prueba: 150,
      umbral_confianza: 0.55,
      umbral_por_defecto: 0.50,
      umbral_revision: 0.80,
      librerias: { sklearn: '1.4.0', pandas: '2.2.0', numpy: '1.26.0' },
      advertencia: 'Modelo entrenado en datos preliminares.',
      acciones: [
        {
          intencion_id: 0,
          intencion: 'consulta',
          accion: 'responder_rag',
          significado: 'Pregunta general',
          que_hacer: 'Proveer información de catálogo',
        },
      ],
    });

    mlApi.getDistribucion.mockResolvedValue({
      zona: 'America/Lima',
      items: [
        {
          fecha: '2026-11-20',
          consulta: 10,
          cotizacion: 5,
          reclamo: 1,
          compra: 2,
          baja_confianza: 2,
          sin_prediccion: 0,
        },
      ],
    });

    mlApi.getReservados.mockResolvedValue({
      estado: 'valido',
      motivo: 'Evaluación completada',
      modelo_version: 'a1b2c3d4e5f6',
      umbral_usado: 0.55,
      total: 20,
      aciertos: 18,
      matriz: [
        [5, 0, 0, 0],
        [0, 5, 0, 0],
        [1, 0, 4, 0],
        [0, 1, 0, 4],
      ],
      etiquetas_pendientes_validacion: 1,
      items: [
        {
          id: 'res-1',
          mensaje_texto: 'necesito factura por favor',
          intencion_real: 0,
          intencion_predicha: 0,
          probabilidad: 0.91,
          baja_confianza: false,
          acierto: true,
          etiquetado_por: 'admin@kenpaku.com',
        },
        {
          id: 'res-2',
          mensaje_texto: 'el producto llego roto',
          intencion_real: 2,
          intencion_predicha: 0,
          probabilidad: 0.42,
          baja_confianza: true,
          acierto: false,
          etiquetado_por: 'admin@kenpaku.com',
        },
      ],
    });

    mlApi.getColaRevision.mockResolvedValue({
      items: [
        {
          chat_log_id: 'chat-uuid-1',
          id_conversacion: 'conv-100',
          timestamp: '2026-11-28T18:00:00Z',
          mensaje_texto: 'quiero cotizar 100 tubos de 2 pulgadas',
          intencion_modelo: 1,
          probabilidad_modelo: 0.65,
          intencion_regla: 1,
          modelo_version: 'a1b2c3d4e5f6',
        },
      ],
      total: 1,
      page: 1,
      page_size: 10,
    });

    mlApi.getEtiquetasResumen.mockResolvedValue({
      total: 4,
      por_clase: { 0: 1, 1: 2, 2: 1, 3: 0 },
    });

    mlApi.getPredicciones.mockResolvedValue({
      items: [
        {
          id: 'pred-1',
          created_at: '2026-11-28T18:30:00Z',
          origen: 'chat',
          mensaje_texto: 'tienen stock de planchas?',
          timestamp_entrada: '2026-11-28 18:30:00',
          intencion_id: 0,
          probabilidad: 0.88,
          baja_confianza: false,
          accion: 'responder_rag',
          modelo_version: 'a1b2c3d4e5f6',
          umbral_usado: 0.55,
          fuente: 'modelo',
          latencia_ms: 12.4,
        },
      ],
      total: 1,
      page: 1,
      page_size: 15,
    });
  });

  describe('Pestaña Resumen', () => {
    it('muestra ficha del modelo, "No registrado" para campos nulos y aviso de F1', async () => {
      renderPanelIA();

      // Verificar título principal
      expect(screen.getByText('Panel IA')).toBeDefined();

      // Esperar a que cargue la información del modelo
      await waitFor(() => {
        expect(screen.getByText('MultinomialNB_Intent_Classifier')).toBeDefined();
      });

      // Versión del modelo
      expect(screen.getByText('a1b2c3d4e5f6')).toBeDefined();

      // Fecha de entrenamiento es null -> debe decir "No registrado"
      expect(screen.getByText('No registrado')).toBeDefined();

      // F1 y exactitud en porcentaje
      expect(screen.getByText('92.4%')).toBeDefined();
      expect(screen.getByText('94.1%')).toBeDefined();

      // Mensaje aclaratorio de F1
      expect(
        screen.getByText(/Medido en la partición de prueba; no garantiza ese resultado con chats reales/i)
      ).toBeDefined();

      // Advertencia visible
      expect(screen.getByText('Modelo entrenado en datos preliminares.')).toBeDefined();
    });

    it('muestra aviso de servidor despertando si la carga tarda', () => {
      mlApi.getModeloInfo.mockReturnValueOnce(new Promise(() => {}));

      renderPanelIA();

      expect(
        screen.getByText(/el servidor de Render puede estar despertando/i)
      ).toBeDefined();
    });

    it('maneja error de red con mensaje y botón Reintentar', async () => {
      mlApi.getModeloInfo.mockRejectedValueOnce(new Error('Network Error'));

      renderPanelIA();

      await waitFor(() => {
        expect(screen.getByText(/No se pudo cargar la información del modelo/i)).toBeDefined();
      });

      const botonReintentar = screen.getByRole('button', { name: /Reintentar/i });
      expect(botonReintentar).toBeDefined();

      // Reintentar exitoso
      mlApi.getModeloInfo.mockResolvedValueOnce({
        estado: 'activo',
        modelo: 'Modelo_Recuperado',
        version: 'fff111',
        fecha_entrenamiento: null,
        f1_macro_prueba: 0.8,
        accuracy_prueba: 0.8,
        filas_entrenamiento: 100,
        filas_prueba: 20,
        umbral_confianza: 0.5,
        umbral_por_defecto: 0.5,
        umbral_revision: 0.8,
        librerias: { sklearn: '1.4' },
        advertencia: null,
        acciones: [],
      });

      fireEvent.click(botonReintentar);

      await waitFor(() => {
        expect(screen.getByText('Modelo_Recuperado')).toBeDefined();
      });
    });
  });

  describe('Pestaña Probador', () => {
    it('valida en cliente mensaje vacío o solo espacios y NO llama a la API', async () => {
      renderPanelIA();

      // Navegar a la pestaña Probador
      fireEvent.click(screen.getByRole('button', { name: /Probador/i }));

      const botonProbar = screen.getByRole('button', { name: /Probar mensaje/i });
      fireEvent.click(botonProbar);

      // No debe llamar a la API
      expect(mlApi.probarMensaje).not.toHaveBeenCalled();

      // Error en español según especificación
      expect(
        screen.getByText('Escribe un mensaje antes de probar.')
      ).toBeDefined();

      // Probar solo espacios
      const textarea = screen.getByPlaceholderText(/Escribe el mensaje que simularás del cliente/i);
      fireEvent.change(textarea, { target: { value: '     ' } });
      fireEvent.click(botonProbar);

      expect(mlApi.probarMensaje).not.toHaveBeenCalled();
      expect(
        screen.getByText('Escribe un mensaje antes de probar.')
      ).toBeDefined();
    });

    it('valida en cliente mensaje de más de 500 caracteres y NO llama a la API', async () => {
      renderPanelIA();

      fireEvent.click(screen.getByRole('button', { name: /Probador/i }));

      const textarea = screen.getByPlaceholderText(/Escribe el mensaje que simularás del cliente/i);
      const textoLargo = 'a'.repeat(501);
      fireEvent.change(textarea, { target: { value: textoLargo } });

      const botonProbar = screen.getByRole('button', { name: /Probar mensaje/i });
      fireEvent.click(botonProbar);

      expect(mlApi.probarMensaje).not.toHaveBeenCalled();
      expect(
        screen.getByText(/El mensaje excede los 500 caracteres permitidos/i)
      ).toBeDefined();
    });

    it('ejecuta predicción normal y muestra resultados, baja confianza y regla de respaldo', async () => {
      mlApi.probarMensaje.mockResolvedValueOnce({
        intencion_id: 1,
        intencion: 'cotizacion',
        probabilidad: 0.45,
        baja_confianza: true,
        accion: 'derivar_ventas',
        modelo_version: 'a1b2c3d4e5f6',
        umbral_usado: 0.50,
        fuente: 'regla_respaldo',
        latencia_ms: 15.2,
        probabilidades: [
          { intencion_id: 0, intencion: 'consulta', probabilidad: 0.2 },
          { intencion_id: 1, intencion: 'cotizacion', probabilidad: 0.45 },
          { intencion_id: 2, intencion: 'reclamo', probabilidad: 0.15 },
          { intencion_id: 3, intencion: 'compra', probabilidad: 0.2 },
        ],
        terminos_influyentes: ['precio', 'tubos'],
        significado: 'Solicitud de cotización de productos.',
        que_hacer: 'Derivar conversación al equipo comercial.',
      });

      renderPanelIA();
      fireEvent.click(screen.getByRole('button', { name: /Probador/i }));

      const textarea = screen.getByPlaceholderText(/Escribe el mensaje que simularás del cliente/i);
      fireEvent.change(textarea, { target: { value: 'cuanto cuestan los tubos' } });

      const botonProbar = screen.getByRole('button', { name: /Probar mensaje/i });
      fireEvent.click(botonProbar);

      await waitFor(() => {
        expect(mlApi.probarMensaje).toHaveBeenCalledWith({
          mensaje_texto: 'cuanto cuestan los tubos',
        });
      });

      // Verificar que muestra la intención y porcentaje
      await waitFor(() => {
        expect(screen.getByText('Cotización')).toBeDefined();
      });

      // Aviso de baja confianza según especificación
      expect(screen.getByText(/El modelo no está seguro/i)).toBeDefined();

      // Aviso de regla de respaldo según especificación
      expect(screen.getByText(/resultado por regla de respaldo/i)).toBeDefined();

      // Términos influyentes
      expect(screen.getByText('precio')).toBeDefined();
      expect(screen.getByText('tubos')).toBeDefined();
    });
  });

  describe('Pestaña Mensajes Reservados', () => {
    it('cuando estado no es valido muestra tarjeta explicativa y NO muestra métricas ni matriz', async () => {
      mlApi.getReservados.mockResolvedValueOnce({
        estado: 'no_valido',
        motivo: 'El conjunto reservado tiene discrepancias de formato.',
      });

      renderPanelIA();
      fireEvent.click(screen.getByRole('button', { name: /Mensajes reservados/i }));

      await waitFor(() => {
        expect(screen.getByText('Conjunto reservado no válido')).toBeDefined();
        expect(
          screen.getByText('El conjunto reservado tiene discrepancias de formato.')
        ).toBeDefined();
      });

      // PROHIBIDO mostrar métricas o matriz
      expect(screen.queryByText(/Matriz de confusión/i)).toBeNull();
      expect(screen.queryByText(/Aciertos sobre conjunto reservado/i)).toBeNull();
    });

    it('cuando estado es valido muestra "Aciertos X de N", matriz 4x4 y alerta de pendientes', async () => {
      renderPanelIA();
      fireEvent.click(screen.getByRole('button', { name: /Mensajes reservados/i }));

      await waitFor(() => {
        expect(screen.getByText('18 de 20')).toBeDefined();
      });

      // Alerta de pendientes
      expect(screen.getByText(/1 etiqueta aún sin validación del equipo/i)).toBeDefined();

      // Matriz de confusión
      expect(screen.getByText(/Matriz de confusión \(4x4\)/i)).toBeDefined();

      // Tabla y filtro solo errores
      expect(screen.getByText('necesito factura por favor')).toBeDefined();
      expect(screen.getByText('el producto llego roto')).toBeDefined();

      const checkboxSoloErrores = screen.getByLabelText(/Solo mostrar errores/i);
      fireEvent.click(checkboxSoloErrores);

      // Ahora solo debe mostrar el error
      expect(screen.queryByText('necesito factura por favor')).toBeNull();
      expect(screen.getByText('el producto llego roto')).toBeDefined();
    });
  });

  describe('Pestaña Cola de Revisión', () => {
    it('permite filtrar, muestra aviso de no reentrenamiento y abre modal de etiquetado', async () => {
      mlApi.guardarEtiqueta.mockResolvedValueOnce({ ok: true });

      renderPanelIA();
      fireEvent.click(screen.getByRole('button', { name: /Cola de revisión/i }));

      await waitFor(() => {
        expect(screen.getByText('quiero cotizar 100 tubos de 2 pulgadas')).toBeDefined();
      });

      expect(screen.getByText(/Etiquetar no cambia el modelo/i)).toBeDefined();

      // Abrir modal de etiquetado
      const botonEtiquetar = screen.getByRole('button', { name: /Etiquetar/i });
      fireEvent.click(botonEtiquetar);

      // Modal title y texto de advertencia de datos personales
      expect(screen.getByText('Etiquetar mensaje para reentrenamiento')).toBeDefined();
      expect(screen.getByText(/Borra nombres u otros datos personales/i)).toBeDefined();

      // Guardar sin elegir clase falla con validación
      const botonGuardar = screen.getByRole('button', { name: /Guardar etiqueta/i });
      fireEvent.click(botonGuardar);

      expect(
        screen.getByText('Debes seleccionar la intención real (gold standard).')
      ).toBeDefined();

      // Seleccionar opción Cotización (id 1)
      const opcionCotizacion = screen.getByRole('button', { name: /Cotización/i });
      fireEvent.click(opcionCotizacion);

      fireEvent.click(botonGuardar);

      await waitFor(() => {
        expect(mlApi.guardarEtiqueta).toHaveBeenCalledWith(
          expect.objectContaining({
            chat_log_id: 'chat-uuid-1',
            intencion_gold: 1,
            mensaje_texto_revisado: 'quiero cotizar 100 tubos de 2 pulgadas',
          })
        );
      });
    });

    it('muestra texto específico de estado vacío cuando el filtro es baja_confianza', async () => {
      mlApi.getColaRevision.mockResolvedValueOnce({
        items: [],
        total: 0,
        page: 1,
        page_size: 10,
      });

      renderPanelIA();
      fireEvent.click(screen.getByRole('button', { name: /Cola de revisión/i }));

      await waitFor(() => {
        expect(
          screen.getByText(/No hay mensajes bajo el umbral de revisión. Revisa 'Todos'/i)
        ).toBeDefined();
      });
    });
  });

  describe('Pestaña Registro', () => {
    it('muestra tabla de predicciones y abre modal con detalle', async () => {
      renderPanelIA();
      fireEvent.click(screen.getByRole('button', { name: /Registro/i }));

      await waitFor(() => {
        expect(screen.getByText('tienen stock de planchas?')).toBeDefined();
      });

      // Hacer clic en la fila para abrir detalle
      const fila = screen.getByText('tienen stock de planchas?');
      fireEvent.click(fila);

      await waitFor(() => {
        expect(screen.getByText('Detalle de predicción registrada')).toBeDefined();
        expect(screen.getByText(/2026-11-28 18:30:00/i)).toBeDefined();
      });
    });
  });

  describe('Modo mock', () => {
    it('muestra aviso de que el Panel IA requiere el backend real si VITE_USE_MOCKS es true', () => {
      vi.stubEnv('VITE_USE_MOCKS', 'true');
      renderPanelIA();
      expect(screen.getByText('El Panel IA requiere el backend real')).toBeDefined();
      vi.unstubAllEnvs();
    });
  });
});
