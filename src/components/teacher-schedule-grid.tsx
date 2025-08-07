
'use client';

import { useTimetable } from './timetable-provider';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './ui/table';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { useMemo } from 'react';

interface TeacherScheduleGridProps {
  docenteId: string;
}

export function TeacherScheduleGrid({ docenteId }: TeacherScheduleGridProps) {
  const { horario, asignaturas, grupos, bloquesHorarios, dias, docentes } = useTimetable();

  const docenteActual = docentes[docenteId];

  const horarioDocente = useMemo(() => {
    const horarioInvertido: Record<string, Record<string, { asignaturaId: string; grupoId: string; grupoNombre: string } | 'RECESO' | null>> = {};
    
    dias.forEach(dia => {
      horarioInvertido[dia] = {};
      bloquesHorarios.forEach(bloque => {
        horarioInvertido[dia][bloque.id] = null;
        if (bloque.id === 'bh4') {
          horarioInvertido[dia][bloque.id] = 'RECESO';
        }
      });
    });

    Object.entries(horario).forEach(([grupoId, horarioGrupo]) => {
      const grupoInfo = grupos.find(g => g.id === grupoId);
      if (!grupoInfo) return;

      Object.entries(horarioGrupo).forEach(([dia, horarioDia]) => {
        Object.entries(horarioDia).forEach(([bloqueId, celda]) => {
          if (typeof celda === 'object' && celda?.docenteId === docenteId) {
            horarioInvertido[dia as Dia][bloqueId] = {
              asignaturaId: celda.asignaturaId,
              grupoId: grupoId,
              grupoNombre: grupoInfo.nombre
            };
          }
        });
      });
    });

    return horarioInvertido;
  }, [docenteId, horario, grupos, dias, bloquesHorarios]);

  if (!docenteActual) {
    return (
      <Card className="h-full flex items-center justify-center">
        <CardContent className="text-center p-6">
          <p className="text-lg text-muted-foreground">El docente no fue encontrado.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="shadow-lg">
      <CardHeader>
        <CardTitle>Horario para {docenteActual.nombre}</CardTitle>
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
                    const celda = horarioDocente[dia]?.[bloque.id];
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
                        return (
                          <TableCell key={dia} style={{ backgroundColor: asignatura?.color + '20' }}>
                            <div
                              className="p-2 rounded-md h-full flex flex-col justify-center"
                              style={{ borderLeft: `4px solid ${asignatura?.color}` }}
                            >
                              <p className="font-semibold">{asignatura?.nombre}</p>
                              <p className="text-xs text-muted-foreground">Grupo: {celda.grupoNombre}</p>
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
