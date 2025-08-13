
'use client';

import { useState } from 'react';
import { useTimetable } from './timetable-provider';
import { Button } from './ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Label } from './ui/label';
import { Copy } from 'lucide-react';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from './ui/alert-dialog';

export function CopyConfigurationView() {
    const { copiarHorarioEntreGrados } = useTimetable();
    const [gradoOrigen, setGradoOrigen] = useState<string>('');
    const [gradoDestino, setGradoDestino] = useState<string>('');

    const grados = ['1', '2', '3'];

    const handleCopy = () => {
        if (!gradoOrigen || !gradoDestino) return;
        copiarHorarioEntreGrados(gradoOrigen, gradoDestino);
        setGradoOrigen('');
        setGradoDestino('');
    };
    
    const gradosDestinoDisponibles = grados.filter(g => g !== gradoOrigen);

    return (
        <Card className="max-w-2xl mx-auto">
            <CardHeader>
                <CardTitle>Copiar Configuración Entre Grados</CardTitle>
                <CardDescription>
                    Esta herramienta copia toda la configuración de asignaturas y el horario del primer grupo de un grado de origen a todos los grupos de un grado destino. Esto puede ser útil para configurar un nuevo año escolar basado en el anterior.
                </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                        <Label htmlFor="grado-origen">Grado Origen</Label>
                        <Select value={gradoOrigen} onValueChange={setGradoOrigen}>
                            <SelectTrigger id="grado-origen">
                                <SelectValue placeholder="Seleccionar grado origen" />
                            </SelectTrigger>
                            <SelectContent>
                                {grados.map(grado => (
                                    <SelectItem key={`origen-${grado}`} value={grado}>
                                        {grado}° Grado
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="grado-destino">Grado Destino</Label>
                        <Select value={gradoDestino} onValueChange={setGradoDestino} disabled={!gradoOrigen}>
                            <SelectTrigger id="grado-destino">
                                <SelectValue placeholder="Seleccionar grado destino" />
                            </SelectTrigger>
                            <SelectContent>
                                {gradosDestinoDisponibles.map(grado => (
                                    <SelectItem key={`destino-${grado}`} value={grado}>
                                        {grado}° Grado
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                </div>
                
                <AlertDialog>
                    <AlertDialogTrigger asChild>
                        <Button disabled={!gradoOrigen || !gradoDestino} className="w-full">
                            <Copy className="mr-2 h-4 w-4" />
                            Copiar Configuración
                        </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                        <AlertDialogHeader>
                            <AlertDialogTitle>¿Confirmar Copia de Configuración?</AlertDialogTitle>
                            <AlertDialogDescription>
                                Esta acción sobreescribirá la configuración de asignaturas y horarios de todos los grupos del 
                                <strong> {gradoDestino}° Grado</strong> con la del <strong>{gradoOrigen}° Grado</strong>. 
                                La acción es irreversible. ¿Deseas continuar?
                            </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                            <AlertDialogCancel>Cancelar</AlertDialogCancel>
                            <AlertDialogAction onClick={handleCopy}>Sí, copiar</AlertDialogAction>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>

            </CardContent>
        </Card>
    );
};
