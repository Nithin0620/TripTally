import { z } from 'zod';

export const aiCurrencySchema = z.enum(['INR', 'USD', 'EUR', 'GBP', 'CAD', 'AUD', 'JPY']);
export const aiCabinClassSchema = z.enum(['economy', 'premium_economy', 'business', 'first']);
export const placeInteractionTypeSchema = z.enum(['view', 'save', 'search', 'generate']);

export type AICurrency = z.infer<typeof aiCurrencySchema>;
export type AICabinClass = z.infer<typeof aiCabinClassSchema>;
export type PlaceInteractionType = z.infer<typeof placeInteractionTypeSchema>;
export const placeCategorySchema = z.enum(['Beaches', 'Mountains', 'Cities', 'Spiritual', 'Luxury']);

export const travelStyleProfileSchema = z.object({
  vibes: z.array(z.string().trim().min(1)).min(1).max(10),
  interests: z.array(z.string().trim().min(1)).max(20).default([]),
  budget: z.string().trim().max(120).optional(),
  notes: z.string().trim().max(1000).optional(),
});

export type TravelStyleProfileInput = z.infer<typeof travelStyleProfileSchema>;

export const planRequestSchema = z.object({
  from_location: z.string().trim().min(1).optional(),
  destination: z.string().trim().min(2),
  travel_date: z.string().trim().optional(),
  return_date: z.string().trim().optional(),
  num_days: z.number().int().min(1).max(30).optional(),
  startDate: z.string().trim().optional(),
  endDate: z.string().trim().optional(),
  adults: z.number().int().min(1).max(20).optional(),
  cabin_class: aiCabinClassSchema.optional(),
  currency: aiCurrencySchema.optional(),
  include_hotels: z.boolean().optional(),
  include_rentals: z.boolean().optional(),
  country_of_residence: z.string().trim().optional(),
  budget: z.string().trim().optional(),
  vibe: z.string().trim().optional(),
  duration: z.string().trim().optional(),
  interests: z.array(z.string().trim().min(1)).max(20).optional(),
  planId: z.string().trim().optional(),
  refinement: z.string().trim().optional(),
});

export type PlanRequest = z.infer<typeof planRequestSchema>;

export const activitySchema = z.object({
  time: z.string(),
  title: z.string(),
  description: z.string(),
  location: z.string().optional(),
  estimated_cost: z.string().optional(),
});

export const dayPlanSchema = z.object({
  day: z.number().int(),
  title: z.string(),
  activities: z.array(activitySchema),
});

export const planSchema = z.object({
  destination: z.string(),
  duration: z.string(),
  budget: z.string(),
  overview: z.string(),
  days: z.array(dayPlanSchema),
  tips: z.array(z.string()),
  estimated_total_budget: z.string(),
  interests: z.array(z.string()).optional(),
  travelStyle: z.string().optional(),
});

export type Activity = z.infer<typeof activitySchema>;
export type DayPlan = z.infer<typeof dayPlanSchema>;
export type Plan = z.infer<typeof planSchema>;

export const extractedPlaceSchema = z.object({
  name: z.string(),
  area: z.string().default(''),
  duration_minutes: z.number().int().min(45).max(240).default(120),
  description: z.string().default(''),
});

export const extractedPlacesSchema = z.object({
  places: z.array(extractedPlaceSchema),
});

export const plannedDaySchema = z.object({
  day: z.number().int(),
  place_names: z.array(z.string()),
});

export const dayAssignmentsSchema = z.object({
  days: z.array(plannedDaySchema),
});

export const itinerarySlotSchema = z.object({
  start_time: z.string(),
  end_time: z.string(),
  place: z.string(),
  area: z.string().default(''),
  notes: z.string().default(''),
  kind: z.enum(['place', 'break', 'travel']).default('place'),
});

export const itineraryDaySchema = z.object({
  day: z.number().int(),
  date: z.string().optional(),
  title: z.string(),
  slots: z.array(itinerarySlotSchema),
});

export const itineraryPlanSchema = z.object({
  destination: z.string(),
  num_days: z.number().int(),
  places: z.array(extractedPlaceSchema),
  days: z.array(itineraryDaySchema),
  error: z.string().nullable().optional(),
});

export type ExtractedPlace = z.infer<typeof extractedPlaceSchema>;
export type ItinerarySlot = z.infer<typeof itinerarySlotSchema>;
export type ItineraryDay = z.infer<typeof itineraryDaySchema>;
export type ItineraryPlan = z.infer<typeof itineraryPlanSchema>;

export const toolResultSchema = z.object({
  data: z.unknown(),
  error: z.string().nullable().optional(),
  source: z.string().optional(),
  cached: z.boolean().optional(),
});

export type AIToolResult<T> = Omit<z.infer<typeof toolResultSchema>, 'data'> & { data: T };

export const weatherSnapshotSchema = z.object({
  location: z.string(),
  date: z.string().optional(),
  temperature_celsius: z.number().nullable(),
  condition: z.string(),
  humidity: z.number().nullable(),
  wind_kph: z.number().nullable(),
});

export const transportOptionSchema = z.object({
  mode: z.enum(['train', 'flight', 'bus']),
  provider: z.string(),
  from: z.string(),
  to: z.string(),
  duration_minutes: z.number().int().positive(),
  price: z.number().nullable(),
  currency: aiCurrencySchema,
  notes: z.string(),
});

export const hotelStaySchema = z.object({
  name: z.string(),
  description: z.string(),
  price_range: z.string(),
  image: z.string().optional(),
});

