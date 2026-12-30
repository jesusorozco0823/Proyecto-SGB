
"use client";

import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { Barber } from '@/lib/types';
import { Textarea } from './ui/textarea';
import { Loader2 } from 'lucide-react';
import { ImageUpload } from '@/components/image-upload';

interface EditBarberDialogProps {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  onUpdateBarber: (updatedBarber: Barber) => void | Promise<void>;
  barber: Barber | null;
}

export default function EditBarberDialog({ isOpen, onOpenChange, onUpdateBarber, barber }: EditBarberDialogProps) {
  const [name, setName] = useState('');
  const [documentNumber, setDocumentNumber] = useState('');
  const [phone, setPhone] = useState('');
  const [skills, setSkills] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (barber) {
      setName(barber.name);
      setDocumentNumber(barber.documentNumber);
      setPhone(barber.phone);
      setSkills(barber.skills.join(', '));
      setImageUrl(barber.imageUrl);
    }
  }, [barber]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !skills || !documentNumber || !phone || !barber) {
        setError('Completa todos los campos.');
        return;
    }
    setError('');

    setIsLoading(true);
    try {
        await onUpdateBarber({
            ...barber,
            name,
            documentNumber,
            phone,
            skills: skills.split(',').map(skill => skill.trim()).filter(Boolean),
            imageUrl: imageUrl || 'https://placehold.co/400x400.png'
        });
    } catch (error) {
        setError(error instanceof Error ? error.message : 'No se pudo actualizar el barbero.');
    } finally {
        setIsLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader className="pr-6 text-left">
          <DialogTitle>Editar Perfil del Barbero</DialogTitle>
          <DialogDescription>
            Actualiza los datos del barbero. Su horario se edita en la sección Horario.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="min-w-0 space-y-4">
            <div className="grid grid-cols-2 gap-3">
                 <div className="grid min-w-0 content-start gap-1.5 col-span-2">
                    <Label htmlFor="barber-name-edit" className="text-sm leading-tight">Nombre</Label>
                    <Input id="barber-name-edit" value={name} onChange={(e) => setName(e.target.value)} className="h-10" required disabled={isLoading} />
                </div>
                 <div className="grid min-w-0 content-start gap-1.5">
                    <Label htmlFor="barber-doc-edit" className="text-sm leading-tight">Documento</Label>
                    <Input id="barber-doc-edit" value={documentNumber} onChange={(e) => setDocumentNumber(e.target.value)} className="h-10" required disabled={isLoading} />
                </div>
                 <div className="grid min-w-0 content-start gap-1.5">
                    <Label htmlFor="barber-phone-edit" className="text-sm leading-tight">Celular</Label>
                    <Input id="barber-phone-edit" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className="h-10" required disabled={isLoading} />
                </div>
                <div className="grid min-w-0 content-start gap-1.5 col-span-2">
                    <Label htmlFor="barber-skills-edit" className="text-sm leading-tight">Habilidades</Label>
                    <Textarea id="barber-skills-edit" value={skills} onChange={(e) => setSkills(e.target.value)} rows={2} className="min-h-16" required disabled={isLoading} />
                </div>
                <div className="grid min-w-0 content-start gap-1.5 col-span-2">
                    <Label htmlFor="barber-image-edit" className="text-sm leading-tight">Foto</Label>
                    <ImageUpload id="barber-image-edit" value={imageUrl} onChange={setImageUrl} kind="avatar" disabled={isLoading} />
                </div>
            </div>
            {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
            <DialogFooter className="gap-2 sm:space-x-0">
                <Button variant="outline" type="button" className="h-10 text-sm" onClick={() => onOpenChange(false)} disabled={isLoading}>Cancelar</Button>
                <Button type="submit" className="h-10 text-sm" disabled={isLoading}>
                    {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Guardar Cambios
                </Button>
            </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
