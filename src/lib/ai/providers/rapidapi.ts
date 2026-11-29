import type {
  AICabinClass,
  AICurrency,
  HotelStay,
  RentalOption,
  TransportOption,
} from '../schemas';

type JsonRecord = Record<string, unknown>;
type RapidApiParams = Record<string, string | number | boolean | undefined | null>;

const REQUEST_TIMEOUT_MS = 20_000;
const BOOKING_HOTELS_HOST = 'booking-com15.p.rapidapi.com';
const BOOKING_CARS_HOST = 'booking-com15.p.rapidapi.com';
const SKY_SCRAPPER_HOST = 'sky-scrapper.p.rapidapi.com';
const FLIXBUS_HOST = 'flixbus2.p.rapidapi.com';
const TRAINS_HOST = 'rail-info-api-india1.p.rapidapi.com';

export function isRapidApiConfigured(): boolean {
  return Boolean(process.env.RAPID_API_KEY || process.env.RAPIDAPI_KEY);
}

function rapidApiKey(): string | null {
  return process.env.RAPID_API_KEY || process.env.RAPIDAPI_KEY || null;
}

async function rapidGet<T>(host: string, path: string, params: RapidApiParams = {}): Promise<T> {
  const key = rapidApiKey();
  if (!key) {
    throw new Error('RapidAPI key is not configured');
  }

  const url = new URL(`https://${host}${path}`);
  for (const [name, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') {
      url.searchParams.set(name, String(value));
    }
  }

  const response = await fetch(url, {
    headers: {
      'x-rapidapi-key': key,
      'x-rapidapi-host': host,
    },
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });

  if (!response.ok) {
    throw new Error(`RapidAPI request to ${host} failed with status ${response.status}`);
  }

  return (await response.json()) as T;
}

function asRecord(value: unknown): JsonRecord | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  return value as JsonRecord;
}

function asRecords(value: unknown): JsonRecord[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is JsonRecord => Boolean(asRecord(item))) as JsonRecord[];
}

function getPath(source: unknown, path: string): unknown {
  return path.split('.').reduce<unknown>((current, key) => {
    const record = asRecord(current);
    return record ? record[key] : undefined;
  }, source);
}

function firstRecords(source: unknown, paths: string[]): JsonRecord[] {
  for (const path of paths) {
    const values = asRecords(getPath(source, path));
    if (values.length) return values;
  }
  return [];
}

function firstString(...values: unknown[]): string | undefined {
  for (const value of values) {
    if (typeof value === 'string' && value.trim()) return value.trim();
    if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  }
  return undefined;
}

function parseNumber(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string') {
    const parsed = Number.parseFloat(value.replace(/[^0-9.]/g, ''));
    if (Number.isFinite(parsed)) return parsed;
  }
  return null;
}

function parsePrice(value: unknown, currency: AICurrency): string {
  const numeric = parseNumber(value);
  if (numeric === null) return `Price unavailable (${currency})`;
  return `${currency} ${Math.round(numeric).toLocaleString('en-US')}`;
}

function parsePriceNumber(value: unknown): number | null {
  const numeric = parseNumber(value);
  return numeric === null ? null : Math.round(numeric * 100) / 100;
}

function parseDurationMinutes(value: unknown, fallback = 120): number {
  if (typeof value === 'number' && Number.isFinite(value) && value > 0) {
    return Math.max(1, Math.round(value));
  }

  if (typeof value !== 'string') return fallback;
  const text = value.trim();

  const iso = text.match(/^PT(?:(\d+)H)?(?:(\d+)M)?$/i);
  if (iso) {
    const hours = Number.parseInt(iso[1] ?? '0', 10);
    const minutes = Number.parseInt(iso[2] ?? '0', 10);
    const total = hours * 60 + minutes;
    return total > 0 ? total : fallback;
  }

  const clock = text.match(/^(\d{1,2}):(\d{2})(?::\d{2})?$/);
  if (clock) {
    const total = Number.parseInt(clock[1], 10) * 60 + Number.parseInt(clock[2], 10);
    return total > 0 ? total : fallback;
  }

  const hours = text.match(/(\d+(?:\.\d+)?)\s*(?:h|hr|hrs|hour|hours)\b/i);
  const minutes = text.match(/(\d+)\s*(?:m|min|mins|minute|minutes)\b/i);
  const total =
    (hours ? Number.parseFloat(hours[1]) * 60 : 0) +
    (minutes ? Number.parseInt(minutes[1], 10) : 0);
  if (total > 0) return Math.round(total);

  const numeric = parseNumber(text);
  return numeric && numeric > 0 ? Math.max(1, Math.round(numeric)) : fallback;
}

