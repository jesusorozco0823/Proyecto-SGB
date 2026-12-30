
"use client";

import { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/use-auth';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import RecommendedServices from '@/components/recommended-services';
import { apiClient } from '@/lib/api-client';
import { useToast } from '@/hooks/use-toast';
import { Modal } from '@/components/ui/modal';
import { ImageUpload } from '@/components/image-upload';

const field = 'grid min-w-0 content-start gap-1.5';
const label = 'text-sm leading-tight';

function PasswordChange() {
    const { toast } = useToast();
    const [currentPassword, setCurrentPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const save = async () => {
        try {
            await apiClient.patch('/api/v1/users/me/password', { currentPassword, newPassword });
            toast({ title: 'Contraseña actualizada', description: 'Vuelve a iniciar sesión.' });
            window.location.href = '/login';
        } catch (error) {
            toast({ title: 'No se pudo cambiar la contraseña', description: error instanceof Error ? error.message : 'Revisa los datos.', variant: 'destructive' });
        }
    };
    return (
        <Card className="min-w-0">
            <CardHeader className="p-4">
                <CardTitle className="text-lg">Contraseña</CardTitle>
                <CardDescription>Al cambiarla tendrás que volver a iniciar sesión.</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-3 p-4 pt-0">
                <div className={field}>
                    <Label htmlFor="currentPassword" className={label}>Contraseña actual</Label>
                    <Input id="currentPassword" type="password" className="h-10" value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} />
                </div>
                <div className={field}>
                    <Label htmlFor="newPassword" className={label}>Nueva contraseña</Label>
                    <Input id="newPassword" type="password" className="h-10" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} />
                </div>
                <Button variant="secondary" className="h-10 justify-self-start text-sm" onClick={save}>Cambiar contraseña</Button>
            </CardContent>
        </Card>
    );
}

export default function ProfilePage() {
    const { user, role, refresh } = useAuth();
    const { toast } = useToast();
    
    // Local state for form fields
    const [displayName, setDisplayName] = useState('');
    const [phone, setPhone] = useState('');
    const [preferences, setPreferences] = useState('');
    const [photoOpen, setPhotoOpen] = useState(false);
    const [photoUrl, setPhotoUrl] = useState('');
    const [photoBusy, setPhotoBusy] = useState(false);

    useEffect(() => {
        if (user) {
            setDisplayName(user.displayName);
            setPhone(user.phone || '');
            setPreferences(user.preferences?.join(', ') || '');
            setPhotoUrl(user.avatarUrl || '');
        }
    }, [user]);

    const handleSavePhoto = async () => {
        try {
            await apiClient.patch('/api/v1/users/me', { avatarUrl: photoUrl });
            await refresh();
            setPhotoOpen(false);
            toast({ title: 'Foto actualizada', description: 'Tu foto de perfil quedó guardada.' });
        } catch (error) {
            toast({
                title: 'No se pudo cambiar la foto',
                description: error instanceof Error ? error.message : 'Usa una URL válida.',
                variant: 'destructive',
            });
        }
    };

    if (!user) {
        return <div>Cargando...</div>;
    }

    const userInitials = user.displayName?.split(' ').map(n => n[0]).join('') || 'U';

    const handleSaveChanges = async () => {
        try {
            await apiClient.patch('/api/v1/users/me', {
                displayName,
                phone,
                preferences: preferences.split(',').map((item) => item.trim()).filter(Boolean),
            });
            await refresh();
            toast({
                title: "Perfil Actualizado",
                description: "Tus cambios han sido guardados exitosamente.",
            });
        } catch (error) {
            toast({
                title: 'No se pudo guardar el perfil',
                description: error instanceof Error ? error.message : 'Inténtalo de nuevo.',
                variant: 'destructive',
            });
        }
    };

    return (
        <>
        <div className="max-w-5xl space-y-4">
        <div>
            <h1 className="text-2xl font-bold font-headline sm:text-3xl">Mi perfil</h1>
            <p className="text-sm text-muted-foreground sm:text-base">Actualiza tus datos personales y preferencias.</p>
        </div>
        <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]">
            <Card className="min-w-0">
                <CardHeader className="p-4">
                    <CardTitle className="text-lg">Información de Perfil</CardTitle>
                </CardHeader>
                <CardContent className="grid grid-cols-1 gap-3 p-4 pt-0 sm:grid-cols-2">
                    <div className="flex items-center gap-3 sm:col-span-2">
                        <Avatar className="h-14 w-14 border-2 border-primary">
                            <AvatarImage src={user.avatarUrl} alt={user.displayName} />
                            <AvatarFallback className="text-lg">{userInitials}</AvatarFallback>
                        </Avatar>
                        <Button variant="outline" size="sm" onClick={() => setPhotoOpen(true)}>Cambiar Foto</Button>
                    </div>
                    <div className={`${field} sm:col-span-2`}>
                        <Label htmlFor="displayName" className={label}>Nombre Completo</Label>
                        <Input id="displayName" className="h-10" value={displayName} onChange={(e) => setDisplayName(e.target.value)} />
                    </div>
                    <div className={field}>
                        <Label htmlFor="documentNumber" className={label}>Número de Documento</Label>
                        <Input id="documentNumber" type="text" className="h-10 bg-muted text-muted-foreground" value={user.documentNumber} readOnly />
                    </div>
                    <div className={field}>
                        <Label htmlFor="phone" className={label}>Teléfono</Label>
                        <Input id="phone" type="tel" className="h-10" value={phone} onChange={(e) => setPhone(e.target.value)} />
                    </div>
                    <div className={`${field} sm:col-span-2`}>
                        <Label htmlFor="preferences" className={label}>Preferencias</Label>
                        <Textarea
                            id="preferences"
                            rows={3}
                            placeholder="ej., Estilos modernos, arreglos de barba, citas tranquilas..."
                            value={preferences}
                            onChange={(e) => setPreferences(e.target.value)}
                        />
                        <p className="text-xs text-muted-foreground">
                            Deja que tus barberos sepan lo que te gusta para tener la mejor experiencia.
                        </p>
                    </div>
                    <Button className="h-10 justify-self-start text-sm" onClick={handleSaveChanges}>Guardar Cambios</Button>
                </CardContent>
            </Card>

            <div className="min-w-0 space-y-4">
                <PasswordChange />
                {role === 'client' && <RecommendedServices />}
            </div>
        </div>
        </div>
        <Modal
            open={photoOpen}
            onOpenChange={setPhotoOpen}
            title="Cambiar foto"
            description="Elige una foto. Se reduce y se guarda como enlace público."
            footer={(
                <>
                    <Button variant="outline" onClick={() => setPhotoOpen(false)} disabled={photoBusy}>Cancelar</Button>
                    <Button onClick={handleSavePhoto} disabled={photoBusy || !photoUrl}>Guardar foto</Button>
                </>
            )}
        >
            <div className="space-y-2">
                <Label htmlFor="photoUrl">Foto</Label>
                <ImageUpload id="photoUrl" value={photoUrl} onChange={setPhotoUrl} kind="avatar" onBusy={setPhotoBusy} />
            </div>
        </Modal>
        </>
    );
}
