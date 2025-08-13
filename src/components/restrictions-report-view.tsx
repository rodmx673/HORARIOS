
'use client';

import { useTimetable } from '@/components/timetable-provider';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Star } from 'lucide-react';
import React from 'react';
import { Badge } from './ui/badge';

export function RestrictionsReportView() {
    const { docentes, restricciones, horariosFijos, asignaturas, grupos, bloquesHorarios, dias } = useTimetable();

    const sortedDocentes = React.useMemo(() => 
        Object.values(docentes).sort((a, b) => a.nombre.localeCompare(b.nombre)),
        [docentes]
    );

    const sortedHorariosFijos = React.useMemo(() => 
        [...horariosFijos].sort((a,b) => {
            const grupoA = grupos.find(g => g.id === a.grupoId)?.nombre || '';
            const grupoB = grupos.find(g => g.id === b.grupoId)?.nombre || '';
            const diaCompare = dias.indexOf(a.dia) - dias.indexOf(b.dia);
            const bloqueCompare = a.bloqueId.localeCompare(b.bloqueId);

            if (grupoA.localeCompare(grupoB) !== 0) return grupoA.localeCompare(grupoB);
            if (diaCompare !== 0) return diaCompare;
            return bloqueCompare;
        }),
        [horariosFijos, grupos, dias]
    );


    return (
        <div className="space-y-6">
            <Card>
                <CardHeader>
                    <CardTitle>Reporte Global de Restricciones de Docentes</CardTitle>
                    <CardDescription>
                        Esta tabla resume todas las restricciones de disponibilidad y configuración para cada docente. Úsala para diagnosticar posibles conflictos al generar horarios.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <ScrollArea className="h-[40vh] border rounded-lg">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead className="w-[20%]">Docente</TableHead>
                                    <TableHead className="text-center">Pref.</TableHead>
                                    <TableHead>Días No Disponibles</TableHead>
                                    <TableHead>Bloques Prohibidos</TableHead>
                                    <TableHead className="text-center">Max. Clases/Día</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {sortedDocentes.map(docente => {
                                    const restriccion = restricciones[docente.id] || {};
                                    return (
                                        <TableRow key={docente.id}>
                                            <TableCell className="font-medium">{docente.nombre}</TableCell>
                                            <TableCell className="text-center">
                                                {docente.horarioPreferencial && <Star className="w-4 h-4 text-yellow-500" />}
                                            </TableCell>
                                            <TableCell>
                                                {restriccion.diasNoDisponibles?.length ? 
                                                    restriccion.diasNoDisponibles.map(d => <Badge key={d} variant="outline" className="mr-1">{d}</Badge>) : 
                                                    <span className="text-muted-foreground">Ninguno</span>}
                                            </TableCell>
                                            <TableCell>
                                                {Object.entries(restriccion.bloquesProhibidos || {}).map(([dia, bloques]) =>
                                                     bloques.length > 0 && (
                                                        <div key={dia} className="mb-1">
                                                            <strong className="text-xs">{dia}: </strong> 
                                                            <span className="text-xs text-muted-foreground">
                                                                {bloques.map(bId => bloquesHorarios.find(b => b.id === bId)?.hora).join(', ')}
                                                            </span>
                                                        </div>
                                                    )
                                                ).filter(Boolean).length > 0 ? Object.entries(restriccion.bloquesProhibidos || {}).map(([dia, bloques]) =>
                                                     bloques.length > 0 && (
                                                        <div key={dia} className="mb-1">
                                                            <strong className="text-xs">{dia}: </strong> 
                                                            <span className="text-xs text-muted-foreground">
                                                                {bloques.map(bId => bloquesHorarios.find(b => b.id === bId)?.hora).join(', ')}
                                                            </span>
                                                        </div>
                                                    )
                                                ) : <span className="text-muted-foreground">Ninguno</span>
                                            }
                                            </TableCell>
                                            <TableCell className="text-center">
                                                {restriccion.maxClasesPorDia || <span className="text-muted-foreground">Sin límite</span>}
                                            </TableCell>
                                        </TableRow>
                                    );
                                })}
                            </TableBody>
                        </Table>
                    </ScrollArea>
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle>Reporte de Horarios Fijos Institucionales</CardTitle>
                    <CardDescription>
                        Estos son los bloques que están permanentemente asignados y que el algoritmo no puede modificar.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <ScrollArea className="h-[30vh] border rounded-lg">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Grupo</TableHead>
                                    <TableHead>Día</TableHead>
                                    <TableHead>Bloque</TableHead>
                                    <TableHead>Asignatura</TableHead>
                                    <TableHead>Docente</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {sortedHorariosFijos.length > 0 ? (
                                    sortedHorariosFijos.map(hf => (
                                        <TableRow key={hf.id}>
                                            <TableCell>{grupos.find(g => g.id === hf.grupoId)?.nombre}</TableCell>
                                            <TableCell>{hf.dia}</TableCell>
                                            <TableCell>{bloquesHorarios.find(b => b.id === hf.bloqueId)?.hora}</TableCell>
                                            <TableCell>{asignaturas[hf.asignaturaId]?.nombre}</TableCell>
                                            <TableCell>{docentes[hf.docenteId]?.nombre}</TableCell>
                                        </TableRow>
                                    ))
                                ) : (
                                    <TableRow>
                                        <TableCell colSpan={5} className="text-center text-muted-foreground">
                                            No hay horarios fijos configurados.
                                        </TableCell>
                                    </TableRow>
                                )}
                            </TableBody>
                        </Table>
                    </ScrollArea>
                </CardContent>
            </Card>
        </div>
    );
}