function minutesBetween(
  fromTime: unknown,
  toTime: unknown,
  fromOffset: unknown,
  toOffset: unknown,
  fallback = 420
): number {
  const parseClock = (value: unknown): number | null => {
    if (typeof value !== 'string') return null;
    const match = value.trim().match(/^(\d{1,2}):(\d{2})/);
    if (!match) return null;
    return Number.parseInt(match[1], 10) * 60 + Number.parseInt(match[2], 10);
  };

  const from = parseClock(fromTime);
  const to = parseClock(toTime);
  if (from === null || to === null) return fallback;

  const fromDay = parseNumber(fromOffset) ?? 0;
  const toDay = parseNumber(toOffset) ?? 0;
  let difference = to + toDay * 1440 - (from + fromDay * 1440);
  if (difference <= 0) difference += 1440;
  return Math.max(1, Math.round(difference));
}

function tomorrowISO(): string {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + 1);
  return date.toISOString().slice(0, 10);
}

function addDaysISO(date: string, days: number): string {
  const parsed = new Date(`${date}T00:00:00.000Z`);
  if (Number.isNaN(parsed.getTime())) return tomorrowISO();
  parsed.setUTCDate(parsed.getUTCDate() + days);
  return parsed.toISOString().slice(0, 10);
}

function countryCode(): string {
  return (process.env.RAPID_API_COUNTRY || 'us').toLowerCase();
}

export interface RapidApiHotelOptions {
  checkIn?: string;
  checkOut?: string;
  adults?: number;
  currency?: AICurrency;
}

export async function fetchRapidApiHotels(
  destination: string,
  options: RapidApiHotelOptions = {}
): Promise<HotelStay[]> {
  const destinationResult = await rapidGet<JsonRecord>(
    BOOKING_HOTELS_HOST,
    '/api/v1/hotels/searchDestination',
    { query: destination }
  );
  const destinations = firstRecords(destinationResult, ['data']);
  const firstDestination = destinations[0];
  const destId = firstString(firstDestination?.dest_id, firstDestination?.destination_id);
  if (!destId) return [];

  const searchType =
    firstString(firstDestination?.search_type, firstDestination?.type) ?? 'CITY';
  const currency = options.currency ?? 'INR';
  const result = await rapidGet<JsonRecord>(
    BOOKING_HOTELS_HOST,
    '/api/v1/hotels/searchHotels',
    {
      dest_id: destId,
      search_type: searchType,
      adults: options.adults ?? 2,
      children_age: '0,17',
      room_qty: 1,
      page_number: 1,
      units: 'metric',
      temperature_unit: 'c',
      languagecode: 'en-us',
      currency_code: currency,
      location: countryCode().toUpperCase(),
      arrival_date: options.checkIn,
      departure_date: options.checkOut,
    }
  );

  const hotels = firstRecords(result, ['data.hotels', 'data.propertyList', 'data.properties']);
  return hotels.slice(0, 12).flatMap((item): HotelStay[] => {
    const property = asRecord(item.property) ?? asRecord(item.hotel) ?? item;
    const offer = asRecord(item.offer) ?? asRecord(item.price) ?? {};
    const photos = asRecords(getPath(property, 'photo_urls'));
    const photo = firstString(
      getPath(property, 'main_photo_url'),
      photos[0]?.url,
      item.image_url,
      item.image
    );
    const name = firstString(property.name, property.hotel_name, item.name);
    if (!name) return [];

    const hotel: HotelStay = {
      name,
      description:
        firstString(property.description, item.description) ??
        'Hotel option found via Booking.com.',
      price_range: parsePrice(
        firstString(
          getPath(offer, 'price.formatted'),
          getPath(offer, 'price.raw'),
          offer.formatted,
          offer.raw,
          item.price
        ),
        currency
      ),
    };
    if (photo) hotel.image = photo;
    return [hotel];
  });
}

export interface RapidApiRentalOptions {
  pickup?: string;
  pickupDate?: string;
  dropoffDate?: string;
  currency?: AICurrency;
  countryOfResidence?: string;
}

