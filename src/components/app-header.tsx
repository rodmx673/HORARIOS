
'use client';

import { BrainCircuit, CalendarDays, Loader2, Sparkles, Trash2, RotateCcw, Copy } from 'lucide-react';
import { useTimetable } from './timetable-provider';
import { Button } from './ui/button';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from './ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { useState, useEffect } from 'react';
import { Label } from './ui/label';


function CopyScheduleDialog() {
    const { grupoSeleccionado, grupos, copiarHorario, horario } = useTimetable();
    const [grupoDestinoId, setGrupoDestinoId] = useState<string>('');
    const [isOpen, setIsOpen] = useState(false);
    
    const handleCopy = () => {
        if (grupoDestinoId && grupoSeleccionado) {
            copiarHorario(grupoSeleccionado, grupoDestinoId);
            setIsOpen(false);
            setGrupoDestinoId('');
        }
    };
    
    const possibleTargets = grupos.filter(g => g.id !== grupoSeleccionado);
    
    // Check if there is at least one group with a generated schedule
    const isAnyScheduleGenerated = Object.values(horario).some(h => h && Object.keys(h).length > 0);

    return (
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogTrigger asChild>
                <Button 
                  variant="outline" 
                  disabled={!isAnyScheduleGenerated || !grupoSeleccionado}
                  suppressHydrationWarning
                >
                  <Copy className="mr-2 h-4 w-4" />
                  Copiar
                </Button>
            </DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Copiar Horario</DialogTitle>
                </DialogHeader>
                <div className="space-y-4">
                    <p>Copiar el horario de <strong>{grupos.find(g => g.id === grupoSeleccionado)?.nombre}</strong> al siguiente grupo:</p>
                    <div className="flex items-center gap-4">
                        <Label htmlFor="destination-group" className="whitespace-nowrap">Grupo Destino:</Label>
                        <Select value={grupoDestinoId} onValueChange={setGrupoDestinoId}>
                            <SelectTrigger id="destination-group" className="w-full">
                                <SelectValue placeholder="Selecciona un grupo destino" />
                            </SelectTrigger>
                            <SelectContent>
                                {possibleTargets.map(grupo => (
                                    <SelectItem key={grupo.id} value={grupo.id} disabled={!horario[grupoSeleccionado!]}>
                                        {grupo.nombre}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                </div>
                <DialogFooter>
                    <Button variant="outline" onClick={() => setIsOpen(false)}>Cancelar</Button>
                    <Button onClick={handleCopy} disabled={!grupoDestinoId || !horario[grupoSeleccionado!]}>Confirmar Copia</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}

export function AppHeader() {
  const { generarHorario, optimizarHorario, limpiarHorario, resetAllData, isOptimizing, isGenerating, grupoSeleccionado, horario } = useTimetable();
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  const isAnyScheduleGenerated = Object.values(horario).some(h => h && Object.keys(h).length > 0);

  return (
    <header className="flex items-center justify-between border-b p-4">
      <div className="flex items-center gap-4">
        <CalendarDays className="h-8 w-8 text-primary" />
        <h1 className="text-2xl font-bold tracking-tight">ScheduleSpark</h1>
      </div>
      <div className="flex items-center gap-4">
        {isClient ? (
          <>
            <Button onClick={() => generarHorario()} disabled={!grupoSeleccionado || isGenerating || isOptimizing}>
              {isGenerating ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Sparkles className="mr-2 h-4 w-4" />
              )}
              Generar
            </Button>
            <Button onClick={() => optimizarHorario()} disabled={!isAnyScheduleGenerated || isOptimizing || isGenerating}>
              {isOptimizing ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <BrainCircuit className="mr-2 h-4 w-4" />
              )}
              Optimizar con IA
            </Button>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="outline" disabled={!isAnyScheduleGenerated || isGenerating || isOptimizing}>
                    <Trash2 className="mr-2 h-4 w-4" />
                    Limpiar
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>¿Confirmar Limpieza de Horarios?</AlertDialogTitle>
                  <AlertDialogDescription>
                    Esta acción eliminará permanentemente todos los horarios generados para todos los grupos. La configuración de asignaturas y docentes no se verá afectada.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancelar</AlertDialogCancel>
                  <AlertDialogAction onClick={limpiarHorario}>Sí, limpiar todo</AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
            <CopyScheduleDialog />
            <AlertDialog>
                <AlertDialogTrigger asChild>
                    <Button variant="destructive">
                        <RotateCcw className="mr-2 h-4 w-4" />
                        Reiniciar Datos
                    </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                    <AlertDialogHeader>
                    <AlertDialogTitle>¿Estás absolutely seguro?</AlertDialogTitle>
                    <AlertDialogDescription>
                        Esta acción es irreversible. Se eliminarán todos los datos guardados localmente (docentes, asignaturas, horarios, etc.) y se restaurará la aplicación a su estado inicial.
                    </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                    <AlertDialogCancel>Cancelar</AlertDialogCancel>
                    <AlertDialogAction onClick={resetAllData} className="bg-destructive hover:bg-destructive/90">Sí, reiniciar todo</AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
          </>
        ) : (
          <div className="flex items-center gap-4">
            <Button disabled><Sparkles className="mr-2 h-4 w-4" />Generar</Button>
            <Button disabled><BrainCircuit className="mr-2 h-4 w-4" />Optimizar con IA</Button>
            <Button variant="outline" disabled><Trash2 className="mr-2 h-4 w-4" />Limpiar</Button>
            <Button variant="outline" disabled><Copy className="mr-2 h-4 w-4" />Copiar</Button>
            <Button variant="destructive" disabled><RotateCcw className="mr-2 h-4 w-4" />Reiniciar Datos</Button>
          </div>
        )}
      </div>
    </header>
  );
}
