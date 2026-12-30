"use client";

import { useEffect, useState } from 'react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { MessageSquare } from 'lucide-react';
import { apiClient } from '@/lib/api-client';
import type { Appointment } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { CompactGrid } from '@/components/ui/compact-list';
import { RatingStars } from '@/components/ui/rating-stars';
import { useToast } from '@/hooks/use-toast';
import FeedbackDialog from '@/components/feedback-dialog';

function VisitSummary({ visit }: { visit: Appointment }) {
  return (
    <div className="min-w-0">
      <p className="break-words font-medium leading-snug">{visit.services?.map((service) => service.name).join(', ') || 'Servicio'}</p>
      <p className="mt-0.5 text-sm text-muted-foreground">
        {format(visit.datetime, "d 'de' MMMM, yyyy", { locale: es })}
        {visit.barber ? ` · ${visit.barber.name}` : ''}
      </p>
    </div>
  );
}

export default function OpinionsPage() {
  const { toast } = useToast();
  const [visits, setVisits] = useState<Appointment[]>([]);
  const [writing, setWriting] = useState<Appointment | null>(null);

  useEffect(() => {
    apiClient.get<Appointment[]>('/api/v1/appointments')
      .then((rows) => setVisits(rows
        .map((row) => ({ ...row, datetime: new Date(row.datetime) }))
        .filter((row) => row.status === 'completed')
        .sort((left, right) => right.datetime.getTime() - left.datetime.getTime())))
      .catch((error) => toast({
        title: 'No se pudieron cargar las visitas',
        description: error instanceof Error ? error.message : 'Inténtalo de nuevo.',
        variant: 'destructive',
      }));
  }, [toast]);

  const pending = visits.filter((visit) => !visit.rating);
  const written = visits.filter((visit) => visit.rating);

  const save = async (rating: number, comment: string) => {
    if (!writing) return;
    await apiClient.post(`/api/v1/appointments/${writing.id}/feedback`, { rating, comment });
    setVisits((current) => current.map((visit) => visit.id === writing.id ? { ...visit, rating, comment } : visit));
    setWriting(null);
    toast({ title: 'Opinión enviada', description: 'Gracias. El salón ya puede verla.' });
  };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold font-headline sm:text-3xl">Opiniones</h1>
        <p className="text-sm text-muted-foreground sm:text-base">Cuéntanos cómo te fue. Solo puedes opinar de una visita ya completada.</p>
      </div>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold">Por opinar</h2>
        <CompactGrid
          label="Visitas por opinar"
          items={pending}
          getKey={(visit) => visit.id}
          pageSize={6}
          empty="No tienes visitas pendientes de opinión."
          render={(visit) => (
            <>
              <div className="flex-1"><VisitSummary visit={visit} /></div>
              <Button size="sm" className="self-start" onClick={() => setWriting(visit)}>
                <MessageSquare />
                Dejar opinión
              </Button>
            </>
          )}
        />
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold">Ya opinaste</h2>
        <CompactGrid
          label="Opiniones enviadas"
          items={written}
          getKey={(visit) => visit.id}
          pageSize={6}
          empty="Todavía no has dejado opiniones."
          render={(visit) => (
            <>
              <VisitSummary visit={visit} />
              <RatingStars value={visit.rating ?? 0} readOnly size="sm" />
              {visit.comment && <p className="break-words text-sm text-muted-foreground">{visit.comment}</p>}
            </>
          )}
        />
      </section>

      {writing && (
        <FeedbackDialog
          isOpen={!!writing}
          onOpenChange={(open) => { if (!open) setWriting(null); }}
          appointment={writing}
          onSubmit={save}
        />
      )}
    </div>
  );
}
