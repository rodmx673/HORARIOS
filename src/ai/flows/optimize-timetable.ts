
'use server';

/**
 * @fileOverview Flujo de optimización de horarios impulsado por IA.
 *
 * Este archivo define un flujo de Genkit que utiliza IA para optimizar horarios, reduciendo los huecos entre clases y encontrando la mejor disposición dadas las restricciones.
 * Exporta:
 * - `optimizeTimetable` - La función principal para activar la optimización del horario.
 * - `OptimizeTimetableInput` - El tipo de entrada para la función optimizeTimetable.
 * - `OptimizeTimetableOutput` - El tipo de salida para la función optimizeTimetable.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

// Define el esquema de entrada para el flujo optimizeTimetable
const OptimizeTimetableInputSchema = z.object({
  timetableData: z.string().describe('Cadena JSON que representa los datos del horario inicial, incluyendo asignaturas, docentes y el horario actual.'),
  constraints: z.string().describe('Cadena JSON que especifica las restricciones para la optimización del horario, como el máximo de clases por día, horarios fijos, límites de horas de los docentes y docentes con horario preferencial.'),
});
export type OptimizeTimetableInput = z.infer<typeof OptimizeTimetableInputSchema>;

// Define el esquema de salida para el flujo optimizeTimetable
const OptimizeTimetableOutputSchema = z.object({
  optimizedTimetableData: z.string().describe('Cadena JSON que representa los datos del horario optimizado con huecos reducidos y una mejor disposición.'),
  optimizationSummary: z.string().describe('Un resumen de las optimizaciones realizadas por la IA, incluyendo el número de huecos reducidos y cualquier cambio en la programación.'),
});
export type OptimizeTimetableOutput = z.infer<typeof OptimizeTimetableOutputSchema>;

// Define la función optimizeTimetable para envolver el flujo
export async function optimizeTimetable(input: OptimizeTimetableInput): Promise<OptimizeTimetableOutput> {
  return optimizeTimetableFlow(input);
}

// Define el prompt para que la IA optimice el horario
const optimizeTimetablePrompt = ai.definePrompt({
  name: 'optimizeTimetablePrompt',
  input: {schema: OptimizeTimetableInputSchema},
  output: {schema: OptimizeTimetableOutputSchema},
  prompt: `Eres un asistente de IA especializado en optimizar horarios escolares en español.

  Tu objetivo es reducir los huecos (horas libres) entre clases y encontrar la mejor disposición posible, respetando las restricciones dadas. Para los docentes marcados con "horarioPreferencial", la compactación del horario es de máxima prioridad.

  Aquí están los datos del horario inicial en formato JSON: {{{timetableData}}}

  Aquí están las restricciones para la optimización del horario en formato JSON: {{{constraints}}}

  Analiza los datos del horario y las restricciones. Genera un horario optimizado que minimice los huecos entre clases. El horario debe mantener la misma cantidad de horas para cada asignatura y respetar las horas máximas de cada docente. No puedes tener la misma asignatura dos veces en el mismo día para el mismo grupo. El receso ('RECESO') es fijo y no debe moverse. Un docente no puede estar en dos lugares al mismo tiempo (si se manejan múltiples grupos).

  Devuelve los datos del horario optimizado como una cadena JSON en el campo optimizedTimetableData. Además, proporciona un resumen de las optimizaciones que realizaste en español, incluyendo el número de huecos reducidos y cualquier cambio en la programación, en el campo optimizationSummary.

  Asegúrate de que el JSON devuelto sea analizable (parseable). El JSON de salida debe tener la misma estructura que el de entrada (un objeto donde cada celda tiene asignaturaId y docenteId).
  `,
});

// Define el flujo de Genkit para optimizar el horario
const optimizeTimetableFlow = ai.defineFlow(
  {
    name: 'optimizeTimetableFlow',
    inputSchema: OptimizeTimetableInputSchema,
    outputSchema: OptimizeTimetableOutputSchema,
  },
  async input => {
    const {output} = await optimizeTimetablePrompt(input);
    return output!;
  }
);
