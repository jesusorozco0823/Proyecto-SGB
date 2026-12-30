
"use client";

import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { InventoryItem } from '@/lib/types';
import { Loader2 } from 'lucide-react';
import { ImageUpload } from '@/components/image-upload';

interface AddProductDialogProps {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  onAddProduct: (newProductData: Omit<InventoryItem, 'id'>) => void | Promise<void>;
}

export default function AddProductDialog({ isOpen, onOpenChange, onAddProduct }: AddProductDialogProps) {
  const [name, setName] = useState('');
  const [sku, setSku] = useState('');
  const [price, setPrice] = useState('');
  const [stock, setStock] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !sku || !price || !stock) {
        setError('Completa todos los campos obligatorios.');
        return;
    }
    setError('');

    setIsLoading(true);
    try {
        await onAddProduct({
            name,
            sku,
            price: parseFloat(price),
            stock: parseInt(stock, 10),
            imageUrl: imageUrl,
        });
        setName('');
        setSku('');
        setPrice('');
        setStock('');
        setImageUrl('');
        onOpenChange(false);
    } catch (error) {
        setError(error instanceof Error ? error.message : 'No se pudo añadir el producto.');
    } finally {
        setIsLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader className="pr-6 text-left">
          <DialogTitle>Añadir Nuevo Producto</DialogTitle>
          <DialogDescription>
            Completa los datos para registrar un nuevo producto en el inventario.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="min-w-0 space-y-4">
            <div className="grid grid-cols-2 gap-3">
                <div className="grid min-w-0 content-start gap-1.5 col-span-2">
                    <Label htmlFor="prod-name" className="text-sm leading-tight">Nombre</Label>
                    <Input id="prod-name" value={name} onChange={(e) => setName(e.target.value)} className="h-10" required disabled={isLoading} />
                </div>
                <div className="grid min-w-0 content-start gap-1.5">
                    <Label htmlFor="prod-sku" className="text-sm leading-tight">SKU</Label>
                    <Input id="prod-sku" value={sku} onChange={(e) => setSku(e.target.value)} className="h-10" required disabled={isLoading} />
                </div>
                 <div className="grid min-w-0 content-start gap-1.5">
                    <Label htmlFor="prod-price" className="text-sm leading-tight">Precio</Label>
                    <Input id="prod-price" type="number" value={price} onChange={(e) => setPrice(e.target.value)} className="h-10" required disabled={isLoading} />
                </div>
                <div className="grid min-w-0 content-start gap-1.5">
                    <Label htmlFor="prod-stock" className="text-sm leading-tight">Stock</Label>
                    <Input id="prod-stock" type="number" value={stock} onChange={(e) => setStock(e.target.value)} className="h-10" required disabled={isLoading} />
                </div>
                <div className="grid min-w-0 content-start gap-1.5 col-span-2">
                    <Label htmlFor="prod-image" className="text-sm leading-tight">Foto</Label>
                    <ImageUpload id="prod-image" value={imageUrl} onChange={setImageUrl} kind="product" disabled={isLoading} />
                </div>
            </div>
            {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
            <DialogFooter className="gap-2 sm:space-x-0">
                <Button variant="outline" type="button" className="h-10 text-sm" onClick={() => onOpenChange(false)} disabled={isLoading}>Cancelar</Button>
                <Button type="submit" className="h-10 text-sm" disabled={isLoading}>
                    {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Añadir Producto
                </Button>
            </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
