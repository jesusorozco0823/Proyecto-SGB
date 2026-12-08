
"use client";

import { useState, useEffect, useMemo } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Star, Wand2, Loader2 } from 'lucide-react';
import type { Appointment } from '@/lib/types';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import { suggestFeedback } from '@/ai/flows/suggest-feedback';
import { Skeleton } from './ui/skeleton';

interface FeedbackDialogProps {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  appointment: Appointment;
  onSubmit: (rating: number, comment: string) => void | Promise<void>;
}

export default function FeedbackDialog({ isOpen, onOpenChange, appointment, onSubmit }: FeedbackDialogProps) {
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState('');
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const { toast } = useToast();

  const appointmentServices = useMemo(() => appointment.services ?? [], [appointment.services]);
  const barberName = appointment.barber?.name || 'el barbero';

  useEffect(() => {
    if (rating > 0 && isOpen) {
      const fetchSuggestions = async () => {
        setLoadingSuggestions(true);
        setSuggestions([]);
        try {
          const result = await suggestFeedback({
            rating,
            serviceName: appointmentServices.map(s => s.name).join(', '),
            barberName,
          });
          setSuggestions(result.suggestions);
        } catch (error)          {
          console.error("Failed to fetch feedback suggestions:", error);
        } finally {
          setLoadingSuggestions(false);
        }
      };
      fetchSuggestions();
    } else {
      setSuggestions([]);
    }
  }, [rating, isOpen, appointmentServices, barberName]);
  
  useEffect(() => {
    // Reset state only when dialog is closed
    if (!isOpen) {
      const timer = setTimeout(() => {
        setRating(0);
        setComment('');
        setSuggestions([]);
        setHoverRating(0);
      }, 300); // Delay to allow fade-out animation
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  const handleSubmit = async () => {
    setError('');
    setIsSubmitting(true);
    try {
      await onSubmit(rating, comment);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'No se pudo guardar la opinión.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Deja tu opinión</DialogTitle>
          <DialogDescription>
            Cuéntanos cómo fue tu experiencia. Tus comentarios son importantes para nosotros.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label>Calificación (obligatoria)</Label>
            <div className="flex items-center gap-1">
              {[1, 2, 3, 4, 5].map((star) => (
                <Star
                  key={star}
                  className={cn(
                    "h-8 w-8 cursor-pointer transition-colors",
                    (hoverRating >= star || rating >= star)
                      ? "text-yellow-400 fill-yellow-400"
                      : "text-muted-foreground",
                    isSubmitting && "pointer-events-none opacity-50"
                  )}
                  onClick={() => !isSubmitting && setRating(star)}
                  onMouseEnter={() => !isSubmitting && setHoverRating(star)}
                  onMouseLeave={() => setHoverRating(0)}
                />
              ))}
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="comment">Comentario (obligatorio)</Label>
            <Textarea
              id="comment"
              placeholder="Describe tu experiencia..."
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              rows={4}
              disabled={isSubmitting}
            />
          </div>
          {(loadingSuggestions || suggestions.length > 0) && (
            <div className="space-y-2">
                <Label className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Wand2 className="h-4 w-4" />
                    Sugerencias de IA
                </Label>
                <div className="flex flex-wrap gap-2">
                    {loadingSuggestions ? (
                        <>
                            <Skeleton className="h-9 w-full" />
                            <Skeleton className="h-9 w-11/12" />
                        </>
                    ) : (
                        suggestions.map((suggestion, index) => (
                            <Button
                                key={index}
                                variant="outline"
                                size="sm"
                                onClick={() => setComment(suggestion)}
                                className="h-auto text-wrap text-left"
                                disabled={isSubmitting}
                            >
                                {suggestion}
                            </Button>
                        ))
                    )}
                </div>
            </div>
          )}
        </div>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isSubmitting}>Cancelar</Button>
          <Button onClick={handleSubmit} disabled={rating === 0 || comment.trim() === '' || isSubmitting}>
            {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Enviar Opinión
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
