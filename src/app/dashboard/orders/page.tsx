
"use client";

import { useEffect, useState } from 'react';
import { CompactList, type CompactColumn } from "@/components/ui/compact-list";
import { FilterBar, FilterChips, FilterSearch } from "@/components/ui/filter-bar";
import { StatusBadge } from "@/components/ui/status-badge";
import { Button } from "@/components/ui/button";
import { apiClient } from '@/lib/api-client';
import { formatCop } from '@/lib/money';
import type { Order } from '@/lib/types';
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import OrderDetailsDialog from '@/components/order-details-dialog';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/use-auth';
import { openReceipt } from '@/lib/receipt';

export default function OrdersPage() {
    const { role } = useAuth();
    const [orders, setOrders] = useState<Order[]>([]);
    const [viewingOrder, setViewingOrder] = useState<Order | null>(null);
    const [query, setQuery] = useState('');
    const [statusFilter, setStatusFilter] = useState<'all' | Order['status']>('all');
    const { toast } = useToast();

    useEffect(() => {
        apiClient.get<Order[]>('/api/v1/orders')
            .then((rows) => setOrders(rows.map((row) => ({ ...row, createdAt: new Date(row.createdAt) }))))
            .catch((error) => {
                toast({
                    title: 'No se pudieron cargar los pedidos',
                    description: error instanceof Error ? error.message : 'Inténtalo de nuevo.',
                    variant: 'destructive',
                });
            });
    }, [toast]);

    const getOrderDetails = (order: Order) => ({
        user: order.user,
        itemsWithDetails: order.items.map(item => ({
            ...item,
            name: item.name || 'Producto Desconocido',
            imageUrl: item.imageUrl || 'https://placehold.co/100x100.png',
        })),
    });

    const handleStatusChange = async (orderId: string, newStatus: Order['status']) => {
        try {
            const updated = await apiClient.patch<Order>(`/api/v1/orders/${orderId}/status`, { status: newStatus });
            setOrders(prevOrders =>
                prevOrders.map(order =>
                    order.id === orderId ? { ...updated, createdAt: new Date(updated.createdAt) } : order
                )
            );
            toast({
                title: "Estado del Pedido Actualizado",
                description: `El pedido #${orderId.slice(-4)} ahora está ${getStatusText(newStatus)}.`,
            });
        } catch (error) {
            toast({
                title: 'No se pudo actualizar el pedido',
                description: error instanceof Error ? error.message : 'Inténtalo de nuevo.',
                variant: 'destructive',
            });
        }
    };

    const getStatusText = (status: 'pending' | 'shipped' | 'delivered' | 'cancelled') => {
        switch (status) {
            case 'pending': return 'Pendiente';
            case 'shipped': return 'Enviado';
            case 'delivered': return 'Entregado';
            case 'cancelled': return 'Cancelado';
        }
    }

    const visible = orders.filter((order) => {
        const name = order.user?.displayName ?? '';
        const matchesQuery = !query.trim() || name.toLowerCase().includes(query.trim().toLowerCase());
        return matchesQuery && (statusFilter === 'all' || order.status === statusFilter);
    });

    const columns: CompactColumn<Order>[] = [
        { id: 'client', header: 'Cliente', width: 'minmax(0,1.3fr)', hideLabelOnMobile: true, cell: (order) => <span className="font-medium">{getOrderDetails(order).user?.displayName || 'Usuario desconocido'}</span> },
        { id: 'date', header: 'Fecha', width: '6.5rem', cell: (order) => <span className="text-muted-foreground">{format(order.createdAt, 'd MMM yyyy', { locale: es })}</span> },
        { id: 'total', header: 'Total', width: '6.5rem', cell: (order) => <span className="font-medium tabular-nums">{formatCop(order.total)}</span> },
        {
            id: 'status',
            header: 'Estado',
            width: '9rem',
            className: 'items-center',
            cell: (order) => (
                <Select value={order.status} onValueChange={(value) => handleStatusChange(order.id, value as Order['status'])}>
                    <SelectTrigger className="h-10 w-36 text-sm md:h-9" aria-label={`Estado del pedido de ${getOrderDetails(order).user?.displayName || 'cliente'}`}><SelectValue /></SelectTrigger>
                    <SelectContent>
                        <SelectItem value="pending">Pendiente</SelectItem>
                        <SelectItem value="shipped">Enviado</SelectItem>
                        <SelectItem value="delivered">Entregado</SelectItem>
                        <SelectItem value="cancelled">Cancelado</SelectItem>
                    </SelectContent>
                </Select>
            ),
        },
        {
            id: 'actions',
            header: 'Acciones',
            width: '24rem',
            align: 'right',
            hideLabelOnMobile: true,
            cell: (order) => (
                <div className="flex flex-wrap items-center justify-end gap-2 xl:flex-nowrap">
                    {order.paymentStatus === 'paid' && <StatusBadge tone="deposit_paid" label="Pagado" />}
                    {role === 'admin' && order.paymentStatus !== 'paid' && order.status !== 'cancelled' && <Button size="sm" onClick={() => apiClient.post(`/api/v1/orders/${order.id}/payment`).then(() => { setOrders((prev) => prev.map((item) => item.id === order.id ? { ...item, paymentStatus: 'paid' } : item)); toast({ title: 'Pago confirmado' }); }).catch((error) => toast({ title: 'No se pudo confirmar el pago', description: error instanceof Error ? error.message : 'Inténtalo de nuevo.', variant: 'destructive' }))}>Confirmar pago</Button>}
                    <Button size="sm" variant="outline" onClick={() => setViewingOrder(order)}>Ver detalles</Button>
                    <Button size="sm" variant="outline" onClick={() => openReceipt(`/api/v1/orders/${order.id}/receipt`).catch((error) => toast({ title: 'No se pudo abrir el comprobante', description: error instanceof Error ? error.message : 'Inténtalo de nuevo.', variant: 'destructive' }))}>Comprobante</Button>
                </div>
            ),
        },
    ];

    return (
        <>
            <div className="space-y-4">
                <div>
                    <h1 className="text-2xl font-bold font-headline sm:text-3xl">Gestión de Pedidos</h1>
                    <p className="text-sm text-muted-foreground sm:text-base">Revisa y actualiza el estado de los pedidos de productos.</p>
                </div>
                <FilterBar>
                    <FilterSearch value={query} onValueChange={setQuery} placeholder="Buscar cliente" label="Buscar cliente" className="sm:w-72" />
                    <FilterChips<'all' | Order['status']>
                        label="Filtrar por estado"
                        value={statusFilter}
                        onValueChange={setStatusFilter}
                        options={[{ value: 'all', label: 'Todos' }, { value: 'pending', label: 'Pendientes' }, { value: 'shipped', label: 'Enviados' }, { value: 'delivered', label: 'Entregados' }, { value: 'cancelled', label: 'Cancelados' }]}
                    />
                </FilterBar>
                <CompactList
                    label="Pedidos"
                    items={visible}
                    columns={columns}
                    getKey={(order) => order.id}
                    pageSize={12}
                    resetKey={JSON.stringify([query, statusFilter])}
                    tableFrom="xl"
                    empty={orders.length === 0 ? 'No hay pedidos.' : 'Ningún pedido coincide con ese filtro.'}
                />
            </div>
            {viewingOrder && (
                <OrderDetailsDialog
                    isOpen={!!viewingOrder}
                    onOpenChange={() => setViewingOrder(null)}
                    order={viewingOrder}
                    orderDetails={getOrderDetails(viewingOrder)}
                />
            )}
        </>
    );
}
