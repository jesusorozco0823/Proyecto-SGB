
"use client";

import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Loader2 } from 'lucide-react';

interface AddAdminDialogProps {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  onAddAdmin: (newAdminData: { displayName: string; documentNumber: string; phone: string; password: string }) => void | Promise<void>;
}

export default function AddAdminDialog({ isOpen, onOpenChange, onAddAdmin }: AddAdminDialogProps) {
  const [displayName, setDisplayName] = useState('');
  const [documentNumber, setDocumentNumber] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayName || !documentNumber || !phone || !password) {
        setError('Completa todos los campos.');
        return;
    }
    setError('');

    setIsLoading(true);
    try {
        await onAddAdmin({ displayName, documentNumber, phone, password });
        setDisplayName('');
        setDocumentNumber('');
        setPhone('');
        setPassword('');
        onOpenChange(false);
    } catch (error) {
        setError(error instanceof Error ? error.message : 'No se pudo crear el administrador.');
    } finally {
        setIsLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Añadir Nuevo Administrador</DialogTitle>
          <DialogDescription>
            Completa los datos para crear un nuevo perfil de administrador.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit}>
            <div className="space-y-4 py-4">
                <div className="space-y-2">
                    <Label htmlFor="admin-name">Nombre Completo</Label>
                    <Input id="admin-name" value={displayName} onChange={(e) => setDisplayName(e.target.value)} placeholder="Ej: Maria Garcia" required disabled={isLoading} />
                </div>
                <div className="space-y-2">
                    <Label htmlFor="admin-doc">Número de Documento</Label>
                    <Input id="admin-doc" value={documentNumber} onChange={(e) => setDocumentNumber(e.target.value)} placeholder="Ej: 22222222" required disabled={isLoading} />
                </div>
                <div className="space-y-2">
                    <Label htmlFor="admin-phone">Teléfono</Label>
                    <Input id="admin-phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Ej: 555-0102" required disabled={isLoading} />
                </div>
                 <div className="space-y-2">
                    <Label htmlFor="admin-password">Contraseña</Label>
                    <Input id="admin-password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required disabled={isLoading} />
                </div>
            </div>
            {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
            <DialogFooter>
            <Button variant="outline" type="button" onClick={() => onOpenChange(false)} disabled={isLoading}>Cancelar</Button>
            <Button type="submit" disabled={isLoading}>
                {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Crear Administrador
            </Button>
            </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
