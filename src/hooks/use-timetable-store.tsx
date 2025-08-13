// CÓDIGO EN ESPAÑOL
'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { v4 as uuidv4 } from 'uuid';
import { useToast } from '@/hooks/use-toast';
import { 
    type Asignatura, 
    type Grupo, 
    type Horario, 
    type Dia, 
    type BloqueHorario,
    type Docente,
    type Restricciones,
    type RestriccionesDocente,
    type Conflicto,
    type HorarioFijo,
    type AsignacionDocenteGrupo,
    type CeldaHorario
} from '@/types';
import { optimizeTimetable as optimizeTimetableFlow } from '@/ai/flows/optimize-timetable';

// Definición de la interfaz para el estado del gestor de horarios.
export interface TimetableStore {
  isLoaded: boolean;
  asignaturas: Record<string, Asignatura>;
  agregarAsignatura: (data: Omit<Asignatura, 'id'>) => boolean;
  editarAsignatura: (asignaturaId: string, data: Partial<Omit<Asignatura, 'id'>>) => boolean;
  eliminarAsignatura: (asignaturaId: string) => void;
  docentes: Record<string, Docente>;
  agregarDocente: (docente: Omit<Docente, 'id' | 'asignaturas'> & { id: string; asignaturas?: string[] }) => boolean;
  eliminarDocente: (id: string) => void;
  actualizarDocente: (docenteId: string, data: Partial<Omit<Docente, 'id'>>) => void;
  grupos: Grupo[];
  agregarGrupo: (grupo: Omit<Grupo, 'id'>) => void;
  eliminarGrupo: (id: string) => void;
  horario: Horario;
  setHorario: (horario: Horario | ((prev: Horario) => Horario)) => void;
  grupoSeleccionado: string | null;
  setGrupoSeleccionado: (grupoId: string | null) => void;
  docenteSeleccionado: string | null;
  setDocenteSeleccionado: (docenteId: string | null) => void;
  generarHorario: () => void;
  optimizarHorario: () => void;
  limpiarHorario: () => void;
  resetAllData: () => void;
  copiarHorario: (grupoOrigenId: string, grupoDestinoId: string) => void;
  copiarHorarioEntreGrados: (gradoOrigen: string, gradoDestino: string) => void;
  isGenerating: boolean;
  isOptimizing: boolean;
  dias: Dia[];
  bloquesHorarios: BloqueHorario[];
  restricciones: Restricciones;
  actualizarRestricciones: (docenteId: string, nuevasRestricciones: RestriccionesDocente) => void;
  conflictos: Conflicto[];
  showConflictDialog: boolean;
  hideConflictDialog: () => void;
  horariosFijos: HorarioFijo[];
  agregarHorarioFijo: (horarioFijo: Omit<HorarioFijo, 'id'>) => boolean;
  editarHorarioFijo: (id: string, data: Omit<HorarioFijo, 'id'>) => boolean;
  eliminarHorarioFijo: (id: string) => void;
  asignacionDocentes: Record<string, AsignacionDocenteGrupo>;
  actualizarAsignacionDocente: (grupoId: string, asignaturaNombre: string, docenteId: string) => void;
  agregarAsignacionDocente: (grupoId: string, asignaturaNombre: string, docenteId: string) => void;
  eliminarAsignacionDocente: (grupoId: string, asignaturaNombre: string) => void;
  validateTeacherHours: (docenteId: string, tempAsignaciones?: Record<string, AsignacionDocenteGrupo>) => boolean;
  horasObjetivoPorGrado: Record<string, number>;
  setHorasObjetivoPorGrado: (grado: string, horas: number) => void;
  obtenerColorMateria: (nombreMateria: string) => string;
}

// Datos iniciales de la aplicación.
const DIAS: Dia[] = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes'];
const BLOQUES_HORARIOS: BloqueHorario[] = [
  { id: 'bh1', hora: '7:00 – 7:50' },
  { id: 'bh2', hora: '7:50 – 8:40' },
  { id: 'bh3', hora: '8:40 – 9:30' },
  { id: 'bh4', hora: '9:30 – 10:00' }, // Receso
  { id: 'bh5', hora: '10:00 – 10:50' },
  { id: 'bh6', hora: '10:50 – 11:40' },
  { id: 'bh7', hora: '11:40 – 12:30' },
  { id: 'bh8', hora: '12:30 – 13:20' },
];

const useLocalStorage = <T,>(key: string, initialValue: T): [T, (value: T | ((val: T) => T)) => void, boolean] => {
    const [isLoaded, setIsLoaded] = useState(false);

    const [storedValue, setStoredValue] = useState<T>(() => {
        if (typeof window === 'undefined') {
            return initialValue;
        }
        try {
            const item = window.localStorage.getItem(key);
            if (item) {
                return JSON.parse(item);
            }
        } catch (error) {
            console.error(`Error parsing localStorage key “${key}”:`, error);
        }
        return initialValue;
    });

    useEffect(() => {
        setIsLoaded(true);
    }, []);

    const setValue = useCallback((value: T | ((val: T) => T)) => {
        try {
            const valueToStore = value instanceof Function ? value(storedValue) : value;
            setStoredValue(valueToStore);
            if (typeof window !== 'undefined') {
                window.localStorage.setItem(key, JSON.stringify(valueToStore));
            }
        } catch (error) {
            console.error(`Error setting localStorage key “${key}”:`, error);
        }
    }, [key, storedValue]);

    return [storedValue, setValue, isLoaded];
};


