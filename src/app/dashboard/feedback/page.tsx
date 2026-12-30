"use client";

import { useEffect, useState } from 'react';
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { CompactGrid } from "@/components/ui/compact-list";
import { FilterBar, FilterChips, FilterSearch } from "@/components/ui/filter-bar";
import SentimentBadge from "@/components/sentiment-badge";
import { RatingStars } from "@/components/ui/rating-stars";
import type { Feedback } from '@/lib/types';
import { apiClient } from '@/lib/api-client';

const STAR_OPTIONS = [
    { value: 'all', label: 'Todas' },
    ...[5, 4, 3, 2, 1].map((value) => ({ value: String(value), label: `${value} ${value === 1 ? 'estrella' : 'estrellas'}` })),
];

export default function FeedbackPage() {
    const [feedbackItems, setFeedbackItems] = useState<Feedback[]>([]);
    const [query, setQuery] = useState('');
    const [stars, setStars] = useState<number | 'all'>('all');

    useEffect(() => {
        apiClient.get<Feedback[]>('/api/v1/feedback').then(setFeedbackItems).catch(() => setFeedbackItems([]));
    }, []);

    const visible = feedbackItems.filter((feedback) => {
        const name = feedback.user?.displayName ?? '';
        const matchesQuery = !query.trim() || name.toLowerCase().includes(query.trim().toLowerCase());
        return matchesQuery && (stars === 'all' || feedback.rating === stars);
    });

    return (
        <div className="space-y-4">
            <div>
                <h1 className="text-2xl font-bold font-headline sm:text-3xl">Opiniones de Clientes</h1>
                <p className="text-sm text-muted-foreground sm:text-base">Revisa y analiza las opiniones para mejorar tu servicio.</p>
            </div>
            {feedbackItems.length > 0 && (
                <FilterBar>
                    <FilterSearch className="sm:w-64" value={query} onValueChange={setQuery} placeholder="Buscar cliente" label="Buscar opinión" />
                    <FilterChips
                        label="Filtrar por calificación"
                        value={String(stars)}
                        options={STAR_OPTIONS}
                        onValueChange={(value) => setStars(value === 'all' ? 'all' : Number(value))}
                    />
                </FilterBar>
            )}
            <CompactGrid
                label="Opiniones de clientes"
                items={visible}
                getKey={(feedback) => feedback.id}
                pageSize={12}
                resetKey={JSON.stringify([query, stars])}
                empty={feedbackItems.length === 0 ? 'Todavía no hay opiniones de clientes para mostrar.' : 'Ninguna opinión coincide con ese filtro.'}
                render={(feedback) => {
                    const user = feedback.user;
                    const userInitials = user?.displayName?.split(' ').map(n => n[0]).join('') || 'U';

                    return (
                        <>
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex min-w-0 items-center gap-3">
                                    <Avatar className="h-9 w-9">
                                        <AvatarImage src={user?.avatarUrl} />
                                        <AvatarFallback className="text-sm">{userInitials}</AvatarFallback>
                                    </Avatar>
                                    <div className="min-w-0 space-y-1">
                                        <h2 className="break-words text-sm font-semibold leading-tight">{user?.displayName}</h2>
                                        <RatingStars value={feedback.rating} readOnly size="sm" />
                                    </div>
                                </div>
                                <SentimentBadge feedbackText={feedback.comment} />
                            </div>
                            <p className="break-words text-sm italic text-muted-foreground">"{feedback.comment}"</p>
                        </>
                    );
                }}
            />
        </div>
    );
}