export const rentalOptionSchema = z.object({
  company: z.string(),
  vehicle_type: z.string(),
  price_per_day: z.number().nullable(),
  currency: aiCurrencySchema,
  notes: z.string(),
});

export const currencyConversionSchema = z.object({
  amount: z.number(),
  from: aiCurrencySchema,
  to: aiCurrencySchema,
  rate: z.number().nullable(),
  converted_amount: z.number().nullable(),
});

export type WeatherSnapshot = z.infer<typeof weatherSnapshotSchema>;
export type TransportOption = z.infer<typeof transportOptionSchema>;
export type HotelStay = z.infer<typeof hotelStaySchema>;
export type RentalOption = z.infer<typeof rentalOptionSchema>;
export type CurrencyConversion = z.infer<typeof currencyConversionSchema>;

export const placeGuideSchema = z.object({
  introduction: z.string(),
  state: z.string().min(1),
  history: z.string(),
  culture: z.string(),
  top_attractions: z.array(
    z.object({
      name: z.string(),
      description: z.string(),
      image_placeholder: z.string(),
    })
  ),
  best_time_to_visit: z.string(),
  estimated_budget: z.string(),
  ideal_trip_duration: z.string(),
  hotels: z.array(
    z.object({
      name: z.string(),
      description: z.string(),
      price_range: z.string(),
    })
  ),
  restaurants: z.array(
    z.object({
      name: z.string(),
      description: z.string(),
      cuisine: z.string(),
    })
  ),
});

export const generatedPlaceSchema = z.object({
  name: z.string().min(1),
  description: z.string().min(1),
  category: placeCategorySchema.default('Cities'),
  state: z.string().min(1),
  best_time_to_visit: z.string().default(''),
  avg_budget: z.string().default(''),
  travel_duration: z.string().default(''),
  hotels: z
    .array(
      z.object({
        name: z.string(),
        description: z.string(),
        price_range: z.string(),
      })
    )
    .default([]),
  restaurants: z
    .array(
      z.object({
        name: z.string(),
        description: z.string(),
        cuisine: z.string(),
      })
    )
    .default([]),
});

export const generatedPlaceListSchema = z.object({
  places: z.array(generatedPlaceSchema),
});

export const exploreFamousPlacesSchema = z.object({
  categories: z.array(
    z.object({
      category: z.string().min(1),
      places: z.array(
        z.object({
          name: z.string().min(1),
          description: z.string().default(''),
          latitude: z.number(),
          longitude: z.number(),
        })
      ),
    })
  ),
});

export const placeInsightsSchema = z.object({
  avgBudgetINR: z.string(),
  avgTimeRequired: z.string(),
  mustVisitPlaces: z.array(z.string()),
});

export const receiptOcrSchema = z.object({
  merchant: z.string().optional(),
  amount: z.union([z.number(), z.string(), z.null()]).optional(),
  date: z.string().nullish(),
  raw_text: z.string().optional(),
  text: z.string().optional(),
});

export type PlaceGuide = z.infer<typeof placeGuideSchema>;
export type GeneratedPlace = z.infer<typeof generatedPlaceSchema>;
export type ExploreFamousPlaces = z.infer<typeof exploreFamousPlacesSchema>;
export type PlaceInsights = z.infer<typeof placeInsightsSchema>;
export type ReceiptOcr = z.infer<typeof receiptOcrSchema>;

const optionalNullableItinerary = z.preprocess(
  (value) => (value === null ? undefined : value),
  itineraryPlanSchema.optional()
);

const optionalPayload = z.any().optional();

export const refineRequestSchema = z.object({
  planId: z.string().trim().min(1),
  instruction: z.string().trim().min(3),
  plan: z.preprocess((value) => (value === null ? undefined : value), planSchema.optional()),
  itinerary: optionalNullableItinerary,
  transport: optionalPayload,
  weather: optionalPayload,
  currency: aiCurrencySchema.optional(),
});

export const saveVersionRequestSchema = z.object({
  planId: z.string().trim().min(1),
  instruction: z.string().trim().min(1).default('Manual version save'),
  plan: planSchema,
  itinerary: optionalNullableItinerary,
});

export const savePlanRequestSchema = z.object({
  planId: z.string().trim().optional(),
  plan: planSchema,
  itinerary: optionalNullableItinerary,
  transport: optionalPayload,
  weather: optionalPayload,
  hotels: z.array(hotelStaySchema).optional(),
  rentals: z.array(rentalOptionSchema).optional(),
  currency: aiCurrencySchema.optional(),
  startDate: z.string().trim().optional(),
  endDate: z.string().trim().optional(),
});

export const tripAssistantRequestSchema = z.object({
  question: z.string().trim().min(3).max(1000),
});

export const tripAssistantSuggestionSchema = z.object({
  title: z.string().trim().min(1).max(160),
  detail: z.string().trim().min(1).max(600),
  type: z.enum(['activity', 'food', 'transport', 'budget', 'general']),
  placeName: z.string().trim().max(160).optional(),
  estimatedCost: z.string().trim().max(80).optional(),
  source: z.enum(['trip-context', 'places', 'weather', 'hotels', 'rentals', 'model']),
});

export const tripAssistantResponseSchema = z.object({
  answer: z.string().trim().min(1).max(2500),
  suggestions: z.array(tripAssistantSuggestionSchema).max(5).default([]),
  warnings: z.array(z.string().trim().max(200)).max(5).default([]),
});

export type TripAssistantRequest = z.infer<typeof tripAssistantRequestSchema>;
export type TripAssistantSuggestion = z.infer<typeof tripAssistantSuggestionSchema>;
export type TripAssistantResponse = z.infer<typeof tripAssistantResponseSchema>;
