// CÓDIGO EN ESPAÑOL

export interface Asignatura {
  id: string;
  nombre: string;
  grado: string;
  horasSemanales: number;
  color: string;
}

export interface Docente {
    id: string;
    nombre: string;
    horasMaximas: number;
    horarioPreferencial?: boolean;
    asignaturas?: string[];
}

export interface Grupo {
    id: string;
    nombre: string;
}

export type Dia = 'Lunes' | 'Martes' | 'Miércoles' | 'Jueves' | 'Viernes';

export interface BloqueHorario {
    id: string;
    hora: string;
}

// Representa una celda del horario, que contiene el ID de la asignatura, el ID del docente o "RECESO"
export type CeldaHorario = { asignaturaId: string; docenteId: string, fijo?: boolean } | 'RECESO' | null;

// Horario para un día específico. Las claves son los IDs de los bloques horarios.
export type HorarioDia = Record<string, CeldaHorario>;

// Horario completo para un grupo. Las claves son los IDs de los grupos.
export type HorarioGrupo = Record<Dia, HorarioDia>;

// Objeto que contiene los horarios para todos los grupos. Las claves son los IDs de los grupos.
export type Horario = Record<string, HorarioGrupo>;

// Asignación de docentes por materia para un grupo específico
export type AsignacionDocenteGrupo = Record<string, string>;

// Carga horaria para todos los grados
export type HorariosPorGrado = Record<string, Record<string, number>>;

// Estructura para las restricciones de los docentes
export interface RestriccionesDocente {
    diasNoDisponibles?: Dia[];
    bloquesProhibidos?: Partial<Record<Dia, string[]>>; // bloque.id
    maxClasesPorDia?: number;
}

export type Restricciones = Record<string, RestriccionesDocente>;

export interface Conflicto {
    tipo: string;
    docente: string;
    detalle: string;
}

export interface HorarioFijo {
    id: string;
    docenteId: string;
    grupoId: string;
    asignaturaId: string;
    dia: Dia;
    bloqueId: string;
}
