'use client';

import { create } from 'zustand';
import type { ChatMessage, DashboardCard, DatasetSession } from '@/features/dataset-engine/types';
import type { Locale } from '@/lib/i18n/types';

export type ThemeMode = 'light' | 'dark';
export type WorkspaceTab = 'dashboard' | 'explorer';
export type MobilePane = 'dashboard' | 'explorer' | 'ai';
export type ByokReason = 'manual' | 'rate_limited' | 'missing_key';
export type ToastTone = 'success' | 'info' | 'warning';
export type AiActiveStatus = 'idle' | 'planning' | 'executing' | 'retrying';
export type PetMode = 'roam' | 'bar' | 'hidden';

export interface ToastMessage {
  id: number;
  message: string;
  tone: ToastTone;
}

export interface PetEvent {
  id: number;
  mood: 'happy' | 'oops';
  text?: string;
}

let toastSeq = 1;
let petEventSeq = 1;

interface QueryLensState {
  session: DatasetSession | null;
  cards: DashboardCard[];
  messages: ChatMessage[];
  suggestions: string[];
  locale: Locale;
  theme: ThemeMode;
  activeTab: WorkspaceTab;
  mobilePane: MobilePane;
  isAiPanelOpen: boolean;
  schemaModalOpen: boolean;
  byokModalOpen: boolean;
  byokReason: ByokReason;
  hasByokKey: boolean;
  quotaRemaining: number | null;
  toast: ToastMessage | null;
  petEvent: PetEvent | null;
  petMode: PetMode;
  isDraggingFile: boolean;
  isLoadingDataset: boolean;
  aiActiveStatus: AiActiveStatus;
  setSession: (session: DatasetSession | null, initialCards?: DashboardCard[]) => void;
  setCards: (cards: DashboardCard[]) => void;
  pinCard: (card: DashboardCard) => void;
  unpinCard: (cardId: string) => void;
  addMessage: (message: ChatMessage) => void;
  updateMessage: (messageId: string, patch: Partial<ChatMessage>) => void;
  clearMessages: () => void;
  setSuggestions: (suggestions: string[]) => void;
  setLocale: (locale: Locale) => void;
  setTheme: (theme: ThemeMode) => void;
  setActiveTab: (tab: WorkspaceTab) => void;
  setMobilePane: (pane: MobilePane) => void;
  setAiPanelOpen: (open: boolean) => void;
  setSchemaModalOpen: (open: boolean) => void;
  openByokModal: (reason?: ByokReason) => void;
  closeByokModal: () => void;
  setHasByokKey: (hasKey: boolean) => void;
  setQuotaRemaining: (remaining: number | null) => void;
  showToast: (message: string, tone?: ToastTone) => void;
  clearToast: () => void;
  triggerPetEvent: (mood: 'happy' | 'oops', text?: string) => void;
  setPetMode: (mode: PetMode) => void;
  setIsDraggingFile: (dragging: boolean) => void;
  setIsLoadingDataset: (loading: boolean) => void;
  setAiActiveStatus: (status: AiActiveStatus) => void;
  resetForNewDataset: () => void;
}

export const useQueryLensStore = create<QueryLensState>((set) => ({
  session: null,
  cards: [],
  messages: [],
  suggestions: [],
  locale: 'en',
  theme: 'light',
  activeTab: 'dashboard',
  mobilePane: 'dashboard',
  isAiPanelOpen: true,
  schemaModalOpen: false,
  byokModalOpen: false,
  byokReason: 'manual',
  hasByokKey: false,
  quotaRemaining: null,
  toast: null,
  petEvent: null,
  petMode: 'roam',
  isDraggingFile: false,
  isLoadingDataset: false,
  aiActiveStatus: 'idle',

  setSession: (session, initialCards = []) =>
    set({
      session,
      cards: initialCards,
      messages: [],
      suggestions: [],
      activeTab: 'dashboard',
      mobilePane: 'dashboard',
      schemaModalOpen: false,
      aiActiveStatus: 'idle',
    }),

  setCards: (cards) => set({ cards }),

  pinCard: (card) =>
    set((state) => {
      if (state.cards.some((c) => c.id === card.id)) {
        return state;
      }
      const nextOrder = state.cards.reduce((max, c) => Math.max(max, c.order), 0) + 1;
      return {
        cards: [...state.cards, { ...card, source: 'pinned_ai', order: nextOrder }],
      };
    }),

  unpinCard: (cardId) =>
    set((state) => ({
      cards: state.cards.filter((c) => c.id !== cardId),
    })),

  addMessage: (message) =>
    set((state) => ({
      messages: [...state.messages, message],
    })),

  updateMessage: (messageId, patch) =>
    set((state) => ({
      messages: state.messages.map((msg) => (msg.id === messageId ? { ...msg, ...patch } : msg)),
    })),

  clearMessages: () => set({ messages: [] }),

  setSuggestions: (suggestions) => set({ suggestions }),

  setLocale: (locale) => set({ locale }),

  setTheme: (theme) => set({ theme }),

  setActiveTab: (activeTab) => set({ activeTab }),

  setMobilePane: (mobilePane) => set({ mobilePane }),

  setAiPanelOpen: (isAiPanelOpen) => set({ isAiPanelOpen }),

  setSchemaModalOpen: (schemaModalOpen) => set({ schemaModalOpen }),

  openByokModal: (reason = 'manual') => set({ byokModalOpen: true, byokReason: reason }),

  closeByokModal: () => set({ byokModalOpen: false }),

  setHasByokKey: (hasByokKey) => set({ hasByokKey }),

  setQuotaRemaining: (quotaRemaining) => set({ quotaRemaining }),

  showToast: (message, tone = 'success') =>
    set({ toast: { id: toastSeq++, message, tone } }),

  clearToast: () => set({ toast: null }),

  triggerPetEvent: (mood, text) =>
    set({ petEvent: { id: petEventSeq++, mood, text } }),

  setPetMode: (petMode) => set({ petMode }),

  setIsDraggingFile: (isDraggingFile) => set({ isDraggingFile }),

  setIsLoadingDataset: (isLoadingDataset) => set({ isLoadingDataset }),

  setAiActiveStatus: (aiActiveStatus) => set({ aiActiveStatus }),

  resetForNewDataset: () =>
    set({
      session: null,
      cards: [],
      messages: [],
      suggestions: [],
      activeTab: 'dashboard',
      mobilePane: 'dashboard',
      schemaModalOpen: false,
      aiActiveStatus: 'idle',
      isDraggingFile: false,
    }),
}));