export async function fetchRapidApiRentals(
  destination: string,
  options: RapidApiRentalOptions = {}
): Promise<RentalOption[]> {
  const residence = (options.countryOfResidence ?? countryCode()).toLowerCase();
  const destinationResult = await rapidGet<JsonRecord>(
    BOOKING_CARS_HOST,
    '/api/v2/cars/searchDestination',
    {
      term: options.pickup || destination,
      countryOfResidence: residence,
    }
  );
  const locations = firstRecords(destinationResult, ['data']);
  const location =
    locations.find((item) => firstString(item.type)?.toLowerCase() === 'city') ?? locations[0];
  if (!location) return [];

  const coordinates = asRecord(location.coordinates) ?? location;
  const latitude = firstString(coordinates.latitude, coordinates.lat, location.latitude, location.lat);
  const longitude = firstString(
    coordinates.longitude,
    coordinates.lng,
    coordinates.lon,
    location.longitude,
    location.lng,
    location.lon
  );
  if (!latitude || !longitude) return [];

  const pickupDate = options.pickupDate ?? tomorrowISO();
  const dropoffDate = options.dropoffDate ?? addDaysISO(pickupDate, 3);
  const currency = options.currency ?? 'INR';
  const result = await rapidGet<JsonRecord>(
    BOOKING_CARS_HOST,
    '/api/v2/cars/searchCarRentals',
    {
      pick_up_latitude: latitude,
      pick_up_longitude: longitude,
      pick_up_date: pickupDate,
      pick_up_time: '10:00',
      drop_off_date: dropoffDate,
      drop_off_time: '10:00',
      countryOfResidence: residence,
    }
  );

  const items = firstRecords(result, ['data.content.items', 'data.items', 'content.items']);
  return items
    .slice(0, 12)
    .map((item) => {
      const vehicle = asRecord(item.vehicle_info) ?? asRecord(item.vehicle) ?? {};
      const supplier = asRecord(item.supplier_info) ?? {};
      const price = asRecord(item.price) ?? asRecord(item.pricing) ?? {};
      const company = firstString(supplier.name, item.supplier_name, item.supplier);
      const vehicleType =
        firstString(vehicle.v_group, vehicle.name, vehicle.category, item.name) ?? 'Car rental';
      if (!company) return null;

      return {
        company,
        vehicle_type: vehicleType,
        price_per_day: parsePriceNumber(
          firstString(price.formatted, price.raw, price.amount, item.price)
        ),
        currency,
        notes: `${firstString(vehicle.transmission, vehicle.category) ?? 'Vehicle'} · Booking.com`,
      } satisfies RentalOption;
    })
    .filter((rental): rental is RentalOption => rental !== null);
}

function airportFromSearch(result: JsonRecord): JsonRecord | null {
  const airports = firstRecords(result, ['data']);
  return airports[0] ?? null;
}

function airportIds(airport: JsonRecord | null): {
  skyId?: string;
  entityId?: string;
} {
  const navigation = asRecord(airport?.navigation);
  const params = asRecord(navigation?.relevantFlightParams);
  return {
    skyId: firstString(params?.skyId, airport?.skyId, airport?.id),
    entityId: firstString(params?.entityId, airport?.entityId),
  };
}

export interface RapidApiTransportOptions {
  travelDate?: string;
  currency?: AICurrency;
  cabinClass?: AICabinClass;
  adults?: number;
  countryOfResidence?: string;
}

