
"use client";

import { useEffect, useState } from 'react';
import { CompactList, type CompactColumn } from "@/components/ui/compact-list";
import { FilterBar, FilterChips, FilterSearch } from "@/components/ui/filter-bar";
import { StatusBadge } from "@/components/ui/status-badge";
import { Button } from "@/components/ui/button";
import { PlusCircle } from "lucide-react";
import Image from "next/image";
import type { InventoryItem } from '@/lib/types';
import { formatCop } from '@/lib/money';
import { DEFAULT_LOW_STOCK_THRESHOLD, isLowStock, matchesLowStockFilter } from '@/lib/stock';
import AddProductDialog from '@/components/add-product-dialog';
import EditProductDialog from '@/components/edit-product-dialog';
import DeleteProductDialog from '@/components/delete-product-dialog';
import { useToast } from '@/hooks/use-toast';
import { apiClient } from '@/lib/api-client';

export default function InventoryPage() {
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<InventoryItem | null>(null);
  const [deletingProduct, setDeletingProduct] = useState<InventoryItem | null>(null);
  const [query, setQuery] = useState('');
  const [stockFilter, setStockFilter] = useState<'all' | 'low' | 'out'>('all');
  const [lowStockThreshold, setLowStockThreshold] = useState(DEFAULT_LOW_STOCK_THRESHOLD);
  const { toast } = useToast();

  const loadInventory = async () => {
    setInventory(await apiClient.get<InventoryItem[]>('/api/v1/inventory'));
  };

  useEffect(() => {
    // Se cargan juntos para no mostrar indicadores con un umbral equivocado.
    Promise.all([
      apiClient.get<InventoryItem[]>('/api/v1/inventory'),
      apiClient.get<{ lowStockThreshold?: number }>('/api/v1/salon-settings').then(
        (settings) => settings.lowStockThreshold ?? DEFAULT_LOW_STOCK_THRESHOLD,
        () => {
          toast({
            title: 'No se pudo cargar el umbral de stock bajo',
            description: `Se usa el valor por defecto de ${DEFAULT_LOW_STOCK_THRESHOLD} unidades.`,
            variant: 'destructive',
          });
          return DEFAULT_LOW_STOCK_THRESHOLD;
        },
      ),
    ]).then(([items, threshold]) => {
      setLowStockThreshold(threshold);
      setInventory(items);
    });
  }, [toast]);

  const handleAddProduct = async (newProductData: Omit<InventoryItem, 'id'>) => {
    await apiClient.post('/api/v1/inventory', newProductData);
    await loadInventory();
    toast({
      title: "Producto Añadido",
      description: `${newProductData.name} ha sido añadido al inventario.`,
    });
    setIsAddDialogOpen(false);
  };

  const handleUpdateProduct = async (updatedProduct: InventoryItem) => {
    await apiClient.patch(`/api/v1/inventory/${updatedProduct.id}`, {
      name: updatedProduct.name,
      sku: updatedProduct.sku,
      price: updatedProduct.price,
      stock: updatedProduct.stock,
      imageUrl: updatedProduct.imageUrl,
    });
    await loadInventory();
    toast({
      title: "Producto Actualizado",
      description: `Los datos de ${updatedProduct.name} han sido actualizados.`,
    });
    setEditingProduct(null);
  };

  const handleDeleteProduct = async () => {
    if (!deletingProduct) return;
    try {
      await apiClient.delete(`/api/v1/inventory/${deletingProduct.id}`);
      await loadInventory();
      toast({
        title: "Producto Eliminado",
        description: `${deletingProduct.name} ha sido eliminado del inventario.`,
        variant: "destructive",
      });
      setDeletingProduct(null);
    } catch (error) {
      toast({
        title: "No se pudo eliminar",
        description: error instanceof Error ? error.message : "Inténtalo de nuevo.",
        variant: "destructive",
      });
    }
  };

  const visible = inventory.filter((item) => {
    const text = `${item.name} ${item.sku}`.toLowerCase();
    const matchesQuery = !query.trim() || text.includes(query.trim().toLowerCase());
    const stock = item.stock ?? 0;
    const matchesStock = stockFilter === 'all' || (stockFilter === 'out' ? stock === 0 : matchesLowStockFilter(stock, lowStockThreshold));
    return matchesQuery && matchesStock;
  });

  const columns: CompactColumn<InventoryItem>[] = [
    {
      id: 'name',
      header: 'Producto',
      width: 'minmax(0,2fr)',
      hideLabelOnMobile: true,
      cell: (item) => (
        <div className="flex items-center gap-3">
          <Image alt={item.name} className="h-10 w-10 shrink-0 rounded-md object-cover" height="40" src={item.imageUrl} width="40" />
          <span className="min-w-0 font-medium">{item.name}</span>
        </div>
      ),
    },
    { id: 'sku', header: 'SKU', cell: (item) => <span className="text-muted-foreground">{item.sku}</span> },
    { id: 'price', header: 'Precio', width: '7rem', cell: (item) => <span className="tabular-nums">{formatCop(item.price)}</span> },
    { id: 'stock', header: 'Stock', width: '8rem', cell: (item) => <StatusBadge className="whitespace-nowrap" tone={isLowStock(item.stock, lowStockThreshold) ? 'negative' : 'neutral'} label={`${item.stock ?? 0} en stock`} /> },
    {
      id: 'actions',
      header: 'Acciones',
      width: '11rem',
      align: 'right',
      hideLabelOnMobile: true,
      cell: (item) => (
        <div className="flex justify-end gap-2">
          <Button size="sm" variant="outline" onClick={() => setEditingProduct(item)}>Editar</Button>
          <Button size="sm" variant="outline" className="text-destructive hover:text-destructive" onClick={() => setDeletingProduct(item)}>Eliminar</Button>
        </div>
      ),
    },
  ];

  return (
    <>
      <div className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
              <h1 className="text-2xl font-bold font-headline sm:text-3xl">Gestión de Inventario</h1>
              <p className="text-sm text-muted-foreground sm:text-base">Controla y gestiona el stock de tus productos.</p>
          </div>
          <Button className="h-10 text-sm" onClick={() => setIsAddDialogOpen(true)}>
              <PlusCircle className="h-4 w-4" />
              Añadir Producto
          </Button>
        </div>
        <FilterBar>
          <FilterSearch value={query} onValueChange={setQuery} placeholder="Buscar producto o SKU" label="Buscar producto" />
          <FilterChips<'all' | 'low' | 'out'>
            label="Filtrar por stock"
            value={stockFilter}
            onValueChange={setStockFilter}
            options={[{ value: 'all', label: 'Todos' }, { value: 'low', label: 'Stock bajo' }, { value: 'out', label: 'Agotados' }]}
          />
        </FilterBar>
        <CompactList
          label="Inventario"
          items={visible}
          columns={columns}
          getKey={(item) => item.id}
          pageSize={12}
          resetKey={JSON.stringify([query, stockFilter])}
          tableFrom="xl"
          empty={inventory.length > 0 ? 'Ningún producto coincide con ese filtro.' : undefined}
        />
      </div>

      <AddProductDialog
        isOpen={isAddDialogOpen}
        onOpenChange={setIsAddDialogOpen}
        onAddProduct={handleAddProduct}
      />

      {editingProduct && (
        <EditProductDialog
          isOpen={!!editingProduct}
          onOpenChange={() => setEditingProduct(null)}
          onUpdateProduct={handleUpdateProduct}
          product={editingProduct}
        />
      )}

      {deletingProduct && (
        <DeleteProductDialog
          isOpen={!!deletingProduct}
          onOpenChange={() => setDeletingProduct(null)}
          onConfirmDelete={handleDeleteProduct}
          itemName={deletingProduct.name}
        />
      )}
    </>
  );
}
