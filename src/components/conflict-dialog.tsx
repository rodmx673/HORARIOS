
'use client';

import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogAction,
} from '@/components/ui/alert-dialog';
import { type Conflicto } from '@/types';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './ui/table';
import { ScrollArea } from './ui/scroll-area';

interface ConflictDialogProps {
  isOpen: boolean;
  onClose: () => void;
  conflictos: Conflicto[];
}

export function ConflictDialog({ isOpen, onClose, conflictos }: ConflictDialogProps) {
  return (
    <AlertDialog open={isOpen} onOpenChange={onClose}>
      <AlertDialogContent className="max-w-3xl">
        <AlertDialogHeader>
          <AlertDialogTitle>Conflictos de Generación de Horario</AlertDialogTitle>
          <AlertDialogDescription>
            No se pudo generar un horario válido debido a las siguientes restricciones. Por favor, revísalas y ajústalas para continuar.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <ScrollArea className="max-h-[60vh] border rounded-md">
            <Table>
                <TableHeader>
                    <TableRow>
                        <TableHead>Docente</TableHead>
                        <TableHead>Tipo de Conflicto</TableHead>
                        <TableHead>Detalle</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {conflictos.map((conflicto, index) => (
                        <TableRow key={index}>
                            <TableCell className="font-medium">{conflicto.docente}</TableCell>
                            <TableCell>{conflicto.tipo}</TableCell>
                            <TableCell>{conflicto.detalle}</TableCell>
                        </TableRow>
                    ))}
                </TableBody>
            </Table>
        </ScrollArea>
        <AlertDialogFooter>
          <AlertDialogAction onClick={onClose}>Entendido</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
