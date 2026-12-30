"use client";

import Image from "next/image";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Minus, Plus, Trash2 } from "lucide-react";
import type { CartItem } from "@/app/dashboard/products/page";
import { formatCop } from "@/lib/money";

interface CartSheetProps {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  cartItems: CartItem[];
  onUpdateQuantity: (itemId: string, newQuantity: number) => void;
  onCheckout: () => void;
  checkingOut?: boolean;
}

export default function CartSheet({ isOpen, onOpenChange, cartItems, onUpdateQuantity, onCheckout, checkingOut }: CartSheetProps) {

  const total = cartItems.reduce((acc, item) => acc + item.price * item.quantity, 0);

  return (
    <Sheet open={isOpen} onOpenChange={onOpenChange}>
      <SheetContent aria-describedby={undefined} className="flex w-full flex-col gap-0 p-0 sm:max-w-md">
        <SheetHeader className="border-b px-4 py-4 pr-12 text-left sm:px-6">
          <SheetTitle>Mi Carrito</SheetTitle>
        </SheetHeader>
        {cartItems.length > 0 ? (
          <>
            <ul className="min-h-0 flex-1 divide-y overflow-y-auto px-4 sm:px-6">
                {cartItems.map(item => (
                    <li key={item.id} className="flex items-start gap-3 py-4 text-sm">
                        <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-md border">
                             <Image
                                src={item.imageUrl}
                                alt={item.name}
                                fill
                                sizes="64px"
                                className="object-cover"
                            />
                        </div>
                        <div className="flex min-w-0 flex-1 flex-col gap-2">
                            <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0">
                                    <p className="break-words font-medium">{item.name}</p>
                                    <p className="tabular-nums text-muted-foreground">{formatCop(item.price)}</p>
                                </div>
                                <Button variant="ghost" size="icon" className="-mt-1.5 h-9 w-9 text-destructive hover:text-destructive" aria-label={`Quitar ${item.name} del carrito`} onClick={() => onUpdateQuantity(item.id, 0)}>
                                    <Trash2 />
                                </Button>
                            </div>
                            <div className="flex items-center gap-1.5">
                                <Button variant="outline" size="icon" className="h-9 w-9" aria-label={`Restar una unidad de ${item.name}`} onClick={() => onUpdateQuantity(item.id, item.quantity - 1)}>
                                    <Minus />
                                </Button>
                                <Input
                                    type="number"
                                    aria-label={`Cantidad de ${item.name}`}
                                    value={item.quantity}
                                    onChange={(e) => onUpdateQuantity(item.id, parseInt(e.target.value) || 0)}
                                    className="h-9 w-12 px-1 text-center [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                                />
                                <Button variant="outline" size="icon" className="h-9 w-9" aria-label={`Sumar una unidad de ${item.name}`} onClick={() => onUpdateQuantity(item.id, item.quantity + 1)}>
                                    <Plus />
                                </Button>
                            </div>
                        </div>
                    </li>
                ))}
            </ul>
            <div className="space-y-3 border-t p-4 sm:px-6">
                <div className="flex items-center justify-between gap-3 text-lg font-semibold">
                    <span>Total</span>
                    <span className="tabular-nums">{formatCop(total)}</span>
                </div>
                <Button className="w-full" onClick={onCheckout} disabled={checkingOut}>
                    {checkingOut ? 'Procesando...' : 'Proceder al Pago'}
                </Button>
            </div>
        </>
        ) : (
            <div className="flex flex-1 items-center justify-center p-4">
                <p className="text-muted-foreground">Tu carrito está vacío.</p>
            </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
