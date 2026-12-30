
"use client";

import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import type { Appointment } from '@/lib/types';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { StatusBadge } from './ui/status-badge';
import { formatCop } from '@/lib/money';
import { RatingStars } from '@/components/ui/rating-stars';

interface AppointmentDetailsDialogProps {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  appointment: Appointment;
  onOpenReceipt?: () => void;
}

export default function AppointmentDetailsDialog({ isOpen, onOpenChange, appointment, onOpenReceipt }: AppointmentDetailsDialogProps) {
  const services = appointment.services ?? [];
  const totalCost = services.reduce((acc, service) => acc + service.price, 0);

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Detalles de la Cita</DialogTitle>
          <DialogDescription>
            Resumen de tu cita programada.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 text-sm">
          <dl className="grid gap-3 sm:grid-cols-2">
            <div className="min-w-0 space-y-1">
              <dt className="text-muted-foreground">Barbero</dt>
              <dd className="font-medium break-words">{appointment.barber?.name}</dd>
            </div>
            <div className="space-y-1">
              <dt className="text-muted-foreground">Estado</dt>
              <dd><StatusBadge tone={appointment.status} /></dd>
            </div>
            <div className="space-y-1 sm:col-span-2">
              <dt className="text-muted-foreground">Fecha y hora</dt>
              <dd className="font-medium first-letter:uppercase">{format(appointment.datetime, "EEEE, d 'de' MMMM, yyyy 'a las' h:mm a", { locale: es })}</dd>
            </div>
          </dl>
          <div className="rounded-lg border bg-background px-3">
            <h4 className="sr-only">Servicios</h4>
            <ul className="divide-y">
              {services.map(s => (
                <li key={s.id} className="flex items-start justify-between gap-3 py-2.5">
                  <span className="min-w-0 break-words">{s.name}</span>
                  <span className="shrink-0 tabular-nums">{formatCop(s.price)}</span>
                </li>
              ))}
            </ul>
            <div className="flex items-center justify-between gap-3 border-t py-2.5 font-semibold">
              <h4>Costo total</h4>
              <p className="text-base tabular-nums">{formatCop(totalCost)}</p>
            </div>
          </div>
          {appointment.status === 'cancelled' && appointment.cancellationReason && (
            <div className="space-y-1">
              <h4 className="text-muted-foreground">Motivo de cancelación</h4>
              <p className="italic break-words">"{appointment.cancellationReason}"</p>
            </div>
          )}
          {appointment.status === 'completed' && appointment.rating && (
            <div className="space-y-2">
              <h4 className="text-muted-foreground">Tu opinión</h4>
              <RatingStars value={appointment.rating ?? 0} readOnly />
              <p className="italic break-words">"{appointment.comment}"</p>
            </div>
          )}
        </div>
        <DialogFooter className="gap-2 sm:gap-0">
          {onOpenReceipt && <Button variant="outline" onClick={onOpenReceipt}>Ver comprobante</Button>}
          <Button onClick={() => onOpenChange(false)}>Cerrar</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
