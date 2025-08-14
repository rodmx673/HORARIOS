"use client";

import { useTimetable } from "@/lib/hooks/use-timetable";
import { TimetableGrid } from "@/components/timetable-grid";
import { Loader2 } from "lucide-react";
import { Label } from "@/components/ui/label";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";

export default function GroupTimetableView() {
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
