
'use client';

import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { PlusCircle, Trash2, Settings, X, Star, Clock, Search, User, Pencil } from 'lucide-react';
import { useTimetable, type RestriccionesDocente, type Dia, type Docente } from '@/components/timetable-provider';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useState, useEffect, useMemo } from 'react';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Checkbox } from '@/components/ui/checkbox';
import { cn } from '@/lib/utils';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { useToast } from '@/hooks/use-toast';
import { Badge } from './ui/badge';

const addDocenteSchema = z.object({
  id: z.string().min(1, 'El ID del docente es requerido').max(10, 'El ID no puede tener más de 10 caracteres.'),
  nombre: z.string().min(1, 'El nombre del docente es requerido'),
  horasMaximas: z.coerce.number().min(1, 'Las horas máximas son requeridas'),
});

const editDocenteSchema = z.object({
    nombre: z.string().min(1, 'El nombre del docente es requerido'),
    horasMaximas: z.coerce.number().min(1, 'Las horas máximas son requeridas'),
});

function RestrictionsModal({ docenteId, isOpen, setIsOpen }: { docenteId: string, isOpen: boolean, setIsOpen: (open: boolean) => void }) {
    const { docentes, restricciones, actualizarRestricciones, dias, bloquesHorarios } = useTimetable();
    const docente = docentes[docenteId];
    const docenteRestricciones = restricciones[docenteId] || {};

    const handleUpdate = (field: keyof RestriccionesDocente, value: any) => {
        const nuevasRestricciones = {
            ...docenteRestricciones,
            [field]: value
        };
        actualizarRestricciones(docenteId, nuevasRestricciones);
    };

    const handleDiaNoDisponibleChange = (dia: Dia, checked: boolean) => {
        const currentDias = docenteRestricciones.diasNoDisponibles || [];
        const newDias = checked ? [...currentDias, dia] : currentDias.filter(d => d !== dia);
        handleUpdate('diasNoDisponibles', newDias);
    }

    const handleBloqueProhibidoChange = (dia: Dia, bloqueId: string) => {
        const currentBloques = docenteRestricciones.bloquesProhibidos?.[dia] || [];
        const newBloques = currentBloques.includes(bloqueId)
            ? currentBloques.filter(b => b !== bloqueId)
            : [...currentBloques, bloqueId];

        handleUpdate('bloquesProhibidos', {
            ...docenteRestricciones.bloquesProhibidos,
            [dia]: newBloques
        });
    }

    if (!docente) return null;

    return (
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogContent className="max-w-3xl">
                <DialogHeader>
                    <DialogTitle>Restricciones para {docente.nombre}</DialogTitle>
                </DialogHeader>
                <ScrollArea className="max-h-[70vh] p-4">
                    <div className="space-y-6">
                        <div>
                            <h4 className="font-semibold mb-2">Días no disponibles</h4>
                            <div className="flex flex-wrap gap-4">
                                {dias.map(dia => (
                                    <div key={dia} className="flex items-center space-x-2">
                                        <Checkbox
                                            id={`dia-${docenteId}-${dia}`}
                                            checked={docenteRestricciones.diasNoDisponibles?.includes(dia)}
                                            onCheckedChange={(checked) => handleDiaNoDisponibleChange(dia, !!checked)}
                                        />
                                        <Label htmlFor={`dia-${docenteId}-${dia}`}>{dia}</Label>
                                    </div>
                                ))}
                            </div>
                        </div>

                        <div>
                            <h4 className="font-semibold mb-2">Máximo de clases por día</h4>
                             <Input 
                                type="number" 
                                value={docenteRestricciones.maxClasesPorDia || ''}
                                onChange={(e) => handleUpdate('maxClasesPorDia', e.target.value ? parseInt(e.target.value) : undefined)}
                                placeholder="Sin límite"
                                className="w-40"
                             />
                        </div>

                        <div>
                            <h4 className="font-semibold mb-2">Bloques prohibidos por día</h4>
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                {dias.map(dia => (
                                    <Card key={dia}>
                                        <CardHeader className='p-4'>
                                            <CardTitle className='text-base'>{dia}</CardTitle>
                                        </CardHeader>
                                        <CardContent className='p-4 pt-0 space-y-2'>
                                            {bloquesHorarios.filter(b => b.id !== 'bh4').map(bloque => (
                                                <div key={bloque.id} className="flex items-center space-x-2">
                                                    <Checkbox
                                                        id={`bloque-${docenteId}-${dia}-${bloque.id}`}
                                                        checked={docenteRestricciones.bloquesProhibidos?.[dia]?.includes(bloque.id)}
                                                        onCheckedChange={() => handleBloqueProhibidoChange(dia, bloque.id)}
                                                    />
                                                    <Label htmlFor={`bloque-${docenteId}-${dia}-${bloque.id}`}>{bloque.hora}</Label>
                                                </div>
                                            ))}
                                        </CardContent>
                                    </Card>
                                ))}
                            </div>
                        </div>
                    </div>
                </ScrollArea>
                <DialogFooter>
                    <Button onClick={() => setIsOpen(false)}>Cerrar</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

function EditTeacherModal({ docente, isOpen, setIsOpen }: { docente: Docente | null, isOpen: boolean, setIsOpen: (open: boolean) => void }) {
    const { actualizarDocente } = useTimetable();
    const editForm = useForm<z.infer<typeof editDocenteSchema>>({
        resolver: zodResolver(editDocenteSchema),
        defaultValues: {
            nombre: '',
            horasMaximas: 0,
        }
    });

    useEffect(() => {
        if (docente) {
            editForm.reset({
                nombre: docente.nombre,
                horasMaximas: docente.horasMaximas,
            });
        }
    }, [docente, editForm]);

    const handleEditSubmit = (data: z.infer<typeof editDocenteSchema>) => {
        if (docente) {
            actualizarDocente(docente.id, data);
            setIsOpen(false);
        }
    };
    
    if (!docente) return null;

    return (
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogContent className="max-w-md">
                <DialogHeader>
                    <DialogTitle>Editar Docente</DialogTitle>
                </DialogHeader>
                <form onSubmit={editForm.handleSubmit(handleEditSubmit)} className="space-y-4">
                     <div>
                        <Label htmlFor="edit-docente-id">ID del Docente</Label>
                        <Input id="edit-docente-id" value={docente.id} disabled />
                    </div>
                    <div>
                        <Label htmlFor="edit-docente-nombre">Nombre del Docente</Label>
                        <Input id="edit-docente-nombre" {...editForm.register('nombre')} />
                        {editForm.formState.errors.nombre && <p className="text-red-500 text-sm">{editForm.formState.errors.nombre.message}</p>}
                    </div>
                    <div>
                        <Label htmlFor="edit-docente-horas">Horas Máximas</Label>
                        <Input id="edit-docente-horas" type="number" {...editForm.register('horasMaximas')} />
                        {editForm.formState.errors.horasMaximas && <p className="text-red-500 text-sm">{editForm.formState.errors.horasMaximas.message}</p>}
                    </div>
                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={() => setIsOpen(false)}>Cancelar</Button>
                        <Button type="submit">Guardar Cambios</Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}


export function TeacherManagementView() {
    const { 
        docentes, agregarDocente, eliminarDocente, actualizarDocente, asignacionDocentes, asignaturas, grupos
    } = useTimetable();

    const [isAddDialogOpen, setAddDialogOpen] = useState(false);
    const [isRestrictionsOpen, setRestrictionsOpen] = useState(false);
    const [isEditDialogOpen, setEditDialogOpen] = useState(false);
    const [selectedDocenteId, setSelectedDocenteId] = useState<string | null>(null);
    const [editingDocente, setEditingDocente] = useState<Docente | null>(null);
    const [filtroDocente, setFiltroDocente] = useState('');

    const docenteForm = useForm<z.infer<typeof addDocenteSchema>>({ 
        resolver: zodResolver(addDocenteSchema), 
        defaultValues: { id: '', nombre: '', horasMaximas: 0 } 
    });

    const handleAgregarDocente = (data: z.infer<typeof addDocenteSchema>) => {
        const success = agregarDocente({ ...data });
        if(success) {
            docenteForm.reset({ id: '', nombre: '', horasMaximas: 0 });
            setAddDialogOpen(false);
        }
    };
    
    const handleOpenRestrictions = (docenteId: string) => {
        setSelectedDocenteId(docenteId);
        setRestrictionsOpen(true);
    };

    const handleOpenEditDialog = (docente: Docente) => {
        setEditingDocente(docente);
        setEditDialogOpen(true);
    };

    const totalDocentes = Object.keys(docentes).length;
    const docentesFiltrados = Object.values(docentes).filter(docente => 
        docente.nombre.toLowerCase().includes(filtroDocente.toLowerCase()) ||
        docente.id.toLowerCase().includes(filtroDocente.toLowerCase())
    ).sort((a,b) => a.nombre.localeCompare(b.nombre));

    const horasAsignadasPorDocente = useMemo(() => {
        const horasMap: Record<string, number> = {};
        const allSubjects = Object.values(asignaturas);

        Object.keys(docentes).forEach(docenteId => {
            horasMap[docenteId] = 0;
            Object.values(asignacionDocentes).forEach(grupo => {
                Object.entries(grupo).forEach(([asignaturaNombre, dId]) => {
                    if (dId === docenteId) {
                        const asignaturaInfo = allSubjects.find(a => a.nombre === asignaturaNombre);
                        if (asignaturaInfo) {
                            horasMap[docenteId] += asignaturaInfo.horasSemanales;
                        }
                    }
                });
            });
        });
        return horasMap;
    }, [docentes, asignacionDocentes, asignaturas]);

    const asignaturasPorDocente = useMemo(() => {
        const map: Record<string, { asignaturaNombre: string; grupos: string[] }[]> = {};
        
        Object.keys(docentes).forEach(docenteId => {
            const asignaturasTemp: Record<string, string[]> = {};
            Object.entries(asignacionDocentes).forEach(([grupoId, asignaciones]) => {
                Object.entries(asignaciones).forEach(([asignaturaNombre, dId]) => {
                    if (dId === docenteId) {
                        if (!asignaturasTemp[asignaturaNombre]) {
                            asignaturasTemp[asignaturaNombre] = [];
                        }
                        const grupoInfo = grupos.find(g => g.id === grupoId);
                        if(grupoInfo) {
                           asignaturasTemp[asignaturaNombre].push(grupoInfo.nombre);
                        }
                    }
                });
            });
            
            map[docenteId] = Object.entries(asignaturasTemp).map(([asignaturaNombre, grupos]) => ({
                asignaturaNombre,
                grupos
            }));
        });
        return map;
    }, [docentes, asignacionDocentes, grupos]);

    useEffect(() => {
        if (!isAddDialogOpen) {
            docenteForm.reset({ id: '', nombre: '', horasMaximas: 0 });
        }
    }, [isAddDialogOpen, docenteForm]);

    return (
        <div className="h-full flex flex-col">
            <Card>
                <CardHeader>
                    <CardTitle className="flex justify-between items-center">
                    <span>Docentes</span>
                    <Dialog open={isAddDialogOpen} onOpenChange={setAddDialogOpen}>
                        <DialogTrigger asChild>
                        <Button><PlusCircle className="mr-2"/>Agregar Nuevo Docente</Button>
                        </DialogTrigger>
                        <DialogContent>
                        <DialogHeader><DialogTitle>Agregar Nuevo Docente</DialogTitle></DialogHeader>
                        <form onSubmit={docenteForm.handleSubmit(handleAgregarDocente)} className="space-y-4">
                            <div>
                                <Label htmlFor="docente-id">ID del Docente (Máx. 10 caracteres)</Label>
                                <Input id="docente-id" {...docenteForm.register('id')} />
                                {docenteForm.formState.errors.id && <p className="text-red-500 text-sm">{docenteForm.formState.errors.id.message}</p>}
                            </div>
                            <div>
                                <Label htmlFor="docente-nombre">Nombre del Docente</Label>
                                <Input id="docente-nombre" {...docenteForm.register('nombre')} />
                                {docenteForm.formState.errors.nombre && <p className="text-red-500 text-sm">{docenteForm.formState.errors.nombre.message}</p>}
                            </div>
                            <div>
                                <Label htmlFor="docente-horas">Horas Máximas por Semana</Label>
                                <Input id="docente-horas" type="number" {...docenteForm.register('horasMaximas')} />
                                {docenteForm.formState.errors.horasMaximas && <p className="text-red-500 text-sm">{docenteForm.formState.errors.horasMaximas.message}</p>}
                            </div>
                            <DialogFooter>
                                <Button type="button" variant="outline" onClick={() => setAddDialogOpen(false)}>Cancelar</Button>
                                <Button type="submit">Agregar Docente</Button>
                            </DialogFooter>
                        </form>
                        </DialogContent>
                    </Dialog>
                    </CardTitle>
                    <div className="relative pt-2">
                        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input 
                            placeholder="Buscar docente por nombre o ID..."
                            value={filtroDocente}
                            onChange={(e) => setFiltroDocente(e.target.value)}
                            className="pl-8"
                        />
                    </div>
                    <CardDescription className="pt-2">
                        {filtroDocente ? `Mostrando ${docentesFiltrados.length} de ${totalDocentes} docentes.` : `Total de docentes: ${totalDocentes}.`}
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <ScrollArea className="h-[calc(100vh-22rem)]">
                        <div className="space-y-2">
                            {docentesFiltrados.map(docente => {
                                const horasAsignadas = horasAsignadasPorDocente[docente.id] || 0;
                                const sobrepasaLimite = horasAsignadas > docente.horasMaximas;
                                return (
                                <div key={docente.id} className="flex items-center justify-between p-3 rounded-md border gap-2">
                                    <div className="flex items-center gap-4 flex-grow min-w-0">
                                        <User className="w-6 h-6 text-muted-foreground flex-shrink-0" />
                                        <div className="flex-grow min-w-0">
                                            <p className="font-semibold truncate" title={docente.nombre}>{docente.nombre}</p>
                                            <div className="flex items-center gap-2">
                                                <p className="text-sm text-muted-foreground block">ID: {docente.id}</p>
                                                <Badge variant={sobrepasaLimite ? 'destructive' : 'secondary'}>
                                                    {horasAsignadas} / {docente.horasMaximas} hrs
                                                </Badge>
                                            </div>
                                            <div className="flex flex-wrap gap-1 mt-2">
                                                {(asignaturasPorDocente[docente.id] || []).map(({asignaturaNombre, grupos}) => (
                                                    <TooltipProvider key={asignaturaNombre}>
                                                        <Tooltip>
                                                            <TooltipTrigger>
                                                                <Badge variant="secondary" className="font-normal">
                                                                     {asignaturaNombre}
                                                                </Badge>
                                                            </TooltipTrigger>
                                                            <TooltipContent>
                                                                <p>Grupos: {grupos.join(', ')}</p>
                                                            </TooltipContent>
                                                        </Tooltip>
                                                    </TooltipProvider>
                                                ))}
                                            </div>
                                        </div>
                                    </div>
                                    <div className='flex items-center gap-1 flex-shrink-0'>
                                        <TooltipProvider>
                                            <Tooltip>
                                                <TooltipTrigger asChild>
                                                    <Button 
                                                        variant="ghost" 
                                                        size="icon" 
                                                        onClick={() => actualizarDocente(docente.id, { horarioPreferencial: !docente.horarioPreferencial })}
                                                        className={cn(docente.horarioPreferencial && "text-yellow-500 bg-yellow-100")}
                                                    >
                                                        <Star className="w-4 h-4" />
                                                    </Button>
                                                </TooltipTrigger>
                                                <TooltipContent>
                                                    <p>{docente.horarioPreferencial ? 'Quitar horario preferencial' : 'Marcar como horario preferencial'}</p>
                                                </TooltipContent>
                                            </Tooltip>
                                            <Tooltip>
                                                <TooltipTrigger asChild>
                                                    <Button variant="outline" size="icon" onClick={() => handleOpenRestrictions(docente.id)}>
                                                        <Clock className="w-4 h-4" />
                                                    </Button>
                                                </TooltipTrigger>
                                                <TooltipContent><p>Editar Restricciones</p></TooltipContent>
                                            </Tooltip>
                                            <Tooltip>
                                                <TooltipTrigger asChild>
                                                     <Button variant="outline" size="icon" onClick={() => handleOpenEditDialog(docente)}>
                                                        <Pencil className="w-4 h-4" />
                                                    </Button>
                                                </TooltipTrigger>
                                                <TooltipContent><p>Editar Docente</p></TooltipContent>
                                            </Tooltip>
                                            <Tooltip>
                                                <TooltipTrigger asChild>
                                                    <Button variant="destructive" size="icon" onClick={() => eliminarDocente(docente.id)}>
                                                        <Trash2 className="w-4 h-4" />
                                                    </Button>
                                                </TooltipTrigger>
                                                <TooltipContent><p>Eliminar Docente</p></TooltipContent>
                                            </Tooltip>
                                        </TooltipProvider>
                                    </div>
                                </div>
                            )})}
                        </div>
                    </ScrollArea>
                </CardContent>
            </Card>
            {selectedDocenteId && (
                <RestrictionsModal 
                    docenteId={selectedDocenteId} 
                    isOpen={isRestrictionsOpen}
                    setIsOpen={setRestrictionsOpen}
                />
            )}
             <EditTeacherModal
                docente={editingDocente}
                isOpen={isEditDialogOpen}
                setIsOpen={setEditDialogOpen}
            />
        </div>
    );
}

    