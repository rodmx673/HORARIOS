"use client";

import { useTimetable } from "@/lib/hooks/use-timetable";
import { TeacherScheduleGrid } from "@/components/teacher-schedule-grid";
import { Loader2 } from "lucide-react";
import { Label } from "@/components/ui/label";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";

export default function TeacherTimetableView() {
  const { docentes, docenteSeleccionado, setDocenteSeleccionado, isLoaded } = useTimetable();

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
            <Select value={docenteSeleccionado || ''} onValueChange={(val) => setDocenteSeleccionado(val)}>
              <SelectTrigger id="docente-selector" className="w-[280px]">
                <SelectValue placeholder="Selecciona un docente" />
              </SelectTrigger>
              <SelectContent>
                {Object.values(docentes).map(docente => (
                  <SelectItem key={docente.id} value={docente.id}>
                    {docente.id} - {docente.nombre}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {docenteSeleccionado ? (
            <TeacherScheduleGrid docenteId={docenteSeleccionado} />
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
  );
}
