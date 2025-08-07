
'use client';

import { TimetableStore, useTimetableStore } from '@/hooks/use-timetable-store';
import { type RestriccionesDocente, type Dia, type Conflicto, type HorarioFijo } from '@/types';
import { createContext, useContext, type ReactNode } from 'react';
import { ConflictDialog } from './conflict-dialog';

// Export interfaces from here to be available in other components
export type { RestriccionesDocente, Dia, Conflicto, HorarioFijo };

const TimetableContext = createContext<TimetableStore | null>(null);

export function TimetableProvider({ children }: { children: ReactNode }) {
  const store = useTimetableStore();
  return (
    <TimetableContext.Provider value={store}>
      {children}
      <ConflictDialog 
        isOpen={store.showConflictDialog}
        onClose={store.hideConflictDialog}
        conflictos={store.conflictos}
      />
    </TimetableContext.Provider>
  );
}

export function useTimetable() {
  const context = useContext(TimetableContext);
  if (!context) {
    throw new Error('useTimetable debe ser usado dentro de un TimetableProvider');
  }
  return context;
}
