/**
 * 卡片状态管理 (Zustand)
 */

import { create } from 'zustand';
import type { Card, CardMetadata } from '../../shared/types/card';

interface CardState {
  cards: CardMetadata[];
  currentCard: Card | null;
  isLoading: boolean;
  error: string | null;

  setCards: (cards: CardMetadata[]) => void;
  setCurrentCard: (card: Card | null) => void;
  addCard: (card: Card) => void;
  updateCard: (card: Card) => void;
  removeCard: (cardId: string) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
}

export const useCardStore = create<CardState>((set) => ({
  cards: [],
  currentCard: null,
  isLoading: false,
  error: null,

  setCards: (cards) => set({ cards }),
  setCurrentCard: (card) => set({ currentCard: card }),
  addCard: (card) =>
    set((state) => ({
      cards: [
        ...state.cards,
        {
          id: card.id,
          projectId: card.projectId,
          type: card.type,
          name: card.name,
          description: card.description.substring(0, 100),
          tags: card.tags,
          createdAt: card.createdAt,
          updatedAt: card.updatedAt,
        },
      ],
    })),
  updateCard: (card) =>
    set((state) => ({
      cards: state.cards.map((c) =>
        c.id === card.id
          ? {
              id: card.id,
              projectId: card.projectId,
              type: card.type,
              name: card.name,
              description: card.description.substring(0, 100),
              tags: card.tags,
              createdAt: card.createdAt,
              updatedAt: card.updatedAt,
            }
          : c
      ),
      currentCard: state.currentCard?.id === card.id ? card : state.currentCard,
    })),
  removeCard: (cardId) =>
    set((state) => ({
      cards: state.cards.filter((c) => c.id !== cardId),
      currentCard: state.currentCard?.id === cardId ? null : state.currentCard,
    })),
  setLoading: (loading) => set({ isLoading: loading }),
  setError: (error) => set({ error }),
}));
