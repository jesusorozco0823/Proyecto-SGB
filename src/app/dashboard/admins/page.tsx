
"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { CompactList, type CompactColumn } from "@/components/ui/compact-list";
import { FilterBar, FilterSearch } from "@/components/ui/filter-bar";
import { PlusCircle, ShieldCheck } from "lucide-react";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import AddAdminDialog from "@/components/add-admin-dialog";
import EditAdminDialog from "@/components/edit-admin-dialog";
import DeleteAdminDialog from "@/components/delete-admin-dialog";
import type { User } from "@/lib/types";
import { useToast } from "@/hooks/use-toast";
import { apiClient } from "@/lib/api-client";

export default function AdminsPage() {
    const [admins, setAdmins] = useState<User[]>([]);
    const [isAddAdminDialogOpen, setIsAddAdminDialogOpen] = useState(false);
    const [editingAdmin, setEditingAdmin] = useState<User | null>(null);
    const [deletingAdmin, setDeletingAdmin] = useState<User | null>(null);
    const [query, setQuery] = useState('');
    const { toast } = useToast();

    useEffect(() => {
        void refreshAdmins();
    }, []);

    const refreshAdmins = async () => {
        const rows = await apiClient.get<User[]>('/api/v1/admins');
        setAdmins(rows);
    };

    const handleAddAdmin = async (newAdminData: { displayName: string; documentNumber: string; phone: string; password: string }) => {
        await apiClient.post('/api/v1/admins', newAdminData);
        await refreshAdmins();
        toast({
            title: "Administrador Creado",
            description: `${newAdminData.displayName} ha sido añadido como administrador.`,
        });
        setIsAddAdminDialogOpen(false);
    };

    const handleUpdateAdmin = async (updatedAdmin: User) => {
        await apiClient.patch(`/api/v1/admins/${updatedAdmin.id}`, {
            displayName: updatedAdmin.displayName,
            documentNumber: updatedAdmin.documentNumber,
            phone: updatedAdmin.phone,
        });
        await refreshAdmins();
        toast({
            title: "Administrador Actualizado",
            description: `Los datos de ${updatedAdmin.displayName} han sido actualizados.`,
        });
        setEditingAdmin(null);
    };

    const handleDeleteAdmin = async () => {
        if (!deletingAdmin) return;
        try {
            await apiClient.delete(`/api/v1/admins/${deletingAdmin.id}`);
            await refreshAdmins();
            toast({
                title: "Administrador Eliminado",
                description: `${deletingAdmin.displayName} ha sido eliminado.`,
                variant: "destructive",
            });
            setDeletingAdmin(null);
        } catch (error) {
            toast({
                title: "No se pudo eliminar",
                description: error instanceof Error ? error.message : "Inténtalo de nuevo.",
                variant: "destructive",
            });
        }
    };

    const visible = admins.filter((admin) => {
        const text = `${admin.displayName} ${admin.documentNumber}`.toLowerCase();
        return !query.trim() || text.includes(query.trim().toLowerCase());
    });

    const columns: CompactColumn<User>[] = [
        {
            id: 'name', header: 'Administrador', width: 'minmax(0,1.6fr)', hideLabelOnMobile: true,
            cell: (admin) => (
                <div className="flex items-center gap-3">
                    <Avatar className="h-9 w-9">
                        <AvatarImage src={admin.avatarUrl} alt={admin.displayName} />
                        <AvatarFallback>{admin.displayName.charAt(0)}</AvatarFallback>
                    </Avatar>
                    <span className="min-w-0 font-medium">{admin.displayName}</span>
                </div>
            ),
        },
        { id: 'document', header: 'Documento', cell: (admin) => <span className="tabular-nums">{admin.documentNumber}</span> },
        { id: 'phone', header: 'Celular', cell: (admin) => <span className="tabular-nums">{admin.phone || '—'}</span> },
        {
            id: 'actions', header: 'Acciones', width: '11rem', align: 'right', hideLabelOnMobile: true,
            cell: (admin) => (
                <div className="flex gap-2 lg:justify-end">
                    <Button size="sm" variant="outline" className="flex-1 lg:flex-none" onClick={() => setEditingAdmin(admin)}>Editar</Button>
                    <Button size="sm" variant="outline" className="flex-1 text-destructive lg:flex-none" onClick={() => setDeletingAdmin(admin)}>Eliminar</Button>
                </div>
            ),
        },
    ];

    return (
        <>
            <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0">
                        <h1 className="flex items-center gap-2 text-2xl font-bold font-headline sm:text-3xl">
                            <ShieldCheck className="h-7 w-7 shrink-0 sm:h-8 sm:w-8" />
                            Gestionar Administradores
                        </h1>
                        <p className="text-sm text-muted-foreground sm:text-base">Añade, edita o elimina administradores del sistema.</p>
                    </div>
                    <Button className="h-10 text-sm" onClick={() => setIsAddAdminDialogOpen(true)}>
                        <PlusCircle />
                        Añadir Administrador
                    </Button>
                </div>
                <FilterBar>
                    <FilterSearch value={query} onValueChange={setQuery} placeholder="Buscar por nombre o documento" label="Buscar administrador" />
                </FilterBar>
                <CompactList
                    label="Administradores"
                    items={visible}
                    columns={columns}
                    getKey={(admin) => admin.id}
                    resetKey={query}
                    empty={admins.length === 0 ? 'Todavía no hay administradores.' : 'Ningún administrador coincide con esa búsqueda.'}
                />
            </div>

            <AddAdminDialog
                isOpen={isAddAdminDialogOpen}
                onOpenChange={setIsAddAdminDialogOpen}
                onAddAdmin={handleAddAdmin}
            />

            {editingAdmin && (
                 <EditAdminDialog
                    isOpen={!!editingAdmin}
                    onOpenChange={() => setEditingAdmin(null)}
                    onUpdateAdmin={handleUpdateAdmin}
                    admin={editingAdmin}
                />
            )}

            {deletingAdmin && (
                <DeleteAdminDialog
                    isOpen={!!deletingAdmin}
                    onOpenChange={() => setDeletingAdmin(null)}
                    onConfirmDelete={handleDeleteAdmin}
                    itemName={deletingAdmin.displayName}
                    itemType="administrador"
                />
            )}
        </>
    );
}
