
'use client';

import { useTimetable } from '@/components/timetable-provider';
import React, {useState} from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Input } from './ui/input';
import { PlusCircle, Search, Trash2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Label } from './ui/label';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from './ui/alert-dialog';

interface EditingInfo {
  grupoId: string;
  asignaturaNombre: string;
}

export function AcademicDistributionView() {
  const { 
    asignaturas, 
    grupos, 
    asignacionDocentes, 
    docentes,
    actualizarAsignacionDocente,
    validateTeacherHours,
    agregarGrupo,
    eliminarGrupo,
  } = useTimetable();
  const { toast } = useToast();

  const [gradoSeleccionado, setGradoSeleccionado] = useState<string>('1');
  const [isDialogOpen, setDialogOpen] = useState(false);
  const [editingInfo, setEditingInfo] = useState<EditingInfo | null>(null);
  const [searchTerm, setSearchTerm] = useState('');

  const [isAddGroupDialogOpen, setAddGroupDialogOpen] = useState(false);
  const [newGroupName, setNewGroupName] = useState('');

  const handleCellClick = (grupoId: string, asignaturaNombre: string) => {
    setEditingInfo({ grupoId, asignaturaNombre });
    setDialogOpen(true);
  };

  const handleSelectTeacher = (docenteId: string) => {
    if (editingInfo) {
      const docente = docentes[docenteId];
      const asignatura = Object.values(asignaturas).find(a => a.nombre === editingInfo.asignaturaNombre);
      if (!docente || !asignatura) return;

      const tempAsignaciones = JSON.parse(JSON.stringify(asignacionDocentes));
      if (!tempAsignaciones[editingInfo.grupoId]) {
        tempAsignaciones[editingInfo.grupoId] = {};
      }
      tempAsignaciones[editingInfo.grupoId][editingInfo.asignaturaNombre] = docenteId;
      
      if (!validateTeacherHours(docenteId, tempAsignaciones)) {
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
        return; // Stop the assignment
      }

      actualizarAsignacionDocente(editingInfo.grupoId, editingInfo.asignaturaNombre, docenteId);
    }
    setDialogOpen(false);
    setEditingInfo(null);
    setSearchTerm('');
  };
  
  const handleAddGroup = () => {
    if (!newGroupName.trim()) {
        toast({ title: "Error", description: "El nombre del grupo no puede estar vacío.", variant: "destructive" });
        return;
    }
    agregarGrupo({ nombre: newGroupName });
    setNewGroupName('');
    setAddGroupDialogOpen(false);
  }

  const handleDeleteGroup = (grupoId: string) => {
    eliminarGrupo(grupoId);
  }

  const asignaturasPorGrado = Object.values(asignaturas).filter(asignatura => asignatura.grado === gradoSeleccionado);
  const gruposDelGrado = grupos.filter(grupo => grupo.nombre.startsWith(gradoSeleccionado));
  
  const subjectOrder = ['Español', 'Inglés', 'Artes', 'Matemáticas', 'Ciencias', 'Geografía', 'Historia', 'Formación Cívica y Ética', 'Tecnología', 'Educación Física', 'Vida Saludable', 'Tutoría'];
  asignaturasPorGrado.sort((a, b) => {
    const aIndex = subjectOrder.findIndex(s => a.nombre.startsWith(s));
    const bIndex = subjectOrder.findIndex(s => b.nombre.startsWith(s));
    if (aIndex === -1 && bIndex === -1) return a.nombre.localeCompare(b.nombre);
    if (aIndex === -1) return 1;
    if (bIndex === -1) return -1;
    return aIndex - bIndex;
  });

  const filteredDocentes = Object.values(docentes).filter(d => 
    d.nombre.toLowerCase().includes(searchTerm.toLowerCase()) || 
    d.id.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-semibold">Distribución Académica por Grado</h2>
      <div className="flex items-center space-x-4">
        <div className="flex items-center space-x-2">
          <label htmlFor="grade-select" className="text-sm font-medium">Seleccionar Grado:</label>
          <select id="grade-select" value={gradoSeleccionado} onChange={(e) => setGradoSeleccionado(e.target.value)} className="p-2 border rounded-md bg-background text-foreground">
            <option value="1">Primer Grado</option>
            <option value="2">Segundo Grado</option>
            <option value="3">Tercer Grado</option>
          </select>
        </div>
        <Button variant="outline" onClick={() => setAddGroupDialogOpen(true)}>
            <PlusCircle className="mr-2 h-4 w-4" />
            Agregar Grupo
        </Button>
      </div>

      <div className="overflow-x-auto border rounded-lg">
        <table className="w-full border-collapse">
          <thead>
            <tr className="bg-muted/50">
              <th className="border p-2 text-left text-sm font-medium text-muted-foreground">ASIGNATURA</th>
              {gruposDelGrado.map(grupo => (
                <th key={grupo.id} className="border p-2 text-center text-sm font-medium text-muted-foreground">
                  <div className='flex items-center justify-center gap-2'>
                    {grupo.nombre}
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-6 w-6">
                            <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                            <AlertDialogTitle>¿Estás seguro de eliminar el grupo {grupo.nombre}?</AlertDialogTitle>
                            <AlertDialogDescription>
                                Esta acción es irreversible. Se eliminará el grupo, su horario y todas las asignaciones de docentes relacionadas.
                            </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                            <AlertDialogCancel>Cancelar</AlertDialogCancel>
                            <AlertDialogAction onClick={() => handleDeleteGroup(grupo.id)} className="bg-destructive hover:bg-destructive/90">Sí, eliminar</AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {asignaturasPorGrado.map(asignatura => (
              <tr key={asignatura.id}>
                <td className="border p-2 font-medium">
                  {asignatura.nombre} ({asignatura.horasSemanales} hrs)
                </td>
                {gruposDelGrado.map(grupo => {
                  const docenteId = asignacionDocentes[grupo.id]?.[asignatura.nombre];
                  const docente = docenteId ? docentes[docenteId] : null;

                  return (
                    <td 
                      key={`${grupo.id}-${asignatura.id}`} 
                      className="border p-2 text-center text-sm text-muted-foreground cursor-pointer hover:bg-muted/50 transition-colors"
                      onClick={() => handleCellClick(grupo.id, asignatura.nombre)}
                    >
                      {docente ? `${docente.nombre} (${docente.id})` : <span className="text-destructive">Sin asignar</span>}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Dialog open={isDialogOpen} onOpenChange={(open) => {
          if (!open) {
              setEditingInfo(null);
              setSearchTerm('');
          }
          setDialogOpen(open);
      }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Asignar Docente a {editingInfo?.asignaturaNombre}</DialogTitle>
          </DialogHeader>
          <div className="relative">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Buscar por nombre o ID"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-8"
            />
          </div>
          <ScrollArea className="h-72">
            <div className="space-y-2">
              {filteredDocentes.map(docente => (
                <Button 
                  key={docente.id}
                  variant="outline"
                  className="w-full justify-start"
                  onClick={() => handleSelectTeacher(docente.id)}
                >
                  {docente.nombre} ({docente.id})
                </Button>
              ))}
            </div>
          </ScrollArea>
        </DialogContent>
      </Dialog>

      <Dialog open={isAddGroupDialogOpen} onOpenChange={setAddGroupDialogOpen}>
        <DialogContent>
            <DialogHeader>
                <DialogTitle>Agregar Nuevo Grupo a {gradoSeleccionado}° Grado</DialogTitle>
            </DialogHeader>
            <div className="space-y-2">
                <Label htmlFor="group-name">Nombre del Grupo</Label>
                <Input 
                    id="group-name"
                    value={newGroupName}
                    onChange={(e) => setNewGroupName(e.target.value)}
                    placeholder={`Ej: ${gradoSeleccionado}°G`}
                />
            </div>
            <DialogFooter>
                <Button variant="outline" onClick={() => setAddGroupDialogOpen(false)}>Cancelar</Button>
                <Button onClick={handleAddGroup}>Agregar Grupo</Button>
            </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

    