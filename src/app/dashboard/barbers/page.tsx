
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CompactGrid } from "@/components/ui/compact-list";
import { FilterBar, FilterSearch } from "@/components/ui/filter-bar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PlusCircle, Phone, Fingerprint, Clock } from "lucide-react";
import { RatingStars } from "@/components/ui/rating-stars";
import Image from "next/image";
import type { Barber } from "@/lib/types";
import AddBarberDialog from "@/components/add-barber-dialog";
import EditBarberDialog from "@/components/edit-barber-dialog";
import { useToast } from "@/hooks/use-toast";
import { apiClient } from "@/lib/api-client";

export default function BarbersPage() {
    const [barbers, setBarbers] = useState<Barber[]>([]);
    const [isAddBarberDialogOpen, setIsAddBarberDialogOpen] = useState(false);
    const [editingBarber, setEditingBarber] = useState<Barber | null>(null);
    const [query, setQuery] = useState('');
    const { toast } = useToast();

    const loadBarbers = async () => {
        setBarbers(await apiClient.get<Barber[]>('/api/v1/barbers'));
    };

    useEffect(() => {
        void loadBarbers();
    }, []);

    const handleAddBarber = async (newBarberData: { name: string; documentNumber: string; phone: string; password: string; skills: string[]; imageUrl: string }) => {
        await apiClient.post('/api/v1/barbers', newBarberData);
        await loadBarbers();
        toast({
            title: "Barbero Añadido",
            description: `${newBarberData.name} ha sido añadido al equipo.`,
        });
        setIsAddBarberDialogOpen(false);
    };

    const handleUpdateBarber = async (updatedBarber: Barber) => {
        await apiClient.patch(`/api/v1/barbers/${updatedBarber.id}`, {
            name: updatedBarber.name,
            documentNumber: updatedBarber.documentNumber,
            phone: updatedBarber.phone,
            skills: updatedBarber.skills,
            imageUrl: updatedBarber.imageUrl,
        });
        await loadBarbers();
        toast({
            title: "Perfil Actualizado",
            description: `Los datos de ${updatedBarber.name} han sido actualizados.`,
        });
        setEditingBarber(null);
    };


    const visible = barbers.filter((barber) => !query.trim() || `${barber.name} ${barber.skills.join(' ')}`.toLowerCase().includes(query.trim().toLowerCase()));

    return (
        <>
            <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <h1 className="text-2xl font-bold font-headline sm:text-3xl">Gestionar Barberos</h1>
                        <p className="text-sm text-muted-foreground sm:text-base">Añade y edita los perfiles de los barberos.</p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        <Button asChild variant="outline" className="h-10 text-sm">
                            <Link href="/dashboard/hours"><Clock />Ver horarios</Link>
                        </Button>
                        <Button className="h-10 text-sm" onClick={() => setIsAddBarberDialogOpen(true)}>
                            <PlusCircle />
                            Añadir Barbero
                        </Button>
                    </div>
                </div>

                <FilterBar>
                    <FilterSearch value={query} onValueChange={setQuery} placeholder="Buscar barbero" label="Buscar barbero" />
                </FilterBar>
                <CompactGrid
                    label="Barberos"
                    items={visible}
                    getKey={(barber) => barber.id}
                    empty={barbers.length === 0 ? 'Todavía no hay barberos.' : 'Ningún barbero coincide con esa búsqueda.'}
                    render={(barber) => (
                        <div className="flex flex-1 flex-col gap-3">
                            <div className="flex items-center gap-3">
                                <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-muted">
                                    <Image
                                        src={barber.imageUrl}
                                        alt={barber.name}
                                        fill
                                        sizes="64px"
                                        className="object-cover"
                                        data-ai-hint="barber portrait"
                                    />
                                </div>
                                <div className="min-w-0 space-y-1.5">
                                    <h2 className="break-words font-semibold leading-tight">{barber.name}</h2>
                                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                        <RatingStars value={barber.rating} readOnly size="sm" />
                                        <span>{barber.rating}</span>
                                    </div>
                                </div>
                            </div>
                            <div className="flex flex-wrap gap-1.5" role="list" aria-label="Habilidades">
                                {barber.skills.map((skill) => (
                                    <Badge key={skill} role="listitem" variant="secondary">{skill}</Badge>
                                ))}
                            </div>
                            <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
                                <div className="flex items-center gap-1.5">
                                    <Fingerprint className="h-4 w-4 shrink-0" aria-label="Documento" />
                                    <span>{barber.documentNumber}</span>
                                </div>
                                <div className="flex items-center gap-1.5">
                                    <Phone className="h-4 w-4 shrink-0" aria-label="Celular" />
                                    <span>{barber.phone}</span>
                                </div>
                            </div>
                            <Button variant="outline" size="sm" className="mt-auto self-start" onClick={() => setEditingBarber(barber)}>
                                Editar perfil
                            </Button>
                        </div>
                    )}
                />
            </div>
            <AddBarberDialog 
                isOpen={isAddBarberDialogOpen}
                onOpenChange={setIsAddBarberDialogOpen}
                onAddBarber={handleAddBarber}
            />
            {editingBarber && (
                 <EditBarberDialog
                    isOpen={!!editingBarber}
                    onOpenChange={() => setEditingBarber(null)}
                    onUpdateBarber={handleUpdateBarber}
                    barber={editingBarber}
                />
            )}
        </>
    );
}
