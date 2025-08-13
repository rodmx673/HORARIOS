
'use client';

import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { PlusCircle, Trash2, Pencil, Copy, Pin } from 'lucide-react';
import { useTimetable, type HorarioFijo } from './timetable-provider';
import { Button } from './ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from './ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from './ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { useState, useEffect } from 'react';
import { ScrollArea } from './ui/scroll-area';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './ui/table';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from './ui/tooltip';
import { Input } from './ui/input';

const horarioFijoSchema = z.object({
    docenteId: z.string().min(1, "El docente es requerido"),
    grupoId: z.string().min(1, "El grupo es requerido"),
    asignaturaId: z.string().min(1, "La asignatura es requerida"),
    dia: z.string().min(1, "El día es requerido"),
    bloqueId: z.string().min(1, "El bloque es requerido"),
});

export function FixedScheduleView() {
    const { 
        horariosFijos, agregarHorarioFijo, eliminarHorarioFijo, editarHorarioFijo,
        docentes, grupos, asignaturas, dias, bloquesHorarios, asignacionDocentes
    } = useTimetable();
    const [isDialogOpen, setDialogOpen] = useState(false);
    const [editingSchedule, setEditingSchedule] = useState<HorarioFijo | null>(null);
    
    const form = useForm<z.infer<typeof horarioFijoSchema>>({
        resolver: zodResolver(horarioFijoSchema),
        defaultValues: {
            docenteId: '',
            grupoId: '',
            asignaturaId: '',
            dia: '',
            bloqueId: ''
        }
    });

    const watchedGrupoId = form.watch('grupoId');
    const availableSubjects = watchedGrupoId ? Object.entries(asignacionDocentes[watchedGrupoId] || {}).map(([nombreAsignatura, docenteId]) => {
        const asignatura = Object.values(asignaturas).find(a => a.nombre === nombreAsignatura);
        return { docenteId, asignatura };
    }).filter(item => item.asignatura) : [];


    useEffect(() => {
        if (isDialogOpen) {
            if (editingSchedule) {
                form.reset(editingSchedule);
            } else {
                form.reset({
                    docenteId: '',
                    grupoId: '',
                    asignaturaId: '',
                    dia: '',
                    bloqueId: ''
                });
            }
        }
    }, [editingSchedule, isDialogOpen, form]);


    const handleOpenDialog = (schedule: HorarioFijo | null = null) => {
        setEditingSchedule(schedule);
        setDialogOpen(true);
    };

    const handleDuplicateSchedule = (schedule: HorarioFijo) => {
        setEditingSchedule(null); // Ensure we are not in edit mode
        form.reset({
            docenteId: schedule.docenteId,
            grupoId: schedule.grupoId,
            asignaturaId: schedule.asignaturaId,
            dia: schedule.dia,
            bloqueId: '' // Leave block empty for user to choose a new one
        });
        setDialogOpen(true);
    };


    const handleCloseDialog = () => {
        setEditingSchedule(null);
        form.reset();
        setDialogOpen(false);
    };

    const handleSubmit = (data: z.infer<typeof horarioFijoSchema>) => {
        let success = false;
        if (editingSchedule) {
            success = editarHorarioFijo(editingSchedule.id, data);
        } else {
            success = agregarHorarioFijo(data);
        }
        if (success) {
            handleCloseDialog();
        }
    };

    const handleGrupoChange = (grupoId: string) => {
        form.setValue('grupoId', grupoId);
        form.setValue('asignaturaId', '');
        form.setValue('docenteId', '');
    }

    const handleAsignaturaChange = (asignaturaId: string) => {
        form.setValue('asignaturaId', asignaturaId);
        const asignaturaData = availableSubjects.find(s => s.asignatura?.id === asignaturaId);
        if (asignaturaData) {
            form.setValue('docenteId', asignaturaData.docenteId);
        } else {
            form.setValue('docenteId', '');
        }
    }


    return (
         <Card>
            <CardHeader>
                <CardTitle className="flex justify-between items-center">
                    <span>Horarios Fijos Institucionales</span>
                    <Button onClick={() => handleOpenDialog()}><PlusCircle className="mr-2 h-4 w-4" />Agregar Horario Fijo</Button>
                </CardTitle>
                <CardDescription>
                    Administra los bloques que deben mantenerse constantes en el calendario académico. Estos horarios tienen prioridad sobre la generación automática.
                </CardDescription>
            </CardHeader>
            <CardContent>
                 <Dialog open={isDialogOpen} onOpenChange={(open) => { if(!open) handleCloseDialog()}}>
                    <DialogContent>
                        <DialogHeader><DialogTitle>{editingSchedule ? 'Editar' : 'Agregar'} Horario Fijo</DialogTitle></DialogHeader>
                        <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
                             <Controller name="grupoId" control={form.control} render={({ field }) => (
                                <Select onValueChange={handleGrupoChange} value={field.value}>
                                    <SelectTrigger><SelectValue placeholder="Seleccionar Grupo" /></SelectTrigger>
                                    <SelectContent>{grupos.map(g => <SelectItem key={g.id} value={g.id}>{g.nombre}</SelectItem>)}</SelectContent>
                                </Select>
                            )} />
                             {form.formState.errors.grupoId && <p className="text-red-500 text-sm">{form.formState.errors.grupoId.message}</p>}
                            
                            <Controller name="asignaturaId" control={form.control} render={({ field }) => (
                                <Select onValueChange={handleAsignaturaChange} value={field.value} disabled={!watchedGrupoId}>
                                    <SelectTrigger><SelectValue placeholder="Seleccionar Asignatura" /></SelectTrigger>
                                    <SelectContent>{availableSubjects.map(({asignatura, docenteId}) => (
                                         <SelectItem key={asignatura!.id} value={asignatura!.id}>
                                            {asignatura!.nombre} ({docenteId} - {docentes[docenteId]?.nombre})
                                         </SelectItem>
                                    ))}</SelectContent>
                                </Select>
                            )} />
                             {form.formState.errors.asignaturaId && <p className="text-red-500 text-sm">{form.formState.errors.asignaturaId.message}</p>}

                             {/* Docente field is now read-only, populated by subject selection */}
                            <div>
                                <label className="text-sm font-medium">Docente</label>
                                <Input value={form.watch('docenteId') ? `${form.watch('docenteId')} - ${docentes[form.watch('docenteId')]?.nombre}` : 'Asignado automáticamente'} readOnly disabled/>
                            </div>
                             {form.formState.errors.docenteId && <p className="text-red-500 text-sm">{form.formState.errors.docenteId.message}</p>}


                            <Controller name="dia" control={form.control} render={({ field }) => (
                                <Select onValueChange={field.onChange} value={field.value}>
                                    <SelectTrigger><SelectValue placeholder="Seleccionar Día" /></SelectTrigger>
                                    <SelectContent>{dias.map(d => <SelectItem key={d} value={d}>{d}</SelectItem>)}</SelectContent>
                                </Select>
                            )} />
                             {form.formState.errors.dia && <p className="text-red-500 text-sm">{form.formState.errors.dia.message}</p>}
                            <Controller name="bloqueId" control={form.control} render={({ field }) => (
                                <Select onValueChange={field.onChange} value={field.value}>
                                    <SelectTrigger><SelectValue placeholder="Seleccionar Bloque" /></SelectTrigger>
                                    <SelectContent>{bloquesHorarios.filter(b => b.id !== 'bh4').map(b => <SelectItem key={b.id} value={b.id}>{b.hora}</SelectItem>)}</SelectContent>
                                </Select>
                            )} />
                             {form.formState.errors.bloqueId && <p className="text-red-500 text-sm">{form.formState.errors.bloqueId.message}</p>}
                            <DialogFooter>
                                <Button type="button" variant="outline" onClick={handleCloseDialog}>Cancelar</Button>
                                <Button type="submit">{editingSchedule ? 'Guardar Cambios' : 'Agregar Horario'}</Button>
                            </DialogFooter>
                        </form>
                    </DialogContent>
                </Dialog>
                <ScrollArea className="h-[calc(100vh-22rem)]">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Docente</TableHead>
                                <TableHead>Grupo</TableHead>
                                <TableHead>Asignatura</TableHead>
                                <TableHead>Día</TableHead>
                                <TableHead>Bloque</TableHead>
                                <TableHead className="text-right">Acciones</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {horariosFijos.sort((a,b) => a.dia.localeCompare(b.dia) || a.bloqueId.localeCompare(b.bloqueId)).map((hf) => (
                                <TableRow key={hf.id}>
                                    <TableCell>{hf.docenteId} - {docentes[hf.docenteId]?.nombre}</TableCell>
                                    <TableCell>{grupos.find(g => g.id === hf.grupoId)?.nombre}</TableCell>
                                    <TableCell>{asignaturas[hf.asignaturaId]?.nombre}</TableCell>
                                    <TableCell>{hf.dia}</TableCell>
                                    <TableCell>{bloquesHorarios.find(b => b.id === hf.bloqueId)?.hora}</TableCell>
                                    <TableCell className="flex items-center justify-end space-x-1">
                                         <TooltipProvider>
                                             <Tooltip>
                                                 <TooltipTrigger asChild>
                                                      <Button variant="ghost" size="icon" onClick={() => handleOpenDialog(hf)}>
                                                          <Pencil className="w-4 h-4" />
                                                      </Button>
                                                 </TooltipTrigger>
                                                 <TooltipContent><p>Editar</p></TooltipContent>
                                             </Tooltip>
                                             <Tooltip>
                                                 <TooltipTrigger asChild>
                                                      <Button variant="ghost" size="icon" onClick={() => handleDuplicateSchedule(hf)}>
                                                          <Copy className="w-4 h-4" />
                                                      </Button>
                                                 </TooltipTrigger>
                                                 <TooltipContent><p>Duplicar</p></TooltipContent>
                                             </Tooltip>
                                             <Tooltip>
                                                 <TooltipTrigger asChild>
                                                      <Button variant="ghost" size="icon" onClick={() => eliminarHorarioFijo(hf.id)}>
                                                          <Trash2 className="w-4 h-4" />
                                                      </Button>
                                                 </TooltipTrigger>
                                                 <TooltipContent><p>Eliminar</p></TooltipContent>
                                             </Tooltip>
                                         </TooltipProvider>
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </ScrollArea>
            </CardContent>
         </Card>
    );
}