export const useTimetableStore = (): TimetableStore => {
  const { toast } = useToast();
  
  const initialAsignaturas = useMemo(() => ({}), []);
  const initialDocentes = useMemo(() => ({
    'AMRH': { id: 'AMRH', nombre: 'Ana María Rodríguez Hernández', horasMaximas: 30, asignaturas: [] },
    'CFRM': { id: 'CFRM', nombre: 'Carlos Francisco Romero Mendoza', horasMaximas: 27, asignaturas: [] },
    'MYSL': { id: 'MYSL', nombre: 'Miriam Yanet Serna Lince', horasMaximas: 9, asignaturas: [] },
    'NAGH': { id: 'NAGH', nombre: 'Nelly Aimee González Hernández', horasMaximas: 20, asignaturas: [] },
    'DEMT': { id: 'DEMT', nombre: 'Dominga Elizabeth Moreno Torres', horasMaximas: 6, asignaturas: [] },
    'ARCM': { id: 'ARCM', nombre: 'Adrián Rolando Contreras Martínez', horasMaximas: 20, horarioPreferencial: true, asignaturas: [] },
    'MSFG': { id: 'MSFG', nombre: 'María del Sagrario Figueroa Godines', horasMaximas: 27, asignaturas: [] },
    'THRR': { id: 'THRR', nombre: 'Tamara Hussaila Rodriguez Rojas', horasMaximas: 5, asignaturas: [] },
    'EEDA': { id: 'EEDA', nombre: 'Estela Etiene Del Ángel', horasMaximas: 22, asignaturas: [] },
    'JAcHB': { id: 'JAcHB', nombre: 'Juana Alicia Chao Bautista', horasMaximas: 7, asignaturas: [] },
    'AAHS': { id: 'AAHS', nombre: 'Arantxa Anahí Hernández Suarez', horasMaximas: 35, asignaturas: [] },
    'AVAR': { id: 'AVAR', nombre: 'Annel Verónica Aguilar Rosas', horasMaximas: 16, asignaturas: [] },
    'DDJ': { id: 'DDJ', nombre: 'Dionisio Díaz Juárez', horasMaximas: 18, asignaturas: [] },
    'DACZ': { id: 'DACZ', nombre: 'Diana Angélica Castillo Zamora', horasMaximas: 16, asignaturas: [] },
    'AR': { id: 'AR', nombre: 'Arturo Ruiz', horasMaximas: 12, asignaturas: [] },
    'DDT': { id: 'DDT', nombre: 'David Domínguez Torres', horasMaximas: 26, asignaturas: [] },
    'ESC': { id: 'ESC', nombre: 'Eber Salinas Coronel', horasMaximas: 17, asignaturas: [] },
    'MRAD': { id: 'MRAD', nombre: 'María del Rosario Arteaga Díaz', horasMaximas: 10, asignaturas: [] },
    'GDJ': { id: 'GDJ', nombre: 'Guillermina Díaz Juárez', horasMaximas: 15, asignaturas: [] },
    'NGGR': { id: 'NGGR', nombre: 'Nereyda Guadalupe González Reyes', horasMaximas: 33, asignaturas: [] },
    'MSPG': { id: 'MSPG', nombre: 'Miriam Salgado Preciado González', horasMaximas: 12, asignaturas: [] },
    'JAAZ': { id: 'JAAZ', nombre: 'Juan Antonio Acosta Zamarripa', horasMaximas: 3, asignaturas: [] },
    'JCCH': { id: 'JCCH', nombre: 'José Carlos Chávez Hinojosa', horasMaximas: 17, asignaturas: [] },
    'MEDA': { id: 'MEDA', nombre: 'Mariesteban Etienne Del Ángel', horasMaximas: 22, asignaturas: [] },
    'EMP': { id: 'EMP', nombre: 'Elizabeth Martínez Pacheco', horasMaximas: 19, asignaturas: [] },
    'MGFR': { id: 'MGFR', nombre: 'María Guadalupe Flores Rodríguez', horasMaximas: 30, asignaturas: [] },
    'SPPT': { id: 'SPPT', nombre: 'Samuel Parra Pineda Torres', horasMaximas: 18, asignaturas: [] },
    'IRS': { id: 'IRS', nombre: 'Iliana Rodríguez Santos', horasMaximas: 6, asignaturas: [] },
    'JLT': { id: 'JLT', nombre: 'Julio Lira Torres', horasMaximas: 9, asignaturas: [] },
    'CDA': { id: 'CDA', nombre: 'Cristhian David Alvarado', horasMaximas: 9, asignaturas: [] },
    'MdLCH': { id: 'MdLCH', nombre: 'María de la Luz Correa Hernández', horasMaximas: 9, asignaturas: [] },
    'IVA': { id: 'IVA', nombre: 'Ivan Vergara Arteaga', horasMaximas: 3, asignaturas: [] },
    'JAHS': { id: 'JAHS', nombre: 'Juan Alberto Hernández Salgado', horasMaximas: 18, asignaturas: [] },
    'SEBA': { id: 'SEBA', nombre: 'Sergio Barcenas Arellano', horasMaximas: 20, asignaturas: [] },
    'RELC': { id: 'RELC', nombre: 'Rosa Élida Lépez Cerecedo', horasMaximas: 30, asignaturas: [] },
    'MJGF': { id: 'MJGF', nombre: 'María de Jesús Gómez Figueroa', horasMaximas: 12, asignaturas: [] },
    'AMG': { id: 'AMG', nombre: 'Abigail Montellano González', horasMaximas: 12, asignaturas: [] },
    'MBTV': { id: 'MBTV', nombre: 'Martha Beatriz Torres Vázquez', horasMaximas: 30, asignaturas: [] },
    'MRDC': { id: 'MRDC', nombre: 'Maria Rodriguez Castro', horasMaximas: 30, asignaturas: [] },
    'DOCENTTEC': { id: 'DOCENTTEC', nombre: 'Docente de Tecnología', horasMaximas: 40, asignaturas: [] },
  }), []);
  const initialGrupos = useMemo(() => ([
    { id: '1A', nombre: '1°A' }, { id: '1B', nombre: '1°B' }, { id: '1C', nombre: '1°C' }, { id: '1D', nombre: '1°D' }, { id: '1E', nombre: '1°E' }, { id: '1F', nombre: '1°F' },
    { id: '2A', nombre: '2°A' }, { id: '2B', nombre: '2°B' }, { id: '2C', nombre: '2°C' }, { id: '2D', 'nombre': '2°D' }, { id: '2E', 'nombre': '2°E' }, { id: '2F', 'nombre': '2°F' },
    { id: '3A', nombre: '3°A' }, { id: '3B', nombre: '3°B' }, { id: '3C', nombre: '3°C' }, { id: '3D', 'nombre': '3°D' }, { id: '3E', 'nombre': '3°E' }, { id: '3F', 'nombre': '3°F' },
  ]), []);
  const initialRestricciones = useMemo(() => ({
    'ARCM': { diasNoDisponibles: ["Lunes"] }
  }), []);
  const initialAsignacionDocentes = useMemo(() => ({}), []);
  const initialHorasObjetivo = useMemo(() => ({ '1': 35, '2': 35, '3': 35 }), []);

  const [asignaturas, setAsignaturas, asignaturasLoaded] = useLocalStorage<Record<string, Asignatura>>('asignaturas', initialAsignaturas);
  const [docentes, setDocentes, docentesLoaded] = useLocalStorage<Record<string, Docente>>('docentes', initialDocentes);
  const [grupos, setGrupos, gruposLoaded] = useLocalStorage<Grupo[]>('grupos', initialGrupos);
  const [horario, setHorario, horarioLoaded] = useLocalStorage<Horario>('horarios', {});
  const [grupoSeleccionado, _setGrupoSeleccionado, grupoSeleccionadoLoaded] = useLocalStorage<string | null>('grupoSeleccionado', null);
  const [docenteSeleccionado, _setDocenteSeleccionado, docenteSeleccionadoLoaded] = useLocalStorage<string | null>('docenteSeleccionado', null);
  const [restricciones, setRestricciones, restriccionesLoaded] = useLocalStorage<Restricciones>('restricciones', initialRestricciones);
  const [horariosFijos, setHorariosFijos, horariosFijosLoaded] = useLocalStorage<HorarioFijo[]>('horariosFijos', []);
  const [asignacionDocentes, setAsignacionDocentes, asignacionDocentesLoaded] = useLocalStorage<Record<string, AsignacionDocenteGrupo>>('asignacionDocentes', initialAsignacionDocentes);
  const [horasObjetivoPorGrado, setHorasObjetivoPorGradoState, horasObjetivoLoaded] = useLocalStorage<Record<string, number>>('horasObjetivoPorGrado', initialHorasObjetivo);


  const [isGenerating, setIsGenerating] = useState(false);
  const [isOptimizing, setIsOptimizing] = useState(false);
  const [conflictos, setConflictos] = useState<Conflicto[]>([]);
  const [showConflictDialog, setShowConflictDialog] = useState(false);

  
  const isLoaded = asignaturasLoaded && docentesLoaded && gruposLoaded && horarioLoaded && grupoSeleccionadoLoaded && docenteSeleccionadoLoaded && restriccionesLoaded && horariosFijosLoaded && asignacionDocentesLoaded && horasObjetivoLoaded;

  const setGrupoSeleccionado = useCallback((value: string | null) => {
    _setGrupoSeleccionado(value);
  }, [_setGrupoSeleccionado]);

  const setDocenteSeleccionado = useCallback((value: string | null) => {
    _setDocenteSeleccionado(value);
  }, [_setDocenteSeleccionado]);

  useEffect(() => {
    if (isLoaded) {
      if (!grupoSeleccionado && grupos.length > 0) {
        setGrupoSeleccionado(grupos[0].id);
      }
      if (!docenteSeleccionado && Object.keys(docentes).length > 0) {
        setDocenteSeleccionado(Object.keys(docentes)[0]);
      }
    }
  }, [isLoaded, grupos, grupoSeleccionado, docentes, docenteSeleccionado, setGrupoSeleccionado, setDocenteSeleccionado]);

  const materiasConColores: Record<string, string> = useMemo(() => ({
    'ESPAÑOL': '#d32f2f', // Rojo
    'INGLÉS': '#7B1FA2', // Morado
    'ARTES': '#C2185B', // Rosa
    'MATEMÁTICAS': '#00796B', // Teal
    'CIENCIAS': '#388E3C', // Verde (Biología, Física, Química)
    'GEOGRAFÍA': '#0288D1', // Azul claro
    'HISTORIA': '#F57C00', // Naranja
    'FORMACIÓN CÍVICA Y ÉTICA': '#E64A19', // Naranja oscuro
    'TECNOLOGÍA': '#5D4037', // Café
    'EDUCACIÓN FÍSICA': '#689F38', // Verde claro
    'VIDA SALUDABLE': '#AFB42B', // Lima
    'TUTORÍA': '#455A64', // Gris azulado
  }), []);

  const obtenerColorMateria = useCallback((nombreMateria: string): string => {
    const clave = Object.keys(materiasConColores).find(k => nombreMateria.toUpperCase().startsWith(k));
    return clave ? materiasConColores[clave] : '#757575'; // Color por defecto más oscuro
  }, [materiasConColores]);


    const agregarAsignatura = (data: Omit<Asignatura, 'id'>): boolean => {
        const id = data.nombre.toLowerCase().replace(/\s/g, '') + uuidv4();
        if (Object.values(asignaturas).some(a => a.grado === data.grado && a.nombre.trim().toLowerCase() === data.nombre.trim().toLowerCase())) {
            toast({ title: 'Error', description: `La asignatura "${data.nombre}" ya existe para este grado.`, variant: 'destructive' });
            return false;
        }
        const newAsignatura: Asignatura = {
            ...data,
            id,
            color: data.color || obtenerColorMateria(data.nombre),
        };
        setAsignaturas(prev => ({ ...prev, [id]: newAsignatura }));
        toast({ title: 'Éxito', description: 'Asignatura agregada correctamente.' });
        return true;
    };

    const editarAsignatura = (asignaturaId: string, data: Partial<Omit<Asignatura, 'id'>>): boolean => {
        const oldAsignatura = asignaturas[asignaturaId];
        if (!oldAsignatura) {
            toast({ title: 'Error', description: `La asignatura que intentas editar no existe.`, variant: 'destructive' });
            return false;
        }
        
        if (data.nombre && data.nombre !== oldAsignatura.nombre) {
             if (Object.values(asignaturas).some(a => a.id !== asignaturaId && a.grado === oldAsignatura.grado && a.nombre.trim().toLowerCase() === data.nombre.trim().toLowerCase())) {
                toast({ title: 'Error', description: `Ya existe otra asignatura con el nombre "${data.nombre}" en este grado.`, variant: 'destructive' });
                return false;
             }
            const newAsignacionDocentes = { ...asignacionDocentes };
            let updated = false;
            Object.keys(newAsignacionDocentes).forEach(grupoId => {
                if (newAsignacionDocentes[grupoId][oldAsignatura.nombre]) {
                    newAsignacionDocentes[grupoId][data.nombre!] = newAsignacionDocentes[grupoId][oldAsignatura.nombre];
                    delete newAsignacionDocentes[grupoId][oldAsignatura.nombre];
                    updated = true;
                }
            });
            if(updated) {
              setAsignacionDocentes(newAsignacionDocentes);
            }
        }

        setAsignaturas(prev => ({
            ...prev,
            [asignaturaId]: { ...oldAsignatura, ...data, color: data.color || oldAsignatura.color }
        }));
        toast({ title: 'Éxito', description: 'Asignatura actualizada correctamente.' });
        return true;
    };


  const eliminarAsignatura = (asignaturaId: string) => {
    const asignaturaAEliminar = asignaturas[asignaturaId];
    if (!asignaturaAEliminar) return;

    // Usar una función de callback para asegurar que se usa el estado más reciente.
    setAsignacionDocentes(prev => {
        const newState = { ...prev };
        Object.keys(newState).forEach(grupoId => {
            if (newState[grupoId] && newState[grupoId][asignaturaAEliminar.nombre]) {
                delete newState[grupoId][asignaturaAEliminar.nombre];
            }
        });
        return newState;
    });

    setHorario(prev => {
        const newState = { ...prev };
        Object.keys(newState).forEach(grupoId => {
            if(newState[grupoId]) {
                Object.keys(newState[grupoId]).forEach(dia => {
                    Object.keys(newState[grupoId][dia as Dia]).forEach(bloqueId => {
                        const celda = newState[grupoId][dia as Dia][bloqueId];
                        if (typeof celda === 'object' && celda?.asignaturaId === asignaturaId) {
                            newState[grupoId][dia as Dia][bloqueId] = null;
                        }
                    });
                });
            }
        });
        return newState;
    });

    setHorariosFijos(prev => prev.filter(hf => hf.asignaturaId !== asignaturaId));

    setAsignaturas(prev => {
        const newState = { ...prev };
        delete newState[asignaturaId];
        return newState;
    });

    toast({ title: 'Éxito', description: `Asignatura "${asignaturaAEliminar.nombre}" y todas sus asignaciones han sido eliminadas.` });
  };


  const agregarDocente = (docente: Omit<Docente, 'id' | 'asignaturas'> & { id: string; asignaturas?: string[] }): boolean => {
      const docenteId = docente.id.toUpperCase();
      if (docentes[docenteId]) {
          toast({ title: 'Error', description: `El ID de docente '${docenteId}' ya existe.`, variant: 'destructive' });
          return false;
      }
      setDocentes(prev => ({ ...prev, [docenteId]: { ...docente, id: docenteId, asignaturas: docente.asignaturas || [] } }));
      toast({ title: 'Éxito', description: 'Docente agregado correctamente.' });
      return true;
  };

  const eliminarDocente = (id: string) => {
    // 1. Check if the teacher has any assignments in asignacionDocentes
    const isAssigned = Object.values(asignacionDocentes).some(grupo => 
        Object.values(grupo).includes(id)
    );

    if (isAssigned) {
        toast({
            title: 'No se puede eliminar',
            description: 'Este docente tiene asignaturas activas en la distribución académica. Por favor, reasigna sus clases antes de eliminarlo.',
            variant: 'destructive',
            duration: 9000,
        });
        return;
    }

    // 2. Check if the teacher has any fixed schedules
    const hasFixedSchedules = horariosFijos.some(hf => hf.docenteId === id);
    if (hasFixedSchedules) {
         toast({
            title: 'No se puede eliminar',
            description: 'Este docente tiene horarios fijos asignados. Por favor, elimina sus horarios fijos antes de eliminarlo.',
            variant: 'destructive',
            duration: 9000,
        });
        return;
    }

    // 3. If no assignments, proceed with deletion
    const nuevosDocentes = { ...docentes };
    delete nuevosDocentes[id];
    setDocentes(nuevosDocentes);

    const nuevasRestricciones = { ...restricciones };
    delete nuevasRestricciones[id];
    setRestricciones(nuevasRestricciones);

    if (docenteSeleccionado === id) {
        setDocenteSeleccionado(null);
    }
    
    toast({ title: 'Éxito', description: `Docente ${id} eliminado correctamente.` });
  };

  const actualizarDocente = (docenteId: string, data: Partial<Omit<Docente, 'id'>>) => {
    setDocentes(prev => ({
        ...prev,
        [docenteId]: {
            ...prev[docenteId],
            ...data
        }
    }));
  }

  const agregarGrupo = (grupo: Omit<Grupo, 'id'>) => {
      const nuevoGrupo = { ...grupo, id: uuidv4() };
      const nuevosGrupos = [...grupos, nuevoGrupo];
      setGrupos(nuevosGrupos);
      if(!grupoSeleccionado) {
          setGrupoSeleccionado(nuevoGrupo.id);
      }
  };

  const eliminarGrupo = (id: string) => {
    setGrupos(grupos.filter(g => g.id !== id));
    if (grupoSeleccionado === id) {
      setGrupoSeleccionado(grupos.length > 1 ? grupos.filter(g => g.id !== id)[0].id : null);
    }
    const nuevoHorario = { ...horario };
    delete nuevoHorario[id];
    setHorario(nuevoHorario);
  };

  const actualizarRestricciones = (docenteId: string, nuevasRestricciones: RestriccionesDocente) => {
    setRestricciones(prev => ({
        ...prev,
        [docenteId]: nuevasRestricciones
    }));
  };

  const validarConflictosHorarioFijo = (data: Omit<HorarioFijo, 'id'>, idAIgnorar?: string): boolean => {
    // Conflicto: Mismo docente, mismo día, mismo bloque
    const conflictoDocente = horariosFijos.some(hf => 
      hf.id !== idAIgnorar &&
      hf.docenteId === data.docenteId &&
      hf.dia === data.dia &&
      hf.bloqueId === data.bloqueId
    );
    if (conflictoDocente) {
      const docente = docentes[data.docenteId];
      toast({
        title: 'Conflicto de Horario',
        description: `El docente ${docente.nombre} ya tiene una clase asignada en ese bloque.`,
        variant: 'destructive',
      });
      return true;
    }
  
    // Conflicto: Mismo grupo, mismo día, mismo bloque
    const conflictoGrupo = horariosFijos.some(hf =>
      hf.id !== idAIgnorar &&
      hf.grupoId === data.grupoId &&
      hf.dia === data.dia &&
      hf.bloqueId === data.bloqueId
    );

    if (conflictoGrupo) {
        const grupo = grupos.find(g => g.id === data.grupoId);
        // Sugerir bloques disponibles
        const bloquesOcupadosGrupo = horariosFijos
          .filter(hf => hf.grupoId === data.grupoId && hf.dia === data.dia && hf.id !== idAIgnorar)
          .map(hf => hf.bloqueId);
        
        const bloquesDisponibles = BLOQUES_HORARIOS
          .filter(b => b.id !== 'bh4' && !bloquesOcupadosGrupo.includes(b.id))
          .map(b => b.hora);

        toast({
          title: 'Conflicto de Horario',
          description: `El grupo ${grupo?.nombre} ya tiene una clase en ese bloque. Bloques disponibles para ${data.dia}: ${bloquesDisponibles.join(', ') || 'Ninguno'}`,
          variant: 'destructive',
          duration: 9000,
        });
        return true;
      }
  
    return false;
  };
  
  const agregarHorarioFijo = (horarioFijo: Omit<HorarioFijo, 'id'>): boolean => {
    if (validarConflictosHorarioFijo(horarioFijo)) {
        return false;
    }
    const nuevoHorarioFijo = { ...horarioFijo, id: uuidv4() };
    setHorariosFijos(prev => [...prev, nuevoHorarioFijo]);
    toast({ title: 'Éxito', description: 'Horario fijo agregado correctamente.' });
    return true;
  };
  
  const editarHorarioFijo = (id: string, data: Omit<HorarioFijo, 'id'>): boolean => {
    if (validarConflictosHorarioFijo(data, id)) {
        return false;
    }
    setHorariosFijos(prev => prev.map(hf => hf.id === id ? { ...data, id } : hf));
    toast({ title: 'Éxito', description: 'Horario fijo actualizado correctamente.' });
    return true;
  };

  const eliminarHorarioFijo = (id: string) => {
    setHorariosFijos(prev => prev.filter(hf => hf.id !== id));
    toast({ title: 'Éxito', description: 'Horario fijo eliminado correctamente.' });
  };
  
  const actualizarAsignacionDocente = (grupoId: string, asignaturaNombre: string, docenteId: string) => {
    const docente = docentes[docenteId];
    const asignatura = Object.values(asignaturas).find(a => a.nombre === asignaturaNombre);

    if (!docente || !asignatura) return;

    const tempAsignaciones = JSON.parse(JSON.stringify(asignacionDocentes));
      if (!tempAsignaciones[grupoId]) {
        tempAsignaciones[grupoId] = {};
      }
    tempAsignaciones[grupoId][asignaturaNombre] = docenteId;

    if(!validateTeacherHours(docenteId, tempAsignaciones)) {
         let horasAsignadas = 0;
        Object.values(tempAsignaciones).forEach((grupo: any) => {
            Object.entries(grupo).forEach(([asigNombre, dId]) => {
                if (dId === docenteId) {
                    const asigInfo = Object.values(asignaturas).find(a => a.nombre === asigNombre);
                    if (asigInfo) {
                        horasAsignadas += asigInfo.horasSemanales;
                    }
                }
            });
        });
        toast({
            title: 'Límite de Horas Excedido',
            description: `No se puede asignar a ${docente.nombre}. Con esta clase, tendría ${horasAsignadas} horas, superando su límite de ${docente.horasMaximas}.`,
            variant: 'destructive',
            duration: 9000,
        });
        return;
    }

    setAsignacionDocentes(prev => {
        const newState = { ...prev };
        if (!newState[grupoId]) {
            newState[grupoId] = {};
        }
        newState[grupoId][asignaturaNombre] = docenteId;
        return newState;
    });
    toast({ title: 'Éxito', description: 'Docente asignado correctamente.' });
  };

   const agregarAsignacionDocente = (grupoId: string, asignaturaNombre: string, docenteId: string) => {
    setAsignacionDocentes(prev => {
        const newState = { ...prev };
        if (!newState[grupoId]) {
            newState[grupoId] = {};
        }
        newState[grupoId][asignaturaNombre] = docenteId;
        return newState;
    });
     toast({ title: 'Éxito', description: `Asignatura agregada a ${grupos.find(g => g.id === grupoId)?.nombre}` });
  };

  const eliminarAsignacionDocente = (grupoId: string, asignaturaNombre: string) => {
    setAsignacionDocentes(prev => {
        const newState = { ...prev };
        if (newState[grupoId]) {
            delete newState[grupoId][asignaturaNombre];
        }
        return newState;
    });
    toast({ title: 'Éxito', description: `Asignatura eliminada de ${grupos.find(g => g.id === grupoId)?.nombre}` });
  };

  const limpiarHorario = useCallback(() => {
    setHorario({});
    toast({ title: 'Horarios Limpiados', description: 'Todos los horarios generados han sido eliminados.' });
  }, [setHorario, toast]);
  
  const resetAllData = useCallback(() => {
    if (typeof window !== 'undefined') {
        localStorage.clear();
        
        toast({
            title: 'Análisis de Borrado de Datos',
            description: (
              <div className="w-full">
                <p>Operación de limpieza completada.</p>
                <p>Elementos restantes en localStorage: {window.localStorage.length}</p>
                <pre className="mt-2 w-full rounded-md bg-slate-950 p-4">
                  <code className="text-white">{JSON.stringify(window.localStorage, null, 2)}</code>
                </pre>
              </div>
            ),
            duration: 9000,
        });

        setTimeout(() => {
            window.location.reload();
        }, 3000);
    }
  }, [toast]);

  const copiarHorario = (grupoOrigenId: string, grupoDestinoId: string) => {
    if (!horario[grupoOrigenId]) {
      toast({ title: 'Error', description: 'El grupo de origen no tiene un horario generado.', variant: 'destructive' });
      return;
    }

    const horarioClonado = JSON.parse(JSON.stringify(horario[grupoOrigenId]));

    setHorario(prev => ({
      ...prev,
      [grupoDestinoId]: horarioClonado,
    }));

    toast({ title: 'Éxito', description: `Horario del grupo ${grupos.find(g => g.id === grupoOrigenId)?.nombre} copiado a ${grupos.find(g => g.id === grupoDestinoId)?.nombre}.` });
  };

    const copiarHorarioEntreGrados = (gradoOrigen: string, gradoDestino: string) => {
        const gruposOrigen = grupos.filter(grupo => grupo.id.startsWith(gradoOrigen));
        const gruposDestino = grupos.filter(grupo => grupo.id.startsWith(gradoDestino));

        if (gruposOrigen.length === 0) {
            toast({ title: 'Error', description: `No se encontraron grupos para el grado ${gradoOrigen}.`, variant: 'destructive' });
            return;
        }

        if (gruposDestino.length === 0) {
            toast({ title: 'Error', description: `No se encontraron grupos para el grado ${gradoDestino}.`, variant: 'destructive' });
            return;
        }

        const primerGrupoOrigen = gruposOrigen[0].id;
        const horarioOrigen = horario[primerGrupoOrigen];

        if (!horarioOrigen) {
            toast({ title: 'Error', description: `El grupo ${primerGrupoOrigen} no tiene horario asignado.`, variant: 'destructive' });
            return;
        }

        const horarioClonado = JSON.parse(JSON.stringify(horarioOrigen));

        setHorario(prevHorario => {
            const nuevoHorario = { ...prevHorario };
            gruposDestino.forEach(grupo => {
                nuevoHorario[grupo.id] = horarioClonado;
            });
            return nuevoHorario;
        });

        toast({ title: 'Éxito', description: `El horario del grado ${gradoOrigen} ha sido copiado al grado ${gradoDestino}.` });
    };

    const generarHorario = useCallback(() => {
      if (!grupoSeleccionado) {
          toast({ title: 'Error', description: 'Por favor, selecciona un grupo primero.', variant: 'destructive' });
          return;
      }
      setIsGenerating(true);
  
      setTimeout(() => {
          const asignacionGrupo = asignacionDocentes[grupoSeleccionado];
          if (!asignacionGrupo || Object.keys(asignacionGrupo).length === 0) {
              toast({ title: 'Error', description: 'No hay asignación de docentes para este grupo. Ve a "Distribución Académica".', variant: 'destructive' });
              setIsGenerating(false);
              return;
          }
  
          // 1. Crear "mazo" de clases a agendar
          let clasesPorAgendar: { asignaturaId: string; docenteId: string }[] = [];
          for (const [nombreAsignatura, docenteId] of Object.entries(asignacionGrupo)) {
              const asignaturaInfo = Object.values(asignaturas).find(a => a.nombre === nombreAsignatura);
              if (asignaturaInfo && docenteId) {
                  const horasFijasParaEstaAsignatura = horariosFijos.filter(
                      hf => hf.grupoId === grupoSeleccionado && hf.asignaturaId === asignaturaInfo.id
                  ).length;
                  const horasRestantes = asignaturaInfo.horasSemanales - horasFijasParaEstaAsignatura;
                  for (let i = 0; i < horasRestantes; i++) {
                      clasesPorAgendar.push({ asignaturaId: asignaturaInfo.id, docenteId });
                  }
              }
          }
          clasesPorAgendar.sort(() => Math.random() - 0.5);
  
          // 2. Crear mapa de ocupación de docentes por todos los horarios existentes y fijos
          const ocupacionDocentes: Record<string, Set<string>> = {};
          Object.values(docentes).forEach(d => ocupacionDocentes[d.id] = new Set());
          
          Object.entries(horario).forEach(([gid, gHorario]) => {
              if (gid !== grupoSeleccionado) {
                  Object.entries(gHorario).forEach(([dia, diaHorario]) => {
                      Object.entries(diaHorario).forEach(([bloqueId, celda]) => {
                          if (typeof celda === 'object' && celda?.docenteId) {
                              ocupacionDocentes[celda.docenteId].add(`${dia}-${bloqueId}`);
                          }
                      });
                  });
              }
          });
          
          horariosFijos.forEach(hf => {
             ocupacionDocentes[hf.docenteId].add(`${hf.dia}-${hf.bloqueId}`);
          });
  
          // 3. Inicializar horario temporal
          const horarioTemporal: Horario[string] = {};
          DIAS.forEach(dia => {
              horarioTemporal[dia] = {};
              BLOQUES_HORARIOS.forEach(bloque => {
                  horarioTemporal[dia][bloque.id] = null;
              });
              horarioTemporal[dia]['bh4'] = 'RECESO';
          });
  
          // VERIFICACIÓN: Se procesan los horarios fijos PRIMERO para asegurar su prioridad.
          horariosFijos.forEach(hf => {
              if (hf.grupoId === grupoSeleccionado) {
                  horarioTemporal[hf.dia][hf.bloqueId] = { asignaturaId: hf.asignaturaId, docenteId: hf.docenteId, fijo: true };
              }
          });
  
          // 4. Algoritmo de colocación
          for (const dia of DIAS) {
              for (const bloque of BLOQUES_HORARIOS) {
                  if (clasesPorAgendar.length === 0) break;
                  if (horarioTemporal[dia][bloque.id] !== null) continue;
  
                  for (let i = 0; i < clasesPorAgendar.length; i++) {
                      const clase = clasesPorAgendar[i];
                      const { asignaturaId, docenteId } = clase;
                      const restriccionDocente = restricciones[docenteId];
                      
                      const clasesDelDocenteEnDia = Object.values(horarioTemporal[dia]).filter(c => typeof c === 'object' && c?.docenteId === docenteId).length;

                      // --- VALIDACIONES ---
                      // VERIFICACIÓN: Esta es la validación para los días no disponibles del docente.
                      if (restriccionDocente?.diasNoDisponibles?.includes(dia)) {
                          continue;
                      }

                      // VERIFICACIÓN: Esta es la validación para los bloques prohibidos del docente.
                      if (restriccionDocente?.bloquesProhibidos?.[dia]?.includes(bloque.id)) {
                          continue;
                      }

                      // VERIFICACIÓN: Esta es la validación para el máximo de clases por día del docente.
                      if (restriccionDocente?.maxClasesPorDia && clasesDelDocenteEnDia >= restriccionDocente.maxClasesPorDia) {
                          continue;
                      }
                      
                      const yaAsignadaEnDia = Object.values(horarioTemporal[dia]).some(c => (c as CeldaHorario)?.asignaturaId === asignaturaId);
                      if (yaAsignadaEnDia) {
                          continue;
                      }
                      
                      if (ocupacionDocentes[docenteId].has(`${dia}-${bloque.id}`)) {
                          continue;
                      }
                      // --- FIN VALIDACIONES ---
  
                      horarioTemporal[dia][bloque.id] = { asignaturaId, docenteId, fijo: false };
                      ocupacionDocentes[docenteId].add(`${dia}-${bloque.id}`);
                      clasesPorAgendar.splice(i, 1);
                      break; 
                  }
              }
              if (clasesPorAgendar.length === 0) break;
          }
  
          // 5. Reportar resultados
          if (clasesPorAgendar.length === 0) {
              setHorario(prev => ({ ...prev, [grupoSeleccionado]: horarioTemporal }));
              toast({ title: 'Éxito', description: `Se generó un nuevo horario para ${grupos.find(g => g.id === grupoSeleccionado)?.nombre}.` });
          } else {
              const conflictosReportados: Conflicto[] = [];
              const conteoFallido: Record<string, number> = {};
  
              clasesPorAgendar.forEach(({ asignaturaId }) => {
                  conteoFallido[asignaturaId] = (conteoFallido[asignaturaId] || 0) + 1;
              });
  
              for (const [asignaturaId, count] of Object.entries(conteoFallido)) {
                  const asignaturaInfo = asignaturas[asignaturaId];
                  const docenteId = Object.entries(asignacionGrupo).find(([nombre, _]) => nombre === asignaturaInfo?.nombre)?.[1];
                  conflictosReportados.push({
                      tipo: 'Asignación Fallida',
                      docente: docentes[docenteId || '']?.nombre || 'Desconocido',
                      detalle: `No se pudieron colocar ${count} hora(s) de ${asignaturaInfo?.nombre || 'Desconocida'}. No se encontraron espacios disponibles que respetaran todas las restricciones.`
                  });
              }
              setConflictos(conflictosReportados);
              setShowConflictDialog(true);
          }
  
          setIsGenerating(false);
      }, 500);
  }, [grupoSeleccionado, asignacionDocentes, asignaturas, horariosFijos, horario, restricciones, docentes, grupos, toast, setHorario]);


  const optimizarHorario = useCallback(async () => {
    if (!grupoSeleccionado || !horario[grupoSeleccionado]) {
      toast({ title: 'Error', description: 'Por favor, genera un horario para el grupo seleccionado primero.', variant: 'destructive' });
      return;
    }
    setIsOptimizing(true);
    try {
      const horarioParaEnviar = horario[grupoSeleccionado];
      
      const docentesConPreferencias = Object.values(docentes)
        .filter(d => d.horarioPreferencial)
        .map(d => d.id);

      const timetableData = JSON.stringify({
        horario: horarioParaEnviar,
        asignaturas: asignaturas,
        docentes: docentes
      });

      const constraints = JSON.stringify({
          maxClassesPerDay: 7,
          fixedSchedules: [{subjectId: 'RECESO', day: 'Todos', timeSlotId: 'bh4'}],
          teacherHoursLimit: Object.values(docentes).map(d => ({ teacherId: d.id, maxHours: d.horasMaximas })),
          preferentialTeachers: docentesConPreferencias
      });

      const result = await optimizeTimetableFlow({ timetableData, constraints });
      
      const optimizedData = JSON.parse(result.optimizedTimetableData);
      setHorario(prev => ({ ...prev, [grupoSeleccionado]: optimizedData.horario }));
      toast({ title: 'Optimización con IA Completa', description: result.optimizationSummary });

    } catch (error) {
      console.error('La optimización con IA falló:', error);
      toast({ title: 'Error de IA', description: 'No se pudo optimizar el horario. Por favor, inténtalo de nuevo.', variant: 'destructive' });
    } finally {
      setIsOptimizing(false);
    }
  }, [grupoSeleccionado, horario, asignaturas, docentes, toast, setHorario]);

  const validateTeacherHours = (docenteId: string, tempAsignaciones?: Record<string, AsignacionDocenteGrupo>): boolean => {
    const docente = docentes[docenteId];
    if (!docente) return false;

    const asignaciones = tempAsignaciones || asignacionDocentes;

    let horasAsignadas = 0;
    const allSubjects = Object.values(asignaturas);

    Object.values(asignaciones).forEach(grupo => {
        Object.entries(grupo).forEach(([asignaturaNombre, dId]) => {
            if (dId === docenteId) {
                const asignaturaInfo = allSubjects.find(a => a.nombre === asignaturaNombre);
                if (asignaturaInfo) {
                    horasAsignadas += asignaturaInfo.horasSemanales;
                }
            }
        });
    });

    return horasAsignadas <= docente.horasMaximas;
  };
  
  const setHorasObjetivoPorGrado = (grado: string, horas: number) => {
    setHorasObjetivoPorGradoState(prev => ({
        ...prev,
        [grado]: horas
    }));
  };


  return {
    isLoaded,
    asignaturas, 
    agregarAsignatura,
    editarAsignatura,
    eliminarAsignatura,
    docentes, 
    agregarDocente, 
    eliminarDocente, 
    actualizarDocente,
    grupos, agregarGrupo, eliminarGrupo,
    horario, setHorario,
    grupoSeleccionado, setGrupoSeleccionado,
    docenteSeleccionado, setDocenteSeleccionado,
    generarHorario,
    optimizarHorario,
    limpiarHorario,
    resetAllData,
    copiarHorario,
    copiarHorarioEntreGrados,
    isGenerating,
    isOptimizing,
    dias: DIAS,
    bloquesHorarios: BLOQUES_HORARIOS,
    restricciones,
    actualizarRestricciones,
    conflictos,
    showConflictDialog,
    hideConflictDialog: () => setShowConflictDialog(false),
    horariosFijos,
    agregarHorarioFijo,
    editarHorarioFijo,
    eliminarHorarioFijo,
    asignacionDocentes,
    actualizarAsignacionDocente,
    agregarAsignacionDocente,
    eliminarAsignacionDocente,
    validateTeacherHours,
    horasObjetivoPorGrado,
    setHorasObjetivoPorGrado,
    obtenerColorMateria
  };
};