export async function fetchRapidApiFlights(
  from: string,
  to: string,
  options: RapidApiTransportOptions = {}
): Promise<TransportOption[]> {
  const [fromResult, toResult] = await Promise.all([
    rapidGet<JsonRecord>(SKY_SCRAPPER_HOST, '/api/v1/flights/searchAirport', {
      query: from,
      locale: 'en-US',
    }),
    rapidGet<JsonRecord>(SKY_SCRAPPER_HOST, '/api/v1/flights/searchAirport', {
      query: to,
      locale: 'en-US',
    }),
  ]);
  const fromIds = airportIds(airportFromSearch(fromResult));
  const toIds = airportIds(airportFromSearch(toResult));
  if (!fromIds.skyId || !fromIds.entityId || !toIds.skyId || !toIds.entityId) return [];

  const currency = options.currency ?? 'INR';
  const result = await rapidGet<JsonRecord>(
    SKY_SCRAPPER_HOST,
    '/api/v2/flights/searchFlights',
    {
      originSkyId: fromIds.skyId,
      destinationSkyId: toIds.skyId,
      originEntityId: fromIds.entityId,
      destinationEntityId: toIds.entityId,
      date: options.travelDate ?? tomorrowISO(),
      cabinClass: options.cabinClass ?? 'economy',
      adults: options.adults ?? 1,
      sortBy: 'best',
      currency,
      market: 'en-US',
      countryCode: (options.countryOfResidence ?? countryCode()).toUpperCase(),
    }
  );

  const itineraries = [
    ...firstRecords(result, ['data.itineraries', 'itineraries']),
    ...firstRecords(result, ['data.data.itineraries']),
  ];
  const seen = new Set<string>();

  return itineraries
    .filter((itinerary) => {
      const key = JSON.stringify(itinerary);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .slice(0, 5)
    .map((itinerary) => {
      const legs = asRecords(itinerary.legs);
      const leg = legs[0] ?? {};
      const origin = asRecord(leg.origin) ?? {};
      const destination = asRecord(leg.destination) ?? {};
      const carriers = asRecords(getPath(leg, 'carriers.marketing'));
      const carrier = firstString(carriers[0]?.name);
      const price = asRecord(itinerary.price) ?? {};
      const segments = asRecords(leg.segments);

      return {
        mode: 'flight' as const,
        provider: carrier ?? 'Sky Scrapper',
        from: firstString(origin.name, origin.displayCode) ?? from,
        to: firstString(destination.name, destination.displayCode) ?? to,
        duration_minutes: parseDurationMinutes(
          firstString(leg.durationInMinutes, leg.duration)
        ),
        price: parsePriceNumber(firstString(price.formatted, price.raw, itinerary.price)),
        currency,
        notes: `${segments.length || 1} segment(s) · Sky Scrapper`,
      } satisfies TransportOption;
    });
}

function stationCode(station: JsonRecord): string | undefined {
  return firstString(station.code_current, station.station_code, station.code);
}

function rankStations(stations: JsonRecord[], query: string): JsonRecord[] {
  const needle = query.trim().toLowerCase();
  const score = (station: JsonRecord): number => {
    const name = firstString(station.display_name_en, station.name)?.toLowerCase() ?? '';
    let value = 0;
    if (needle && name === needle) value += 100;
    if (needle && (name.startsWith(needle) || name.endsWith(needle))) value += 20;
    if (needle && name.includes(needle)) value += 10;
    for (const [keyword, weight] of [
      ['junction', 8],
      ['jn', 8],
      ['central', 6],
      ['terminus', 6],
      ['isbt', 6],
      ['new ', 3],
    ] as const) {
      if (name.includes(keyword)) value += weight;
    }
    for (const keyword of ['airport', 'metro', 'halt', 'cabinet', 'secretariat']) {
      if (name.includes(keyword)) value -= 20;
    }
    return value;
  };
  return [...stations].sort((a, b) => score(b) - score(a));
}

export async function fetchRapidApiTrains(
  from: string,
  to: string,
  options: RapidApiTransportOptions = {}
): Promise<TransportOption[]> {
  const [fromResult, toResult] = await Promise.all([
    rapidGet<JsonRecord>(TRAINS_HOST, '/v1/stations/search', { q: from }),
    rapidGet<JsonRecord>(TRAINS_HOST, '/v1/stations/search', { q: to }),
  ]);
  const fromStations = rankStations(firstRecords(fromResult, ['data']), from);
  const toStations = rankStations(firstRecords(toResult, ['data']), to);
  if (!fromStations.length || !toStations.length) return [];

  const currency = options.currency ?? 'INR';
  for (const fromStation of fromStations.slice(0, 2)) {
    const fromCode = stationCode(fromStation);
    if (!fromCode) continue;

    for (const toStation of toStations.slice(0, 2)) {
      const toCode = stationCode(toStation);
      if (!toCode) continue;

      const result = await rapidGet<JsonRecord>(TRAINS_HOST, '/v1/trains/between', {
        from: fromCode,
        to: toCode,
      });
      const trains = firstRecords(result, ['data']);
      if (!trains.length) continue;

      return trains.slice(0, 5).map((train) => {
        const departure = asRecord(train.from_station) ?? {};
        const arrival = asRecord(train.to_station) ?? {};
        const trainName = firstString(train.train_name, train.train_no);
        const stops = parseNumber(train.stops_count);

        return {
          mode: 'train' as const,
          provider: trainName ? `${trainName} · Rail Info` : 'Rail Info',
          from: firstString(departure.display_name_en, departure.name) ?? from,
          to: firstString(arrival.display_name_en, arrival.name) ?? to,
          duration_minutes: minutesBetween(
            departure.departure_time,
            arrival.arrival_time,
            departure.departure_day_offset,
            arrival.arrival_day_offset
          ),
          price: null,
          currency,
          notes: stops ? `${Math.round(stops)} stop(s) · live train data` : 'Live train data',
        } satisfies TransportOption;
      });
    }
  }

  return [];
}

function busStationCandidates(source: unknown): JsonRecord[] {
  const direct = asRecords(source);
  if (direct.length) return direct;
  for (const path of ['data', 'stations', 'results', 'cities']) {
    const values = firstRecords(source, [path]);
    if (values.length) return values;
  }
  const single = asRecord(source);
  return single ? [single] : [];
}

function pickBusStation(source: unknown, query: string): JsonRecord | null {
  const stations = busStationCandidates(source);
  if (!stations.length) return null;
  const needle = query.trim().toLowerCase();
  const country = countryCode();

  const score = (station: JsonRecord): number => {
    const name = firstString(station.name)?.toLowerCase() ?? '';
    const stationCountry = firstString(getPath(station, 'country.code'))?.toLowerCase() ?? '';
    let value = parseNumber(station.score) ?? 0;
    if (stationCountry && stationCountry === country) value += 1000;
    if (needle && name.startsWith(needle)) value += 100;
    else if (needle && name.includes(needle)) value += 50;
    for (const [keyword, weight] of [
      ['isbt', 20],
      ['terminal', 10],
      ['central', 10],
    ] as const) {
      if (name.includes(keyword)) value += weight;
    }
    return value;
  };

  return [...stations].sort((a, b) => score(b) - score(a))[0] ?? null;
}

function busStationId(station: JsonRecord | null): string | undefined {
  return firstString(station?.id, station?.station_id, station?.uid, station?.legacy_id);
}

function busDate(date: string): string {
  const match = date.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return match ? `${match[3]}.${match[2]}.${match[1]}` : date;
}

export async function fetchRapidApiBuses(
  from: string,
  to: string,
  options: RapidApiTransportOptions = {}
): Promise<TransportOption[]> {
  const [fromResult, toResult] = await Promise.all([
    rapidGet<JsonRecord>(FLIXBUS_HOST, '/autocomplete', { query: from, locale: 'en' }),
    rapidGet<JsonRecord>(FLIXBUS_HOST, '/autocomplete', { query: to, locale: 'en' }),
  ]);
  const fromId = busStationId(pickBusStation(fromResult, from));
  const toId = busStationId(pickBusStation(toResult, to));
  if (!fromId || !toId) return [];

  const result = await rapidGet<JsonRecord>(FLIXBUS_HOST, '/trips', {
    from_id: fromId,
    to_id: toId,
    date: busDate(options.travelDate ?? tomorrowISO()),
    adult: options.adults ?? 1,
  });
  const journeys = firstRecords(result, ['journeys', 'data.journeys']);
  const currency = options.currency ?? 'INR';

  return journeys
    .filter((journey) => !journey.error)
    .slice(0, 5)
    .map((journey) => {
      const departure = asRecord(journey.departure) ?? {};
      const arrival = asRecord(journey.arrival) ?? {};
      const price = asRecord(journey.price) ?? {};
      const transfers = parseNumber(journey.transfers);

      return {
        mode: 'bus' as const,
        provider: firstString(journey.provider, journey.name) ?? 'FlixBus',
        from: firstString(departure.name, departure.station) ?? from,
        to: firstString(arrival.name, arrival.station) ?? to,
        duration_minutes: parseDurationMinutes(journey.duration),
        price: parsePriceNumber(firstString(price.formatted, price.raw, journey.price)),
        currency,
        notes: `${transfers ? `${Math.round(transfers)} transfer(s) · ` : ''}FlixBus`,
      } satisfies TransportOption;
    });
}
