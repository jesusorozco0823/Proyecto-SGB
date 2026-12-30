"use client";

import { useEffect, useState } from 'react';
import { CompactGrid } from "@/components/ui/compact-list";
import { StatusBadge } from "@/components/ui/status-badge";
import { Button } from "@/components/ui/button";
import { FilterBar, FilterSearch } from "@/components/ui/filter-bar";
import { ShoppingCart } from "lucide-react";
import Image from "next/image";
import FloatingCartButton from "@/components/floating-cart-button";
import CartSheet from '@/components/cart-sheet';
import type { InventoryItem } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import { apiClient } from '@/lib/api-client';
import { formatCop } from '@/lib/money';

export type CartItem = InventoryItem & { quantity: number };

export default function ProductsPage() {
    const [products, setProducts] = useState<InventoryItem[]>([]);
    const [cart, setCart] = useState<CartItem[]>([]);
    const [isCartOpen, setIsCartOpen] = useState(false);
    const [checkingOut, setCheckingOut] = useState(false);
    const [query, setQuery] = useState('');
    const { toast } = useToast();

    useEffect(() => {
        apiClient.get<InventoryItem[]>('/api/v1/inventory').then(setProducts).catch(() => setProducts([]));
    }, []);

    const handleAddToCart = (item: InventoryItem) => {
        setCart(prevCart => {
            const existingItem = prevCart.find(cartItem => cartItem.id === item.id);
            if (existingItem) {
                return prevCart.map(cartItem =>
                    cartItem.id === item.id
                        ? { ...cartItem, quantity: Math.min(5, cartItem.quantity + 1) }
                        : cartItem
                );
            }
            return [...prevCart, { ...item, quantity: 1 }];
        });
        toast({
            title: "¡Producto añadido!",
            description: `${item.name} ha sido añadido a tu carrito.`,
        })
    };
    
    const handleUpdateQuantity = (itemId: string, newQuantity: number) => {
        setCart(prevCart => {
            if (newQuantity <= 0) {
                return prevCart.filter(item => item.id !== itemId);
            }
            if (newQuantity > 5) return prevCart;
            return prevCart.map(item =>
                item.id === itemId ? { ...item, quantity: newQuantity } : item
            );
        });
    };

    const handleCheckout = async () => {
        setCheckingOut(true);
        try {
            await apiClient.post('/api/v1/orders', {
                items: cart.map((item) => ({ itemId: item.id, quantity: item.quantity })),
            });
            setCart([]);
            setIsCartOpen(false);
            toast({ title: 'Pedido creado', description: 'Quedó pendiente de pago. El salón confirma el pago para despacharlo.' });
            setProducts(await apiClient.get<InventoryItem[]>('/api/v1/inventory'));
        } catch (error) {
            toast({
                title: 'No se pudo crear el pedido',
                description: error instanceof Error ? error.message : 'Inténtalo de nuevo.',
                variant: 'destructive',
            });
        } finally {
            setCheckingOut(false);
        }
    };

    const cartItemCount = cart.reduce((total, item) => total + item.quantity, 0);

    const visible = products.filter((item) => !query.trim() || item.name.toLowerCase().includes(query.trim().toLowerCase()));

    return (
        <div className="space-y-4 pb-20">
            <div>
                <h1 className="text-2xl font-bold font-headline sm:text-3xl">Nuestros Productos</h1>
                <p className="text-sm text-muted-foreground sm:text-base">Encuentra los mejores productos para tu cuidado personal.</p>
            </div>

            <FilterBar>
                <FilterSearch value={query} onValueChange={setQuery} placeholder="Buscar producto" label="Buscar producto" />
            </FilterBar>
            <CompactGrid
                label="Productos"
                items={visible}
                getKey={(item) => item.id}
                pageSize={12}
                resetKey={query}
                className="sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 [&>li]:p-3"
                empty={products.length === 0 ? 'Todavía no hay productos disponibles.' : 'Ningún producto coincide con esa búsqueda.'}
                render={(item) => (
                    <div className="flex flex-1 gap-3 sm:flex-col">
                        <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-md bg-muted sm:h-40 sm:w-full">
                            <Image
                                src={item.imageUrl}
                                alt={item.name}
                                fill
                                sizes="(min-width: 640px) 320px, 96px"
                                className="object-cover"
                                data-ai-hint="product photo"
                            />
                        </div>
                        <div className="flex min-w-0 flex-1 flex-col gap-2">
                            <h2 className="break-words font-semibold leading-tight">{item.name}</h2>
                            <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
                                <p className="text-lg font-semibold tabular-nums">{formatCop(item.price)}</p>
                                <StatusBadge
                                    className="whitespace-nowrap"
                                    tone={item.availability === 'ultimas' ? 'unconfirmed' : item.availability === 'agotado' ? 'negative' : 'positive'}
                                    label={item.availability === 'ultimas' ? 'Últimas unidades' : item.availability === 'agotado' ? 'Agotado' : 'Disponible'}
                                />
                            </div>
                            <Button className="mt-auto h-10 w-full px-3 text-sm" onClick={() => handleAddToCart(item)}>
                                <ShoppingCart />
                                Añadir al Carrito
                            </Button>
                        </div>
                    </div>
                )}
            />

            <FloatingCartButton 
                itemCount={cartItemCount}
                onClick={() => setIsCartOpen(true)}
            />

            <CartSheet 
                isOpen={isCartOpen}
                onOpenChange={setIsCartOpen}
                cartItems={cart}
                onUpdateQuantity={handleUpdateQuantity}
                onCheckout={handleCheckout}
                checkingOut={checkingOut}
            />
        </div>
    );
}
