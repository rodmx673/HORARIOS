
'use client';

import { AppHeader } from '@/components/app-header';
import { TeacherManagementView } from '@/components/teacher-management-view';
import { TeacherScheduleGrid } from '@/components/teacher-schedule-grid';
import { TimetableGrid } from '@/components/timetable-grid';
import { TimetableProvider, useTimetable } from '@/components/timetable-provider';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Users, BookUser, Loader2, Contact, ClipboardList, BookCopy, Pin, AlertTriangle, Wand2, FileCog, ListFilter } from 'lucide-react';
import React, {useMemo, useState, useEffect, useRef} from 'react';
import { AcademicDistributionView } from '@/components/academic-distribution-view';
import { SubjectManagementView } from '@/components/subject-management-view';
import { FixedScheduleView } from '@/components/fixed-schedule-view';
import { ManualAssignmentView } from '@/components/manual-assignment-view';
import { RestrictionsReportView } from '@/components/restrictions-report-view';
import { AlgorithmCriteriaView } from '@/components/algorithm-criteria-view';
import { Button } from '@/components/ui/button';


function GroupTimetableView() {
  const { grupos, grupoSeleccionado, setGrupoSeleccionado, isLoaded } = useTimetable();
  
  if (!isLoaded) {
    return (
      <div className="flex items-center justify-center h-full">
        <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <>
      {grupos.length > 0 ? (
        <div className="space-y-4">
          <div className="flex items-center gap-4">
            <Label htmlFor="grupo-selector" className="text-lg">Selecciona un grupo:</Label>
            <Select value={grupoSeleccionado || ''} onValueChange={setGrupoSeleccionado}>
              <SelectTrigger id="grupo-selector" className="w-[180px]">
                <SelectValue placeholder="Selecciona un grupo" />
              </SelectTrigger>
              <SelectContent>
                {grupos.map(grupo => (
                  <SelectItem key={grupo.id} value={grupo.id}>
                    {grupo.nombre}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <TimetableGrid grupoId={grupoSeleccionado || ''} isEditable={false} />
        </div>
      ) : (
        <div className="flex items-center justify-center h-full">
          <p className="text-muted-foreground">Crea un grupo en el panel de configuración para empezar.</p>
        </div>
      )}
    </>
  );
}

function TeacherTimetableView() {
    const { grupos, docentes, docenteSeleccionado, setDocenteSeleccionado, grupoSeleccionado, isLoaded, asignacionDocentes } = useTimetable();
    const [showAllTeachers, setShowAllTeachers] = useState(false);
    const prevGrupoRef = useRef<string | null>(null);

    const docentesDelGrupo = useMemo(() => {
        if (!grupoSeleccionado || !asignacionDocentes[grupoSeleccionado]) return [];
        const idsDocentes = new Set(Object.values(asignacionDocentes[grupoSeleccionado]));
        return Object.values(docentes).filter(d => idsDocentes.has(d.id));
    }, [grupoSeleccionado, asignacionDocentes, docentes]);

    const teachersToShow = showAllTeachers ? Object.values(docentes) : docentesDelGrupo;

    useEffect(() => {
      if (prevGrupoRef.current !== grupoSeleccionado) {
        setDocenteSeleccionado(null);
        setShowAllTeachers(false);
        prevGrupoRef.current = grupoSeleccionado;
      }
    }, [grupoSeleccionado, setDocenteSeleccionado]);

    useEffect(() => {
        const isSelectedInList = teachersToShow.some(d => d.id === docenteSeleccionado);
        if (docenteSeleccionado && !isSelectedInList) {
            setDocenteSeleccionado(null);
        }
    }, [showAllTeachers, teachersToShow, docenteSeleccionado, setDocenteSeleccionado]);

    if (!isLoaded) {
      return (
        <div className="flex items-center justify-center h-full">
          <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
        </div>
      );
    }

    return (
        <>
            {Object.keys(docentes).length > 0 ? (
                 <div className="space-y-4">
                    <div className="flex items-center gap-4">
                        <Label htmlFor="docente-selector" className="text-lg">Selecciona un docente:</Label>
                        <Select value={docenteSeleccionado || ''} onValueChange={setDocenteSeleccionado}>
                            <SelectTrigger id="docente-selector" className="w-[280px]">
                                <SelectValue placeholder="Selecciona un docente" />
                            </SelectTrigger>
                            <SelectContent>
                                {teachersToShow.map(docente => (
                                    <SelectItem key={docente.id} value={docente.id}>
                                        {docente.id} - {docente.nombre}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        <Button variant="outline" onClick={() => setShowAllTeachers(prev => !prev)} disabled={!grupoSeleccionado}>
                            <ListFilter className="mr-2 h-4 w-4" />
                            {showAllTeachers ? `Mostrar solo de ${grupos.find(g => g.id === grupoSeleccionado)?.nombre || 'grupo actual'}` : "Mostrar todos"}
                        </Button>
                    </div>
                    {docenteSeleccionado ? (
                        <TeacherScheduleGrid docenteId={docenteSeleccionado} highlightedGroupId={grupoSeleccionado} />
                    ) : (
                        <div className="flex items-center justify-center h-full pt-10">
                            <p className="text-muted-foreground">Selecciona un docente para ver su horario.</p>
                        </div>
                    )}
                </div>
            ) : (
                <div className="flex items-center justify-center h-full">
                    <p className="text-muted-foreground">Agrega un docente en el panel de configuración para empezar.</p>
                </div>
            )}
        </>
    )
}

function AppContent() {
  return (
      <div className="flex h-screen bg-background text-foreground">
        <div className="flex-1 flex flex-col">
          <AppHeader />
          <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
            <Tabs defaultValue="por-grupo" className="w-full">
                <TabsList className="mb-4 flex-wrap h-auto justify-start">
                    <TabsTrigger value="por-grupo"><Users className="w-4 h-4 mr-2" />Vista por Grupo</TabsTrigger>
                    <TabsTrigger value="por-docente"><BookUser className="w-4 h-4 mr-2" />Vista por Docente</TabsTrigger>
                    <TabsTrigger value="asignacion-manual"><Wand2 className="w-4 h-4 mr-2" />Asignación Manual</TabsTrigger>
                    <TabsTrigger value="distribucion-academica"><ClipboardList className="w-4 h-4 mr-2" />Distribución Académica</TabsTrigger>
                    <TabsTrigger value="gestion-docentes"><Contact className="w-4 h-4 mr-2" />Gestión de Docentes</TabsTrigger>
                    <TabsTrigger value="gestion-asignaturas"><BookCopy className="w-4 h-4 mr-2" />Gestión de Asignaturas</TabsTrigger>
                    <TabsTrigger value="horarios-fijos"><Pin className="w-4 h-4 mr-2" />Horarios Fijos</TabsTrigger>
                    <TabsTrigger value="reporte-restricciones"><AlertTriangle className="w-4 h-4 mr-2" />Reporte de Restricciones</TabsTrigger>
                    <TabsTrigger value="criterios-algoritmo"><FileCog className="w-4 h-4 mr-2" />Criterios del Algoritmo</TabsTrigger>
                </TabsList>
                <TabsContent value="por-grupo">
                    <GroupTimetableView />
                </TabsContent>
                <TabsContent value="por-docente">
                    <TeacherTimetableView />
                </TabsContent>
                <TabsContent value="asignacion-manual">
                    <ManualAssignmentView />
                </TabsContent>
                 <TabsContent value="distribucion-academica">
                    <AcademicDistributionView />
                </TabsContent>
                <TabsContent value="gestion-docentes">
                    <TeacherManagementView />
                </TabsContent>
                <TabsContent value="gestion-asignaturas">
                    <SubjectManagementView />
                </TabsContent>
                <TabsContent value="horarios-fijos">
                    <FixedScheduleView />
                </TabsContent>
                <TabsContent value="reporte-restricciones">
                    <RestrictionsReportView />
                </TabsContent>
                <TabsContent value="criterios-algoritmo">
                    <AlgorithmCriteriaView />
                </TabsContent>
            </Tabs>
          </main>
        </div>
      </div>
  );
}

export default function Home() {
  return (
    <TimetableProvider>
      <AppContent />
    </TimetableProvider>
  );
}
