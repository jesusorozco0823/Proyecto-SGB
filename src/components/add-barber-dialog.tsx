
"use client";

import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from './ui/textarea';
import { Loader2 } from 'lucide-react';
import { ImageUpload } from '@/components/image-upload';

interface AddBarberDialogProps {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  onAddBarber: (newBarberData: {
    name: string;
    documentNumber: string;
    phone: string;
    password: string;
    skills: string[];
    imageUrl: string;
  }) => void | Promise<void>;
}

export default function AddBarberDialog({ isOpen, onOpenChange, onAddBarber }: AddBarberDialogProps) {
  const [name, setName] = useState('');
  const [documentNumber, setDocumentNumber] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [skills, setSkills] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !skills || !documentNumber || !phone || !password) {
        setError('Completa todos los campos obligatorios.');
        return;
    }
    setError('');

    setIsLoading(true);
    try {
        await onAddBarber({
            name,
            documentNumber,
            phone,
            password,
            skills: skills.split(',').map(skill => skill.trim()).filter(Boolean),
            imageUrl: imageUrl || 'https://placehold.co/400x400.png'
        });
        setName('');
        setDocumentNumber('');
        setPhone('');
        setPassword('');
        setSkills('');
        setImageUrl('');
        onOpenChange(false);
    } catch (error) {
        setError(error instanceof Error ? error.message : 'No se pudo crear el barbero.');
    } finally {
        setIsLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader className="pr-6 text-left">
          <DialogTitle>Añadir Nuevo Barbero</DialogTitle>
          <DialogDescription>
            Completa los datos para crear un nuevo perfil de barbero.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="min-w-0 space-y-4">
            <div className="grid grid-cols-2 gap-3">
                <div className="grid min-w-0 content-start gap-1.5 col-span-2">
                    <Label htmlFor="barber-name" className="text-sm leading-tight">Nombre</Label>
                    <Input id="barber-name" value={name} onChange={(e) => setName(e.target.value)} className="h-10" disabled={isLoading} />
                </div>
                <div className="grid min-w-0 content-start gap-1.5">
                    <Label htmlFor="barber-doc" className="text-sm leading-tight">Documento</Label>
                    <Input id="barber-doc" value={documentNumber} onChange={(e) => setDocumentNumber(e.target.value)} className="h-10" disabled={isLoading} />
                </div>
                <div className="grid min-w-0 content-start gap-1.5">
                    <Label htmlFor="barber-phone" className="text-sm leading-tight">Celular</Label>
                    <Input id="barber-phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className="h-10" disabled={isLoading} />
                </div>
                <div className="grid min-w-0 content-start gap-1.5">
                    <Label htmlFor="barber-password" className="text-sm leading-tight">Contraseña</Label>
                    <Input id="barber-password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="h-10" disabled={isLoading} />
                </div>
                <div className="grid min-w-0 content-start gap-1.5 col-span-2">
                    <Label htmlFor="barber-skills" className="text-sm leading-tight">Habilidades</Label>
                    <Textarea id="barber-skills" value={skills} onChange={(e) => setSkills(e.target.value)} rows={2} className="min-h-16" placeholder="Ej: Cortes Clásicos, Degradados..." disabled={isLoading} />
                </div>
                <div className="grid min-w-0 content-start gap-1.5 col-span-2">
                    <Label htmlFor="barber-image" className="text-sm leading-tight">Foto</Label>
                    <ImageUpload id="barber-image" value={imageUrl} onChange={setImageUrl} kind="avatar" disabled={isLoading} />
                </div>
            </div>
            {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
            <DialogFooter className="gap-2 sm:space-x-0">
                <Button variant="outline" type="button" className="h-10 text-sm" onClick={() => onOpenChange(false)} disabled={isLoading}>Cancelar</Button>
                <Button type="submit" className="h-10 text-sm" disabled={isLoading}>
                  {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Añadir Barbero
                </Button>
            </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
