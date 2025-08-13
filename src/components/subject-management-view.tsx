
'use client';

import { useTimetable } from '@/components/timetable-provider';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import React, { useState, useMemo, useEffect } from 'react';
import { type Asignatura } from '@/types';
import { Pencil, PlusCircle, Trash2, Copy, Check, X } from 'lucide-react';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogDescription } from './ui/dialog';
import { Label } from './ui/label';
import { z } from 'zod';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from './ui/tooltip';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from './ui/alert-dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';


const subjectSchema = z.object({
  nombre: z.string().min(3, "El nombre debe tener al menos 3 caracteres."),
  horasSemanales: z.coerce.number().min(1, "Las horas deben ser al menos 1."),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Debe ser un color hexadecimal válido (ej. #RRGGBB)"),
});

function CopiarHorarioDialog({ 
  isOpen, 
  onClose, 
  onCopy,
  gradoActual
}: { 
  isOpen: boolean; 
  onClose: () => void; 
  onCopy: (gradoDestino: string) => void;
  gradoActual: string | null;
}) {
  const [gradoDestino, setGradoDestino] = useState<string>('');

  const handleCopiar = () => {
    if (!gradoDestino) return;
    onCopy(gradoDestino);
  };

  const gradosDisponibles = ["1", "2", "3"].filter(g => g !== gradoActual);

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Copiar Configuración Entre Grados</DialogTitle>
          <DialogDescription>
            Selecciona el grado destino para copiar la configuración de asignaturas y la estructura del horario. Esto sobreescribirá la configuración del grado destino.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 py-4">
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="grado-destino" className="text-right">
              Grado Destino
            </Label>
            <Select value={gradoDestino} onValueChange={setGradoDestino}>
              <SelectTrigger className="col-span-3">
                <SelectValue placeholder="Seleccionar grado destino" />
              </SelectTrigger>
              <SelectContent>
                {gradosDisponibles.map(g => (
                     <SelectItem key={g} value={g}>{g}° Grado</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <Button onClick={handleCopiar} disabled={!gradoDestino}>
            Copiar Configuración
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function SubjectDialog({
  isOpen,
  setIsOpen,
  subject,
  grade,
  onSave,
}: {
  isOpen: boolean;
  setIsOpen: (isOpen: boolean) => void;
  subject: Asignatura | null;
  grade: string | null;
  onSave: (data: z.infer<typeof subjectSchema>, subjectId?: string) => void;
}) {
  const { obtenerColorMateria } = useTimetable();

  const form = useForm<z.infer<typeof subjectSchema>>({
    resolver: zodResolver(subjectSchema),
    defaultValues: { nombre: '', horasSemanales: 1, color: '#A1A1AA' },
  });

  const colorValue = form.watch('color');

  React.useEffect(() => {
    if (isOpen) {
      form.reset(subject 
        ? { nombre: subject.nombre, horasSemanales: subject.horasSemanales, color: subject.color } 
        : { nombre: '', horasSemanales: 1, color: obtenerColorMateria('') }
      );
    }
  }, [subject, isOpen, form, obtenerColorMateria]);
  
  const onSubmit = (data: z.infer<typeof subjectSchema>) => {
    onSave(data, subject?.id);
  };
  
  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{subject ? 'Editar Asignatura' : `Agregar Asignatura a ${grade}° Grado`}</DialogTitle>
        </DialogHeader>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <Label htmlFor="nombre">Nombre</Label>
            <Input id="nombre" {...form.register('nombre')} />
            {form.formState.errors.nombre && <p className="text-red-500 text-sm">{form.formState.errors.nombre.message}</p>}
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="horasSemanales">Horas Semanales</Label>
              <Input id="horasSemanales" type="number" {...form.register('horasSemanales')} />
              {form.formState.errors.horasSemanales && <p className="text-red-500 text-sm">{form.formState.errors.horasSemanales.message}</p>}
            </div>
             <div>
                <Label htmlFor="color">Color</Label>
                <div className="flex items-center gap-2">
                    <Input 
                      id="color-picker" 
                      type="color" 
                      value={colorValue}
                      onChange={(e) => form.setValue('color', e.target.value, { shouldValidate: true })}
                      className="p-1 h-10 w-14"
                    />
                    <Input 
                      id="color-text"
                      {...form.register('color')}
                      className="h-10"
                    />
                </div>
                {form.formState.errors.color && <p className="text-red-500 text-sm">{form.formState.errors.color.message}</p>}
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setIsOpen(false)}>Cancelar</Button>
            <Button type="submit">Guardar</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

const ContadorHoras = ({ grado }: { grado: string }) => {
    const { asignaturas, horasObjetivoPorGrado, setHorasObjetivoPorGrado } = useTimetable();
    const [isEditing, setIsEditing] = useState(false);
    const [localHoras, setLocalHoras] = useState(horasObjetivoPorGrado[grado] || 35);

    useEffect(() => {
        setLocalHoras(horasObjetivoPorGrado[grado] || 35);
    }, [horasObjetivoPorGrado, grado]);

    const horasReales = useMemo(() => {
        return Object.values(asignaturas)
            .filter(a => a.grado === grado)
            .reduce((suma, a) => suma + a.horasSemanales, 0);
    }, [asignaturas, grado]);

    const horasObjetivo = horasObjetivoPorGrado[grado] || 35;
    const esCorrecto = horasReales === horasObjetivo;

    const handleSave = () => {
        setHorasObjetivoPorGrado(grado, localHoras);
        setIsEditing(false);
    };

    const handleCancel = () => {
        setLocalHoras(horasObjetivo);
        setIsEditing(false);
    };

    return (
        <div className="flex items-center gap-4 p-2 bg-muted/50 rounded-md">
            <div className="flex items-center">
                <span className="text-sm font-medium mr-2">Total de horas semanales:</span>
                <span className="font-bold text-lg">{horasReales}</span>
            </div>
            <div className="flex items-center">
                {esCorrecto ? (
                    <span className="flex items-center text-green-600 font-medium">
                        <span className="w-3 h-3 bg-green-500 rounded-full mr-2 animate-pulse"></span>
                        Total Correcto ({horasObjetivo})
                    </span>
                ) : (
                    <span className="flex items-center text-destructive font-medium">
                        <span className="w-3 h-3 bg-destructive rounded-full mr-2"></span>
                        Revisar (debe ser {horasObjetivo})
                    </span>
                )}
            </div>
            <div className="flex items-center gap-2">
                {isEditing ? (
                    <>
                        <Input 
                            type="number" 
                            value={localHoras}
                            onChange={(e) => setLocalHoras(Number(e.target.value))}
                            className="w-20 h-8"
                        />
                        <Button size="icon" className="h-8 w-8" onClick={handleSave}><Check className="w-4 h-4" /></Button>
                        <Button size="icon" variant="ghost" className="h-8 w-8" onClick={handleCancel}><X className="w-4 h-4" /></Button>
                    </>
                ) : (
                    <TooltipProvider>
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setIsEditing(true)}>
                                    <Pencil className="w-4 h-4" />
                                </Button>
                            </TooltipTrigger>
                            <TooltipContent>
                                <p>Editar horas objetivo</p>
                            </TooltipContent>
                        </Tooltip>
                    </TooltipProvider>
                )}
            </div>
        </div>
    );
};


export function SubjectManagementView() {
    const { asignaturas, agregarAsignatura, editarAsignatura, eliminarAsignatura, isLoaded, copiarHorarioEntreGrados } = useTimetable();
    
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [editingSubject, setEditingSubject] = useState<Asignatura | null>(null);
    const [selectedGrade, setSelectedGrade] = useState<string | null>(null);
    const [isConfirmDeleteDialogOpen, setConfirmDeleteDialogOpen] = useState(false);
    const [subjectToDelete, setSubjectToDelete] = useState<string | null>(null);
    const [activeGradeTab, setActiveGradeTab] = useState<string>('1');
    const [isCopyModalOpen, setIsCopyModalOpen] = useState(false);


    const handleOpenDialog = (subject: Asignatura | null, grade: string | null = null) => {
      setEditingSubject(subject);
      setSelectedGrade(subject ? subject.grado : grade);
      setIsDialogOpen(true);
    }
    
    const handleSaveSubject = (data: z.infer<typeof subjectSchema>, subjectId?: string) => {
        let success = false;
        if (subjectId) { // Editing
            success = editarAsignatura(subjectId, data);
        } else if (activeGradeTab) { // Adding
            success = agregarAsignatura({ ...data, grado: activeGradeTab });
        }
        if (success) {
            setIsDialogOpen(false);
        }
    };
    
    const handleDeleteSubject = (subjectId: string) => {
        setSubjectToDelete(subjectId);
        setConfirmDeleteDialogOpen(true);
    };

    const confirmDelete = () => {
      if (subjectToDelete) {
        eliminarAsignatura(subjectToDelete);
      }
      setConfirmDeleteDialogOpen(false);
      setSubjectToDelete(null);
    }

    const subjectsByGrade = useMemo(() => {
        const grouped: Record<string, Asignatura[]> = { '1': [], '2': [], '3': [] };
        const subjectOrder: Record<string, string[]> = {
             "1": ["Español 1", "Inglés 1", "Artes 1", "Matemáticas 1", "Ciencias 1 (Biología)", "Geografía 1", "Historia 1", "Formación Cívica y Ética 1", "Tecnología 1", "Educación Física 1", "Vida Saludable 1", "Tutoría 1"],
             "2": ["Español 2", "Inglés 2", "Artes 2", "Matemáticas 2", "Ciencias 2 (Física)", "Historia 2", "Formación Cívica y Ética 2", "Tecnología 2", "Educación Física 2", "Vida Saludable 2", "Tutoría 2"],
             "3": ["Español 3", "Inglés 3", "Artes 3", "Matemáticas 3", "Ciencias 3 (Química)", "Historia 3", "Formación Cívica y Ética 3", "Tecnología 3", "Educación Física 3", "Vida Saludable 3", "Tutoría 3"]
        };

        Object.values(asignaturas).forEach(asignatura => {
            if (asignatura.grado && grouped[asignatura.grado]) {
                grouped[asignatura.grado].push(asignatura);
            }
        });
        
        for (const grade in grouped) {
            const order = subjectOrder[grade] || [];
            grouped[grade].sort((a, b) => {
                const indexA = order.indexOf(a.nombre);
                const indexB = order.indexOf(b.nombre);
                if (indexA !== -1 && indexB !== -1) {
                    return indexA - indexB;
                }
                if (indexA !== -1) return -1;
                if (indexB !== -1) return 1;
                return a.nombre.localeCompare(b.nombre);
            });
        }
        return grouped;
    }, [asignaturas]);

    if (!isLoaded) {
        return <div>Cargando...</div>;
    }

    return (
        <div className="space-y-6">
            <Card>
                <CardHeader>
                    <CardTitle className="flex justify-between items-center">
                         <span>Gestión de Asignaturas</span>
                         <Button onClick={() => setIsCopyModalOpen(true)}>
                            <Copy className="mr-2 h-4 w-4" />
                            Copiar entre Grados
                        </Button>
                    </CardTitle>
                    <CardDescription>Agrega, edita o elimina las asignaturas y sus horas semanales por cada grado. Esta es la fuente maestra para toda la aplicación.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    <Tabs value={activeGradeTab} onValueChange={setActiveGradeTab}>
                        <TabsList>
                            <TabsTrigger value="1">1er Grado</TabsTrigger>
                            <TabsTrigger value="2">2do Grado</TabsTrigger>
                            <TabsTrigger value="3">3er Grado</TabsTrigger>
                        </TabsList>
                        {Object.entries(subjectsByGrade).map(([grade, subjects]) => (
                            <TabsContent key={grade} value={grade}>
                                <div className="flex justify-between items-center mb-2 mt-4">
                                    <h3 className="text-lg font-semibold">Asignaturas de Grado {grade}°</h3>
                                    <Button variant="outline" size="sm" onClick={() => handleOpenDialog(null, grade)}>
                                        <PlusCircle className="w-4 h-4 mr-2" />
                                        Agregar Asignatura
                                    </Button>
                                </div>
                                <div className="border rounded-lg overflow-auto">
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead className="w-1/2">Asignatura</TableHead>
                                            <TableHead>Horas Semanales</TableHead>
                                            <TableHead>Color</TableHead>
                                            <TableHead className="text-right">Acciones</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {subjects.map(asignatura => (
                                            <TableRow key={asignatura.id}>
                                                <TableCell className="font-medium">{asignatura.nombre}</TableCell>
                                                <TableCell>{asignatura.horasSemanales}</TableCell>
                                                <TableCell>
                                                    <div className="flex items-center gap-2">
                                                        <div className="w-6 h-6 rounded-full border" style={{ backgroundColor: asignatura.color }}></div>
                                                        <span className="font-mono text-xs">{asignatura.color}</span>
                                                    </div>
                                                </TableCell>
                                                <TableCell className="text-right space-x-1">
                                                    <TooltipProvider>
                                                        <Tooltip>
                                                            <TooltipTrigger asChild>
                                                                <Button variant="ghost" size="icon" onClick={() => handleOpenDialog(asignatura)}>
                                                                    <Pencil className="w-4 h-4" />
                                                                </Button>
                                                            </TooltipTrigger>
                                                            <TooltipContent><p>Editar Asignatura</p></TooltipContent>
                                                        </Tooltip>
                                                        <Tooltip>
                                                            <TooltipTrigger asChild>
                                                                <Button variant="ghost" size="icon" onClick={() => handleDeleteSubject(asignatura.id)}>
                                                                    <Trash2 className="w-4 h-4 text-destructive" />
                                                                </Button>
                                                            </TooltipTrigger>
                                                            <TooltipContent><p>Eliminar Asignatura</p></TooltipContent>
                                                        </Tooltip>
                                                    </TooltipProvider>
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                                </div>
                                <div className="mt-2">
                                    <ContadorHoras grado={grade} />
                                </div>
                            </TabsContent>
                        ))}
                    </Tabs>
                </CardContent>
            </Card>

            <CopiarHorarioDialog
                isOpen={isCopyModalOpen}
                onClose={() => setIsCopyModalOpen(false)}
                gradoActual={activeGradeTab}
                onCopy={(gradoDestino) => {
                    if (activeGradeTab && gradoDestino) {
                        copiarHorarioEntreGrados(activeGradeTab, gradoDestino);
                        setIsCopyModalOpen(false);
                    }
                }}
            />

            <SubjectDialog 
                isOpen={isDialogOpen}
                setIsOpen={setIsDialogOpen}
                subject={editingSubject}
                grade={activeGradeTab}
                onSave={handleSaveSubject}
            />
            <AlertDialog open={isConfirmDeleteDialogOpen} onOpenChange={setConfirmDeleteDialogOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                    <AlertDialogTitle>¿Estás realmente seguro?</AlertDialogTitle>
                    <AlertDialogDescription>
                        Esta acción es irreversible. Se eliminará la asignatura permanentemente, junto con todas sus asignaciones en la distribución académica y los horarios fijos.
                    </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                    <AlertDialogCancel onClick={() => setSubjectToDelete(null)}>Cancelar</AlertDialogCancel>
                    <AlertDialogAction onClick={confirmDelete} className="bg-destructive hover:bg-destructive/90">
                        Sí, eliminar
                    </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    );
}

// Temporary workaround to use Tabs before it's officially in the ui components
const Tabs = ({ value, onValueChange, children }: { value: string, onValueChange: (value: string) => void, children: React.ReactNode }) => {
    return (
        <div>
            <div className="flex border-b">
                {React.Children.map(children, child => {
                    if (React.isValidElement(child) && child.type === TabsList) {
                        return React.cloneElement(child as React.ReactElement<any>, { value, onValueChange });
                    }
                    return null;
                })}
            </div>
            {React.Children.map(children, child => {
                if (React.isValidElement(child) && child.type === TabsContent) {
                     if (child.props.value === value) {
                        return child;
                     }
                }
                return null;
            })}
        </div>
    );
};

const TabsList = ({ value, onValueChange, children }: { value?: string, onValueChange?: (value: string) => void, children: React.ReactNode }) => {
    return (
        <div className="inline-flex h-10 items-center justify-center rounded-md bg-muted p-1 text-muted-foreground">
            {React.Children.map(children, child => {
                 if (React.isValidElement(child) && child.type === TabsTrigger) {
                    return React.cloneElement(child as React.ReactElement<any>, { 
                        isActive: child.props.value === value, 
                        onClick: () => onValueChange?.(child.props.value) 
                    });
                 }
                 return null;
            })}
        </div>
    );
};

const TabsTrigger = ({ isActive, onClick, children, value }: { isActive?: boolean, onClick?: () => void, children: React.ReactNode, value: string }) => {
    return (
        <button
            onClick={onClick}
            data-state={isActive ? 'active' : 'inactive'}
            className="inline-flex items-center justify-center whitespace-nowrap rounded-sm px-3 py-1.5 text-sm font-medium ring-offset-background transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-sm"
        >
            {children}
        </button>
    );
};

const TabsContent = ({ children }: { children: React.ReactNode }) => <div>{children}</div>;
