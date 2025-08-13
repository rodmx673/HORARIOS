
'use client';

import { useTimetable } from './timetable-provider';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './ui/table';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Pin } from 'lucide-react';
import { cn } from '@/lib/utils';

interface TimetableGridProps {
  grupoId: string;
}

export function TimetableGrid({ grupoId }: TimetableGridProps) {
  const { horario, asignaturas, grupos, bloquesHorarios, dias, docentes, isLoaded } = useTimetable();

  const grupoActual = grupos.find(g => g.id === grupoId);
  const horarioGrupo = horario[grupoId];

  if (!isLoaded) {
    return (
        <Card className="h-full flex items-center justify-center">
            <CardContent className="text-center p-6">
                 {/* Puedes agregar un spinner aquí si lo deseas */}
            </CardContent>
        </Card>
    )
  }

  if (!grupoActual) {
    return (
      <Card className="h-full flex items-center justify-center">
        <CardContent className="text-center p-6">
          <p className="text-lg text-muted-foreground">El grupo no fue encontrado.</p>
        </CardContent>
      </Card>
    );
  }
  
  if (!horarioGrupo) {
    return (
      <Card className="h-full flex items-center justify-center">
        <CardContent className="text-center p-6">
          <p className="text-lg text-muted-foreground">Aún no se ha generado un horario para este grado. Haz clic en "Generar" para empezar.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="shadow-lg">
      <CardHeader>
        <CardTitle>Horario para {grupoActual.nombre}</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="border rounded-lg overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-32">Hora</TableHead>
                {dias.map(dia => (
                  <TableHead key={dia}>{dia}</TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {bloquesHorarios.map(bloque => (
                <TableRow key={bloque.id}>
                  <TableCell className="font-medium align-top h-24">{bloque.hora}</TableCell>
                  {dias.map(dia => {
                    const celda = horarioGrupo?.[dia]?.[bloque.id];
                    if (celda) {
                      if (celda === 'RECESO') {
                        return (
                          <TableCell key={dia} className="bg-gray-200 dark:bg-gray-700 text-center font-medium">
                            RECESO
                          </TableCell>
                        );
                      }
                      if (typeof celda === 'object' && celda !== null) {
                        const asignatura = asignaturas[celda.asignaturaId];
                        const docente = docentes[celda.docenteId];
                        return (
                          <TableCell key={dia} className={cn(celda.fijo && 'bloque fijo')} style={!celda.fijo ? { backgroundColor: asignatura?.color + '20' } : {}}>
                            <div
                              className="p-2 rounded-md h-full flex flex-col justify-center relative"
                              style={!celda.fijo ? { borderLeft: `4px solid ${asignatura?.color}` } : {}}
                            >
                              {celda.fijo && <Pin className="w-3 h-3 absolute top-1 right-1 text-muted-foreground" />}
                              <p className="font-semibold">{asignatura?.nombre}</p>
                              <p className="text-xs text-muted-foreground">{docente?.nombre}</p>
                            </div>
                          </TableCell>
                        );
                      }
                    }
                    return <TableCell key={dia}></TableCell>;
                  })}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}
