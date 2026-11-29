import { apiClient } from './client';

export interface TripAISuggestion {
  title: string;
  detail: string;
  type: 'activity' | 'food' | 'transport' | 'budget' | 'general';
  placeName?: string;
  estimatedCost?: string;
  source: 'trip-context' | 'places' | 'weather' | 'hotels' | 'rentals' | 'model';
}

export interface TripAIAskResponse {
  success: boolean;
  status: 'success' | 'partial';
  answer: string;
  suggestions: TripAISuggestion[];
  warnings: string[];
  meta: {
    promptVersion: string;
    provider: string;
    modelId: string;
    toolSources: string[];
    cachedTools: string[];
  };
  cached?: boolean;
}

export const tripAiApi = {
  ask(tripId: string, question: string) {
    return apiClient.post<TripAIAskResponse>(`/api/trips/${tripId}/ai/ask`, { question });
  },
};
