// The live site's example trips: ten public trips by "Wayfold", one for each
// kind of trip, so Explore has something to show. Prices are realistic
// estimates, not quotes. Loaded by prisma/load-examples.ts.
//
// Day numbers are offsets from the trip's start date (day 0 = startDate).
// Items go under the stop you are *at* (or leaving, for onward transport).

import { EXAMPLES_EMAIL } from "../src/lib/brand";
import type { SeedItem, SeedLink, SeedTrip } from "./seed-data";

/** The account that owns them. Nobody can log in to it (it has no password),
 *  and it sends no emails. The address is on our own domain, so nobody else
 *  can register it. */
export const EXAMPLES_USER = {
  name: "Wayfold",
  email: EXAMPLES_EMAIL,
  homeCurrency: "GBP",
};

const owner = EXAMPLES_USER.email;

// Cover photos from Unsplash (free Unsplash License), served by their CDN.
const unsplash = (photoId: string) => `https://images.unsplash.com/${photoId}?auto=format&fit=crop&w=1200&q=70`;
const info = (url: string, label?: string): SeedLink => ({ kind: "INFO", url, label });
const insurance = (title: string, cost: number): SeedItem => ({
  category: "OTHER",
  title,
  cost,
  status: "BOOKED",
  payment: "PAID",
});

// ---------------------------------------------------------------------------
// 1. City break: a long weekend in Lisbon
// ---------------------------------------------------------------------------
const lisbon: SeedTrip = {
  ownerEmail: owner,
  slugSuffix: "ex-lisbon",
  coverImageUrl: unsplash("photo-1585208798174-6cedd86e019a"),
  title: "A long weekend in Lisbon",
  types: ["CITY_BREAK"],
  visibility: "PUBLIC",
  description:
    "Four days of trams, tiles and custard tarts. Stay in Baixa so everything is walkable, take the train out to Sintra for a day, and save an evening for fado in Alfama.",
  startDate: "2027-10-07",
  endDate: "2027-10-10",
  currency: "GBP",
  budget: 900,
  travellers: 2,
  stops: [
    {
      name: "Lisbon",
      country: "Portugal",
      countryCode: "PT",
      lat: 38.7223,
      lng: -9.1393,
      days: [0, 3],
      notes: "Get a Viva Viagem card at the airport metro and top it up for trams, buses and the Sintra train.",
      items: [
        { category: "FLIGHT", title: "London Gatwick → Lisbon", provider: "easyJet", from: "LGW", to: "LIS", start: [0, "07:05"], end: [0, "09:45"], cost: 190, status: "BOOKED", payment: "PAID" },
        { category: "ACCOMMODATION", title: "Boutique hotel in Baixa (3 nights)", provider: "Booking.com", start: [0, "15:00"], end: [3, "11:00"], cost: 480, currency: "EUR", status: "BOOKED", payment: "PAY_ON_ARRIVAL", address: "Rua Augusta, Baixa, Lisbon" },
        { category: "ACTIVITY", title: "Tram 28 through Graça and Alfama", start: [0, "14:00"], cost: 6, currency: "EUR", status: "NOT_NEEDED", notes: "Board at Martim Moniz to get a seat." },
        { category: "FOOD", title: "Dinner at Time Out Market", start: [0, "19:30"], cost: 50, currency: "EUR", status: "NOT_NEEDED" },
        { category: "TRANSPORT", title: "Train to Sintra and back", provider: "CP", from: "Rossio", to: "Sintra", start: [1, "08:41"], cost: 9, currency: "EUR", status: "NOT_NEEDED" },
        { category: "ACTIVITY", title: "Pena Palace and gardens", start: [1, "10:00"], cost: 40, currency: "EUR", status: "BOOKED", payment: "PAID", notes: "Timed entry: book the earliest slot to beat the coaches." },
        { category: "ACTIVITY", title: "Quinta da Regaleira", start: [1, "14:00"], cost: 24, currency: "EUR", status: "TO_BOOK" },
        { category: "FOOD", title: "Pastéis de nata at Belém", start: [2, "10:00"], cost: 8, currency: "EUR", status: "NOT_NEEDED" },
        { category: "ACTIVITY", title: "Jerónimos Monastery", start: [2, "10:30"], cost: 36, currency: "EUR", status: "TO_BOOK" },
        { category: "ACTIVITY", title: "Sunset at Miradouro da Senhora do Monte", start: [2, "18:30"], status: "NOT_NEEDED" },
        { category: "FOOD", title: "Fado dinner in Alfama", start: [2, "20:30"], cost: 110, currency: "EUR", status: "BOOKED", payment: "PAY_ON_ARRIVAL" },
        { category: "FLIGHT", title: "Lisbon → London Gatwick", provider: "easyJet", from: "LIS", to: "LGW", start: [3, "16:20"], end: [3, "19:00"], status: "BOOKED", payment: "PAID", notes: "Return included in the outbound price." },
      ],
    },
  ],
};

// ---------------------------------------------------------------------------
// 2. Road trip: the North Coast 500
// ---------------------------------------------------------------------------
const nc500: SeedTrip = {
  ownerEmail: owner,
  slugSuffix: "ex-nc500",
  coverImageUrl: unsplash("photo-1677470915054-28d93347e81c"),
  title: "The North Coast 500 by sleeper train and car",
  types: ["ROAD_TRIP"],
  visibility: "PUBLIC",
  description:
    "Scotland's loop around the northern Highlands, anticlockwise from Inverness: the Bealach na Bà pass, white beaches at Achmelvich, sea caves at Durness and the cliffs of Dunnet Head. Mostly single-track roads, so plan on short driving days.",
  startDate: "2027-05-14",
  endDate: "2027-05-23",
  currency: "GBP",
  budget: 1800,
  travellers: 2,
  items: [insurance("Excess insurance for the hire car", 35)],
  stops: [
    {
      name: "Inverness",
      region: "Highlands",
      country: "United Kingdom",
      countryCode: "GB",
      lat: 57.4778,
      lng: -4.2247,
      days: [1, 2],
      items: [
        { category: "TRANSPORT", title: "Caledonian Sleeper London → Inverness", provider: "Caledonian Sleeper", from: "London Euston", to: "Inverness", start: [0, "21:15"], end: [1, "08:40"], cost: 340, status: "BOOKED", payment: "PAID", notes: "Twin room. Breakfast is included." },
        { category: "TRANSPORT", title: "Car hire (8 days, small SUV)", provider: "Arnold Clark", start: [1, "10:00"], end: [9, "09:30"], cost: 520, status: "BOOKED", payment: "PAY_ON_ARRIVAL" },
        { category: "ACTIVITY", title: "Culloden Battlefield", start: [1, "13:00"], cost: 28, status: "NOT_NEEDED" },
        { category: "ACCOMMODATION", title: "B&B by the River Ness", provider: "Booking.com", start: [1, "16:00"], end: [2, "10:00"], cost: 110, status: "BOOKED", payment: "PAID" },
      ],
    },
    {
      name: "Applecross",
      region: "Wester Ross",
      country: "United Kingdom",
      countryCode: "GB",
      lat: 57.4319,
      lng: -5.8126,
      days: [2, 3],
      items: [
        { category: "ACTIVITY", title: "Drive the Bealach na Bà", start: [2, "11:00"], status: "NOT_NEEDED", notes: "Steep hairpins up to 626 m. Not for caravans, and not in fog." },
        { category: "FOOD", title: "Seafood at the Applecross Inn", start: [2, "19:00"], cost: 70, status: "TO_BOOK" },
        { category: "ACCOMMODATION", title: "Cottage near the bay", provider: "Sykes Cottages", start: [2, "16:00"], end: [3, "10:00"], cost: 140, status: "BOOKED", payment: "PAID" },
      ],
    },
    {
      name: "Ullapool",
      region: "Wester Ross",
      country: "United Kingdom",
      countryCode: "GB",
      lat: 57.8954,
      lng: -5.1606,
      days: [3, 5],
      items: [
        { category: "ACTIVITY", title: "Walk to Corrieshalloch Gorge", start: [3, "14:00"], status: "NOT_NEEDED" },
        { category: "ACCOMMODATION", title: "Harbour guesthouse (2 nights)", provider: "Booking.com", start: [3, "16:00"], end: [5, "10:00"], cost: 230, status: "BOOKED", payment: "PAID" },
        { category: "ACTIVITY", title: "Achmelvich beach and the Hermit's Castle", start: [4, "11:00"], status: "NOT_NEEDED" },
        { category: "ACTIVITY", title: "Summer Isles boat trip", start: [4, "15:00"], cost: 60, status: "TO_BOOK" },
      ],
    },
    {
      name: "Durness",
      region: "Sutherland",
      country: "United Kingdom",
      countryCode: "GB",
      lat: 58.5676,
      lng: -4.7468,
      days: [5, 6],
      items: [
        { category: "ACTIVITY", title: "Smoo Cave", start: [5, "15:00"], cost: 10, status: "NOT_NEEDED" },
        { category: "ACTIVITY", title: "Balnakeil Beach at sunset", start: [5, "20:30"], status: "NOT_NEEDED" },
        { category: "ACCOMMODATION", title: "Glamping pod", start: [5, "16:00"], end: [6, "10:00"], cost: 85, status: "BOOKED", payment: "PAID" },
      ],
    },
    {
      name: "Thurso",
      region: "Caithness",
      country: "United Kingdom",
      countryCode: "GB",
      lat: 58.5936,
      lng: -3.5221,
      days: [6, 7],
      items: [
        { category: "ACTIVITY", title: "Dunnet Head, mainland Britain's most northerly point", start: [6, "17:00"], status: "NOT_NEEDED", notes: "Puffins on the cliffs from May." },
        { category: "ACCOMMODATION", title: "Hotel in Thurso", start: [6, "16:00"], end: [7, "10:00"], cost: 120, status: "BOOKED", payment: "PAID" },
        { category: "ACTIVITY", title: "John o' Groats signpost", start: [7, "10:30"], status: "NOT_NEEDED" },
      ],
    },
    {
      name: "Dornoch",
      region: "Sutherland",
      country: "United Kingdom",
      countryCode: "GB",
      lat: 57.8805,
      lng: -4.0284,
      days: [7, 9],
      items: [
        { category: "ACTIVITY", title: "Glenmorangie distillery tour", start: [8, "11:00"], cost: 50, status: "TO_BOOK" },
        { category: "ACCOMMODATION", title: "Inn on the square (2 nights)", start: [7, "16:00"], end: [9, "10:00"], cost: 260, status: "BOOKED", payment: "PAY_ON_ARRIVAL" },
        { category: "TRANSPORT", title: "Train Inverness → London King's Cross", provider: "LNER", from: "Inverness", to: "London King's Cross", start: [9, "10:00"], end: [9, "18:05"], cost: 150, status: "TO_BOOK", notes: "Drop the car at Inverness first." },
      ],
    },
  ],
};

// ---------------------------------------------------------------------------
// 3. Multi-city and rail: two weeks in Japan
// ---------------------------------------------------------------------------
const japan: SeedTrip = {
  ownerEmail: owner,
  slugSuffix: "ex-japan",
  coverImageUrl: unsplash("photo-1545569341-9eb8b30979d9"),
  title: "Two weeks in Japan by bullet train",
  types: ["MULTI_CITY", "RAIL"],
  visibility: "PUBLIC",
  description:
    "Tokyo, Hakone, Kyoto, Hiroshima and Osaka at cherry blossom time, all by train. Individual Shinkansen tickets work out cheaper than a rail pass for this route, and a luggage forwarding service saves hauling cases on and off trains.",
  startDate: "2027-03-28",
  endDate: "2027-04-11",
  currency: "GBP",
  budget: 4500,
  travellers: 2,
  items: [
    insurance("Travel insurance (2 weeks, couple)", 60),
    { category: "GEAR", title: "Pocket Wi-Fi / eSIM (14 days)", cost: 30, status: "TO_BUY" },
    { category: "GEAR", title: "Suica cards on our phones", status: "HAVE" },
  ],
  stops: [
    {
      name: "Tokyo",
      country: "Japan",
      countryCode: "JP",
      lat: 35.6762,
      lng: 139.6503,
      days: [1, 5],
      items: [
        { category: "FLIGHT", title: "London Heathrow → Tokyo Haneda", provider: "Japan Airlines", from: "LHR", to: "HND", start: [0, "19:00"], end: [1, "17:40"], cost: 1700, status: "BOOKED", payment: "PAID" },
        { category: "ACCOMMODATION", title: "Hotel in Shinjuku (4 nights)", provider: "Booking.com", start: [1, "15:00"], end: [5, "11:00"], cost: 88000, currency: "JPY", status: "BOOKED", payment: "PAID" },
        { category: "ACTIVITY", title: "Senso-ji and Asakusa early morning", start: [2, "07:30"], status: "NOT_NEEDED" },
        { category: "ACTIVITY", title: "Cherry blossom picnic in Shinjuku Gyoen", start: [2, "12:00"], cost: 1000, currency: "JPY", status: "NOT_NEEDED" },
        { category: "ACTIVITY", title: "teamLab Planets", start: [3, "10:00"], cost: 7600, currency: "JPY", status: "BOOKED", payment: "PAID" },
        { category: "FOOD", title: "Izakaya crawl in Omoide Yokocho", start: [3, "19:00"], cost: 9000, currency: "JPY", status: "NOT_NEEDED" },
        { category: "ACTIVITY", title: "Shibuya Sky at sunset", start: [4, "17:20"], cost: 5000, currency: "JPY", status: "TO_BOOK" },
      ],
    },
    {
      name: "Hakone",
      country: "Japan",
      countryCode: "JP",
      lat: 35.2324,
      lng: 139.1069,
      days: [5, 6],
      items: [
        { category: "TRANSPORT", title: "Hakone Freepass from Shinjuku (2 days)", provider: "Odakyu", from: "Shinjuku", to: "Hakone-Yumoto", start: [5, "09:00"], cost: 12200, currency: "JPY", status: "TO_BOOK", notes: "Covers the Romancecar supplement only if bought together." },
        { category: "ACTIVITY", title: "Ropeway over Owakudani and Lake Ashi boat", start: [5, "12:00"], status: "NOT_NEEDED", notes: "Included in the Freepass." },
        { category: "ACCOMMODATION", title: "Ryokan with onsen and kaiseki dinner", start: [5, "15:00"], end: [6, "10:00"], cost: 64000, currency: "JPY", status: "BOOKED", payment: "PAID" },
      ],
    },
    {
      name: "Kyoto",
      country: "Japan",
      countryCode: "JP",
      lat: 35.0116,
      lng: 135.7681,
      days: [6, 10],
      items: [
        { category: "TRANSPORT", title: "Shinkansen Odawara → Kyoto", provider: "JR Central", from: "Odawara", to: "Kyoto", start: [6, "11:30"], end: [6, "13:40"], cost: 23000, currency: "JPY", status: "TO_BOOK" },
        { category: "ACCOMMODATION", title: "Machiya townhouse in Gion (4 nights)", provider: "Airbnb", start: [6, "16:00"], end: [10, "10:00"], cost: 120000, currency: "JPY", status: "BOOKED", payment: "PAID" },
        { category: "ACTIVITY", title: "Fushimi Inari at sunrise", start: [7, "06:30"], status: "NOT_NEEDED" },
        { category: "ACTIVITY", title: "Arashiyama bamboo grove and Tenryu-ji", start: [7, "13:00"], cost: 1000, currency: "JPY", status: "NOT_NEEDED" },
        { category: "ACTIVITY", title: "Day trip to Nara: deer park and Todai-ji", start: [8], cost: 2400, currency: "JPY", status: "NOT_NEEDED" },
        { category: "ACTIVITY", title: "Tea ceremony in Gion", start: [9, "10:00"], cost: 12000, currency: "JPY", status: "BOOKED", payment: "PAID" },
        { category: "FOOD", title: "Nishiki Market lunch", start: [9, "12:30"], cost: 4000, currency: "JPY", status: "NOT_NEEDED" },
      ],
    },
    {
      name: "Hiroshima",
      country: "Japan",
      countryCode: "JP",
      lat: 34.3853,
      lng: 132.4553,
      days: [10, 12],
      items: [
        { category: "TRANSPORT", title: "Shinkansen Kyoto → Hiroshima", provider: "JR West", from: "Kyoto", to: "Hiroshima", start: [10, "10:00"], end: [10, "11:45"], cost: 22000, currency: "JPY", status: "TO_BOOK" },
        { category: "ACTIVITY", title: "Peace Memorial Park and Museum", start: [10, "13:30"], cost: 400, currency: "JPY", status: "NOT_NEEDED" },
        { category: "FOOD", title: "Okonomiyaki at Okonomimura", start: [10, "19:00"], cost: 3000, currency: "JPY", status: "NOT_NEEDED" },
        { category: "ACTIVITY", title: "Miyajima: floating torii and Mount Misen", start: [11, "08:30"], cost: 4000, currency: "JPY", status: "NOT_NEEDED", notes: "Check the tide table: the torii is best at high tide." },
        { category: "ACCOMMODATION", title: "Hotel near Hiroshima station (2 nights)", start: [10, "15:00"], end: [12, "10:00"], cost: 30000, currency: "JPY", status: "BOOKED", payment: "PAY_ON_ARRIVAL" },
      ],
    },
    {
      name: "Osaka",
      country: "Japan",
      countryCode: "JP",
      lat: 34.6937,
      lng: 135.5023,
      days: [12, 14],
      items: [
        { category: "TRANSPORT", title: "Shinkansen Hiroshima → Shin-Osaka", provider: "JR West", from: "Hiroshima", to: "Shin-Osaka", start: [12, "10:00"], end: [12, "11:30"], cost: 21000, currency: "JPY", status: "TO_BOOK" },
        { category: "ACCOMMODATION", title: "Hotel in Namba (2 nights)", start: [12, "15:00"], end: [14, "10:00"], cost: 36000, currency: "JPY", status: "BOOKED", payment: "PAID" },
        { category: "FOOD", title: "Street food in Dotonbori", start: [12, "19:00"], cost: 6000, currency: "JPY", status: "NOT_NEEDED" },
        { category: "ACTIVITY", title: "Osaka Castle park", start: [13, "10:00"], cost: 1200, currency: "JPY", status: "NOT_NEEDED" },
        { category: "FLIGHT", title: "Osaka Kansai → London Heathrow", provider: "Japan Airlines", from: "KIX", to: "LHR", start: [14, "11:00"], end: [14, "16:30"], status: "BOOKED", payment: "PAID", notes: "Open jaw: included in the outbound price." },
      ],
    },
  ],
};

// ---------------------------------------------------------------------------
// 4. Hiking: the Dolomites from two bases
// ---------------------------------------------------------------------------
const dolomites: SeedTrip = {
  ownerEmail: owner,
  slugSuffix: "ex-dolomites",
  coverImageUrl: unsplash("photo-1694770767534-f6dff0db8791"),
  title: "Day hikes in the Dolomites",
  types: ["HIKING"],
  visibility: "PUBLIC",
  description:
    "Eight days of big views without carrying a big pack: four nights in Val Gardena and three in Cortina, with a different day hike each day. Lifts and buses do the climbing where they can.",
  startDate: "2027-07-10",
  endDate: "2027-07-17",
  currency: "EUR",
  budget: 2600,
  travellers: 2,
  items: [
    insurance("Travel insurance with mountain rescue cover", 70),
    { category: "GEAR", title: "Walking poles", status: "HAVE" },
    { category: "GEAR", title: "Waterproof jackets", status: "HAVE" },
    { category: "GEAR", title: "Tabacco 1:25,000 maps (sheets 05 and 03)", cost: 24, status: "TO_BUY" },
  ],
  stops: [
    {
      name: "Ortisei",
      region: "Val Gardena",
      country: "Italy",
      countryCode: "IT",
      lat: 46.5747,
      lng: 11.6717,
      days: [0, 4],
      items: [
        { category: "FLIGHT", title: "London Gatwick → Venice", provider: "British Airways", from: "LGW", to: "VCE", start: [0, "07:10"], end: [0, "10:20"], cost: 320, status: "BOOKED", payment: "PAID" },
        { category: "TRANSPORT", title: "Cortina Express bus, Venice airport → Cortina, then bus to Ortisei", from: "Venice Marco Polo", to: "Ortisei", start: [0, "12:30"], cost: 70, status: "TO_BOOK" },
        { category: "ACCOMMODATION", title: "Family-run hotel with half board (4 nights)", provider: "Booking.com", start: [0, "17:00"], end: [4, "10:00"], cost: 920, status: "BOOKED", payment: "PAY_ON_ARRIVAL" },
        { category: "ACTIVITY", title: "Seceda ridge walk", start: [1, "08:30"], cost: 74, status: "NOT_NEEDED", notes: "Cable car up from Ortisei, walk back down via Col Raiser (about 4 hours)." },
        { category: "ACTIVITY", title: "Alpe di Siusi meadows loop", start: [2, "09:00"], cost: 40, status: "NOT_NEEDED" },
        { category: "ACTIVITY", title: "Rest day: Ortisei woodcarving museum", start: [3, "10:00"], cost: 14, status: "NOT_NEEDED" },
      ],
    },
    {
      name: "Cortina d'Ampezzo",
      country: "Italy",
      countryCode: "IT",
      lat: 46.5405,
      lng: 12.1357,
      days: [4, 7],
      items: [
        { category: "TRANSPORT", title: "Bus over the Gardena and Falzarego passes", from: "Ortisei", to: "Cortina d'Ampezzo", start: [4, "10:30"], cost: 24, status: "NOT_NEEDED" },
        { category: "ACCOMMODATION", title: "Apartment in the centre (3 nights)", provider: "Airbnb", start: [4, "16:00"], end: [7, "10:00"], cost: 540, status: "BOOKED", payment: "PAID" },
        { category: "ACTIVITY", title: "Tre Cime di Lavaredo loop", start: [5, "08:00"], cost: 50, status: "TO_BOOK", notes: "About 10 km around the three peaks. The toll road needs a booked slot if you drive; the bus doesn't." },
        { category: "ACTIVITY", title: "Lago di Sorapis", start: [6, "08:30"], status: "NOT_NEEDED", notes: "Exposed sections with cables. Go early: the car park fills by 9." },
        { category: "FOOD", title: "Dinner at a mountain rifugio", start: [6, "18:30"], cost: 90, status: "TO_BOOK" },
        { category: "TRANSPORT", title: "Cortina Express back to Venice airport", from: "Cortina d'Ampezzo", to: "Venice Marco Polo", start: [7, "08:00"], cost: 50, status: "TO_BOOK" },
        { category: "FLIGHT", title: "Venice → London Gatwick", provider: "British Airways", from: "VCE", to: "LGW", start: [7, "13:15"], end: [7, "14:40"], status: "BOOKED", payment: "PAID", notes: "Return included in the outbound price." },
      ],
    },
  ],
};

// ---------------------------------------------------------------------------
// 5. Cycling: the Danube from Passau to Vienna
// ---------------------------------------------------------------------------
const danube: SeedTrip = {
  ownerEmail: owner,
  slugSuffix: "ex-danube",
  coverImageUrl: unsplash("photo-1757449576828-facbc52bc270"),
  title: "Cycling the Danube, Passau to Vienna",
  types: ["CYCLING"],
  visibility: "PUBLIC",
  description:
    "Around 320 km of almost flat riverside cycle path over six riding days, through the Schlögen loop and the vineyards of the Wachau. Hire bikes include luggage transfer between hotels, so you only carry a day bag.",
  startDate: "2027-09-05",
  endDate: "2027-09-12",
  currency: "EUR",
  budget: 2200,
  travellers: 2,
  items: [
    { category: "OTHER", title: "Bike hire and luggage transfer (7 days, 2 bikes)", provider: "Local bike hire in Passau", start: [0], end: [7], cost: 420, status: "BOOKED", payment: "PAID", notes: "Bikes are dropped back in Vienna." },
    { category: "GEAR", title: "Padded cycling shorts", status: "HAVE" },
    { category: "GEAR", title: "Bikeline Danube cycle path guide, part 2", cost: 18, status: "TO_BUY" },
  ],
  stops: [
    {
      name: "Passau",
      country: "Germany",
      countryCode: "DE",
      lat: 48.5665,
      lng: 13.4312,
      days: [0, 1],
      items: [
        { category: "FLIGHT", title: "London Heathrow → Munich", provider: "Lufthansa", from: "LHR", to: "MUC", start: [0, "07:00"], end: [0, "09:55"], cost: 280, status: "BOOKED", payment: "PAID" },
        { category: "TRANSPORT", title: "Train Munich airport → Passau", provider: "Deutsche Bahn", from: "München Flughafen", to: "Passau Hbf", start: [0, "11:00"], end: [0, "13:30"], cost: 70, status: "TO_BOOK" },
        { category: "ACCOMMODATION", title: "Hotel in the old town", start: [0, "15:00"], end: [1, "09:00"], cost: 130, status: "BOOKED", payment: "PAID" },
        { category: "ACTIVITY", title: "Organ recital at St Stephen's Cathedral", start: [0, "17:00"], cost: 10, status: "NOT_NEEDED" },
      ],
    },
    {
      name: "Schlögen",
      region: "Upper Austria",
      country: "Austria",
      countryCode: "AT",
      lat: 48.426,
      lng: 13.8742,
      days: [1, 2],
      notes: "Day 1: 42 km. Take the short footpath to the Schlögener Blick viewpoint.",
      items: [{ category: "ACCOMMODATION", title: "Riverside hotel at the Schlögen loop", start: [1, "16:00"], end: [2, "09:00"], cost: 150, status: "BOOKED", payment: "PAID" }],
    },
    {
      name: "Linz",
      country: "Austria",
      countryCode: "AT",
      lat: 48.3069,
      lng: 14.2858,
      days: [2, 3],
      notes: "Day 2: 45 km.",
      items: [
        { category: "ACCOMMODATION", title: "Hotel on the main square", start: [2, "16:00"], end: [3, "09:00"], cost: 140, status: "BOOKED", payment: "PAID" },
        { category: "ACTIVITY", title: "Ars Electronica Center", start: [2, "17:00"], cost: 30, status: "NOT_NEEDED" },
      ],
    },
    {
      name: "Grein",
      country: "Austria",
      countryCode: "AT",
      lat: 48.2269,
      lng: 14.855,
      days: [3, 4],
      notes: "Day 3: 58 km, the longest day.",
      items: [{ category: "ACCOMMODATION", title: "Guesthouse by the river", start: [3, "16:00"], end: [4, "09:00"], cost: 120, status: "BOOKED", payment: "PAY_ON_ARRIVAL" }],
    },
    {
      name: "Melk",
      country: "Austria",
      countryCode: "AT",
      lat: 48.2269,
      lng: 15.331,
      days: [4, 5],
      notes: "Day 4: 50 km.",
      items: [
        { category: "ACTIVITY", title: "Melk Abbey", start: [4, "16:00"], cost: 30, status: "NOT_NEEDED" },
        { category: "ACCOMMODATION", title: "Hotel below the abbey", start: [4, "17:00"], end: [5, "09:00"], cost: 130, status: "BOOKED", payment: "PAID" },
      ],
    },
    {
      name: "Dürnstein",
      region: "Wachau",
      country: "Austria",
      countryCode: "AT",
      lat: 48.3953,
      lng: 15.5203,
      days: [5, 6],
      notes: "Day 5: 30 km through the Wachau vineyards, a short day for the wine.",
      items: [
        { category: "FOOD", title: "Wine tasting at a Wachau winery", start: [5, "15:00"], cost: 40, status: "TO_BOOK" },
        { category: "ACTIVITY", title: "Climb to the castle ruins", start: [5, "18:00"], status: "NOT_NEEDED" },
        { category: "ACCOMMODATION", title: "Winery guesthouse", start: [5, "16:00"], end: [6, "09:00"], cost: 160, status: "BOOKED", payment: "PAID" },
      ],
    },
    {
      name: "Vienna",
      country: "Austria",
      countryCode: "AT",
      lat: 48.2082,
      lng: 16.3738,
      days: [6, 7],
      notes: "Day 6: 85 km, or ride to Tulln (45 km) and take the train in.",
      items: [
        { category: "ACCOMMODATION", title: "Hotel near the Naschmarkt", start: [6, "16:00"], end: [7, "11:00"], cost: 170, status: "BOOKED", payment: "PAID" },
        { category: "FOOD", title: "Schnitzel and a Heuriger evening", start: [6, "19:30"], cost: 70, status: "NOT_NEEDED" },
        { category: "FLIGHT", title: "Vienna → London Heathrow", provider: "Austrian Airlines", from: "VIE", to: "LHR", start: [7, "15:00"], end: [7, "16:40"], cost: 220, status: "TO_BOOK" },
      ],
    },
  ],
};

// ---------------------------------------------------------------------------
// 6. Beach: island hopping in the Cyclades
// ---------------------------------------------------------------------------
const cyclades: SeedTrip = {
  ownerEmail: owner,
  slugSuffix: "ex-cyclades",
  coverImageUrl: unsplash("photo-1779891425332-bdc55b2aeb71"),
  title: "Island hopping: Naxos, Paros and Milos",
  types: ["BEACH", "MULTI_CITY"],
  visibility: "PUBLIC",
  description:
    "Ten days in the Cyclades in June, before the August crowds: long sandy beaches on Naxos, the little harbour towns of Paros, and Milos's volcanic coves by boat. Ferries between the islands are short and cheap.",
  startDate: "2027-06-12",
  endDate: "2027-06-21",
  currency: "EUR",
  budget: 2800,
  travellers: 2,
  items: [insurance("Travel insurance (10 days, couple)", 45), { category: "GEAR", title: "Snorkel masks", status: "HAVE" }],
  stops: [
    {
      name: "Athens",
      country: "Greece",
      countryCode: "GR",
      lat: 37.9838,
      lng: 23.7275,
      days: [0, 1],
      items: [
        { category: "FLIGHT", title: "London Heathrow → Athens", provider: "Aegean Airlines", from: "LHR", to: "ATH", start: [0, "08:00"], end: [0, "14:00"], cost: 260, status: "BOOKED", payment: "PAID" },
        { category: "ACCOMMODATION", title: "Hotel in Plaka with an Acropolis view", start: [0, "15:30"], end: [1, "05:30"], cost: 160, status: "BOOKED", payment: "PAID" },
        { category: "FOOD", title: "Rooftop dinner in Plaka", start: [0, "20:00"], cost: 80, status: "NOT_NEEDED" },
      ],
    },
    {
      name: "Naxos",
      country: "Greece",
      countryCode: "GR",
      lat: 37.1036,
      lng: 25.3763,
      days: [1, 4],
      items: [
        { category: "TRANSPORT", title: "Ferry Piraeus → Naxos", provider: "Blue Star Ferries", from: "Piraeus", to: "Naxos", start: [1, "07:25"], end: [1, "13:15"], cost: 90, status: "BOOKED", payment: "PAID" },
        { category: "ACCOMMODATION", title: "Studios near Agios Prokopios beach (3 nights)", start: [1, "14:00"], end: [4, "10:00"], cost: 330, status: "BOOKED", payment: "PAY_ON_ARRIVAL" },
        { category: "ACTIVITY", title: "Sunset at the Portara", start: [1, "20:15"], status: "NOT_NEEDED" },
        { category: "TRANSPORT", title: "Car hire for a day of mountain villages", start: [2, "09:00"], cost: 55, status: "TO_BOOK", notes: "Halki, Filoti and Apiranthos." },
        { category: "ACTIVITY", title: "Beach day at Plaka", start: [3], status: "NOT_NEEDED" },
      ],
    },
    {
      name: "Paros",
      country: "Greece",
      countryCode: "GR",
      lat: 37.0855,
      lng: 25.15,
      days: [4, 6],
      items: [
        { category: "TRANSPORT", title: "Ferry Naxos → Paros", provider: "Blue Star Ferries", from: "Naxos", to: "Parikia", start: [4, "11:00"], end: [4, "11:45"], cost: 30, status: "TO_BOOK" },
        { category: "ACCOMMODATION", title: "Guesthouse in Naoussa (2 nights)", start: [4, "14:00"], end: [6, "10:00"], cost: 260, status: "BOOKED", payment: "PAID" },
        { category: "ACTIVITY", title: "Kolymbithres beach", start: [5, "11:00"], status: "NOT_NEEDED" },
        { category: "FOOD", title: "Seafood by Naoussa harbour", start: [5, "20:30"], cost: 90, status: "TO_BOOK" },
      ],
    },
    {
      name: "Milos",
      country: "Greece",
      countryCode: "GR",
      lat: 36.7473,
      lng: 24.4239,
      days: [6, 9],
      items: [
        { category: "TRANSPORT", title: "Fast ferry Paros → Milos", provider: "Seajets", from: "Parikia", to: "Adamas", start: [6, "13:00"], end: [6, "15:30"], cost: 150, status: "TO_BOOK" },
        { category: "ACCOMMODATION", title: "Cave house in Pollonia (3 nights)", start: [6, "16:00"], end: [9, "10:00"], cost: 540, status: "BOOKED", payment: "PAID" },
        { category: "ACTIVITY", title: "Sarakiniko at sunrise", start: [7, "06:15"], status: "NOT_NEEDED" },
        { category: "ACTIVITY", title: "Boat trip to Kleftiko", start: [8, "09:30"], cost: 160, status: "BOOKED", payment: "PAID", notes: "Lunch and snorkelling included." },
        { category: "FLIGHT", title: "Milos → Athens", provider: "Sky Express", from: "MLO", to: "ATH", start: [9, "09:00"], end: [9, "09:45"], cost: 180, status: "TO_BOOK" },
        { category: "FLIGHT", title: "Athens → London Heathrow", provider: "Aegean Airlines", from: "ATH", to: "LHR", start: [9, "14:30"], end: [9, "16:45"], status: "BOOKED", payment: "PAID", notes: "Return included in the outbound price." },
      ],
    },
  ],
};

// ---------------------------------------------------------------------------
// 7. Snow: northern lights in Tromsø
// ---------------------------------------------------------------------------
const tromso: SeedTrip = {
  ownerEmail: owner,
  slugSuffix: "ex-tromso",
  coverImageUrl: unsplash("photo-1531366936337-7c912a4589a7"),
  title: "Northern lights and huskies in Tromsø",
  types: ["SNOW"],
  visibility: "PUBLIC",
  description:
    "Five winter days 350 km inside the Arctic Circle. Three evenings out chasing the aurora gives a good chance of clear skies; days are for husky sledding, snowshoeing and the cable car over the city.",
  startDate: "2027-02-11",
  endDate: "2027-02-15",
  currency: "GBP",
  budget: 2400,
  travellers: 2,
  items: [
    insurance("Winter travel insurance", 40),
    { category: "GEAR", title: "Thermal base layers", status: "HAVE" },
    { category: "GEAR", title: "Ice grips for boots", cost: 20, status: "TO_BUY" },
  ],
  stops: [
    {
      name: "Tromsø",
      region: "Troms",
      country: "Norway",
      countryCode: "NO",
      lat: 69.6492,
      lng: 18.9553,
      days: [0, 4],
      notes: "Daylight is about 6 hours in mid-February. Tours lend thermal suits and boots.",
      items: [
        { category: "FLIGHT", title: "London Gatwick → Tromsø (via Oslo)", provider: "Norwegian", from: "LGW", to: "TOS", start: [0, "08:40"], end: [0, "15:30"], cost: 420, status: "BOOKED", payment: "PAID" },
        { category: "ACCOMMODATION", title: "Harbourside hotel (4 nights)", provider: "Booking.com", start: [0, "16:00"], end: [4, "11:00"], cost: 9800, currency: "NOK", status: "BOOKED", payment: "PAID" },
        { category: "ACTIVITY", title: "Northern lights chase by minibus", start: [0, "18:30"], cost: 3400, currency: "NOK", status: "BOOKED", payment: "PAID", notes: "They drive as far as Finland if that's where the clear sky is." },
        { category: "ACTIVITY", title: "Husky sledding (drive your own team)", start: [1, "09:00"], cost: 5200, currency: "NOK", status: "BOOKED", payment: "PAID" },
        { category: "ACTIVITY", title: "Arctic Cathedral and Fjellheisen cable car", start: [1, "15:00"], cost: 1000, currency: "NOK", status: "NOT_NEEDED" },
        { category: "ACTIVITY", title: "Snowshoe hike and Sami reindeer camp", start: [2, "10:00"], cost: 4200, currency: "NOK", status: "TO_BOOK" },
        { category: "ACTIVITY", title: "Second aurora chase", start: [2, "19:00"], cost: 3400, currency: "NOK", status: "TO_BOOK" },
        { category: "FOOD", title: "Arctic menu dinner (reindeer, king crab)", start: [3, "19:00"], cost: 2400, currency: "NOK", status: "TO_BOOK" },
        { category: "ACTIVITY", title: "Polaria aquarium", start: [3, "11:00"], cost: 380, currency: "NOK", status: "NOT_NEEDED" },
        { category: "FLIGHT", title: "Tromsø → London Gatwick (via Oslo)", provider: "Norwegian", from: "TOS", to: "LGW", start: [4, "12:30"], end: [4, "18:10"], status: "BOOKED", payment: "PAID", notes: "Return included in the outbound price." },
      ],
    },
  ],
};

// ---------------------------------------------------------------------------
// 8. Wildlife: Costa Rica's rainforests and coast
// ---------------------------------------------------------------------------
const costaRica: SeedTrip = {
  ownerEmail: owner,
  slugSuffix: "ex-costa-rica",
  coverImageUrl: unsplash("photo-1592593210599-492c25d93ef9"),
  title: "Sloths, volcanoes and cloud forest in Costa Rica",
  types: ["WILDLIFE"],
  visibility: "PUBLIC",
  description:
    "Twelve days in the dry season: Arenal volcano and hanging bridges, a night walk in the Monteverde cloud forest, then monkeys and sloths on the beaches of Manuel Antonio. Shared shuttles link each stop, and a guide with a telescope finds far more animals than you will alone.",
  startDate: "2027-02-20",
  endDate: "2027-03-04",
  currency: "USD",
  budget: 6000,
  travellers: 2,
  items: [
    insurance("Travel insurance (12 days, couple)", 90),
    { category: "GEAR", title: "Binoculars", status: "HAVE" },
    { category: "GEAR", title: "Insect repellent (DEET)", cost: 15, status: "TO_BUY" },
  ],
  stops: [
    {
      name: "San José",
      country: "Costa Rica",
      countryCode: "CR",
      lat: 9.9281,
      lng: -84.0907,
      days: [0, 1],
      items: [
        { category: "FLIGHT", title: "London Gatwick → San José", provider: "British Airways", from: "LGW", to: "SJO", start: [0, "11:25"], end: [0, "16:10"], cost: 1500, status: "BOOKED", payment: "PAID" },
        { category: "ACCOMMODATION", title: "Hotel near the airport", start: [0, "17:00"], end: [1, "08:00"], cost: 110, status: "BOOKED", payment: "PAID" },
      ],
    },
    {
      name: "La Fortuna",
      region: "Arenal",
      country: "Costa Rica",
      countryCode: "CR",
      lat: 10.471,
      lng: -84.645,
      days: [1, 4],
      items: [
        { category: "TRANSPORT", title: "Shared shuttle San José → La Fortuna", provider: "Interbus", from: "San José", to: "La Fortuna", start: [1, "08:00"], end: [1, "11:30"], cost: 110, status: "BOOKED", payment: "PAID" },
        { category: "ACCOMMODATION", title: "Lodge with volcano views (3 nights)", start: [1, "14:00"], end: [4, "08:00"], cost: 540, status: "BOOKED", payment: "PAID" },
        { category: "ACTIVITY", title: "Arenal hanging bridges with a guide", start: [2, "07:30"], cost: 150, status: "BOOKED", payment: "PAID" },
        { category: "ACTIVITY", title: "La Fortuna waterfall", start: [2, "13:00"], cost: 36, status: "NOT_NEEDED" },
        { category: "ACTIVITY", title: "Hot springs evening", start: [2, "18:00"], cost: 140, status: "TO_BOOK" },
        { category: "ACTIVITY", title: "Arenal Volcano National Park hike", start: [3, "08:00"], cost: 30, status: "NOT_NEEDED" },
      ],
    },
    {
      name: "Monteverde",
      country: "Costa Rica",
      countryCode: "CR",
      lat: 10.301,
      lng: -84.825,
      days: [4, 7],
      items: [
        { category: "TRANSPORT", title: "Jeep-boat-jeep across Lake Arenal", from: "La Fortuna", to: "Monteverde", start: [4, "08:00"], end: [4, "11:30"], cost: 70, status: "BOOKED", payment: "PAID" },
        { category: "ACCOMMODATION", title: "Cabins in the cloud forest (3 nights)", start: [4, "14:00"], end: [7, "08:00"], cost: 420, status: "BOOKED", payment: "PAY_ON_ARRIVAL" },
        { category: "ACTIVITY", title: "Guided night walk", start: [4, "17:30"], cost: 70, status: "BOOKED", payment: "PAID", notes: "Tarantulas, sleeping toucans, and with luck a sloth or a kinkajou." },
        { category: "ACTIVITY", title: "Monteverde Cloud Forest Reserve at dawn", start: [5, "07:00"], cost: 100, status: "TO_BOOK", notes: "Look out for the resplendent quetzal." },
        { category: "ACTIVITY", title: "Coffee and chocolate farm tour", start: [6, "09:00"], cost: 80, status: "TO_BOOK" },
      ],
    },
    {
      name: "Manuel Antonio",
      country: "Costa Rica",
      countryCode: "CR",
      lat: 9.392,
      lng: -84.137,
      days: [7, 11],
      items: [
        { category: "TRANSPORT", title: "Shared shuttle Monteverde → Manuel Antonio", provider: "Interbus", from: "Monteverde", to: "Manuel Antonio", start: [7, "08:00"], end: [7, "13:00"], cost: 120, status: "TO_BOOK" },
        { category: "ACCOMMODATION", title: "Hotel in the hills above the beach (4 nights)", start: [7, "15:00"], end: [11, "08:00"], cost: 880, status: "BOOKED", payment: "PAID" },
        { category: "ACTIVITY", title: "Manuel Antonio National Park with a naturalist guide", start: [8, "07:00"], cost: 130, status: "BOOKED", payment: "PAID", notes: "Closed on Tuesdays. Tickets are only sold online." },
        { category: "ACTIVITY", title: "Catamaran trip with dolphin watching", start: [9, "13:00"], cost: 180, status: "TO_BOOK" },
        { category: "ACTIVITY", title: "Beach day at Playa Biesanz", start: [10], status: "NOT_NEEDED" },
        { category: "TRANSPORT", title: "Shuttle to San José airport", from: "Manuel Antonio", to: "SJO", start: [11, "06:00"], end: [11, "10:00"], cost: 110, status: "TO_BOOK" },
        { category: "FLIGHT", title: "San José → London Gatwick", provider: "British Airways", from: "SJO", to: "LGW", start: [11, "18:05"], end: [12, "10:30"], status: "BOOKED", payment: "PAID", notes: "Return included in the outbound price." },
      ],
    },
  ],
};

// ---------------------------------------------------------------------------
// 9. Family: Copenhagen and LEGO in Billund
// ---------------------------------------------------------------------------
const denmark: SeedTrip = {
  ownerEmail: owner,
  slugSuffix: "ex-denmark-family",
  coverImageUrl: unsplash("photo-1513622470522-26c3c8a854bc"),
  title: "Copenhagen and Legoland with kids",
  types: ["FAMILY", "CITY_BREAK"],
  visibility: "PUBLIC",
  description:
    "Six days for two adults and two children (7 and 10): Tivoli, a canal boat and a science centre in Copenhagen, then the train across Denmark to LEGO House and Legoland in Billund. Fly in to Copenhagen and home from Billund so nobody has to go back.",
  startDate: "2027-08-02",
  endDate: "2027-08-07",
  currency: "GBP",
  budget: 3800,
  travellers: 4,
  items: [insurance("Family travel insurance", 55), { category: "GEAR", title: "Kids' rain jackets", status: "HAVE" }],
  stops: [
    {
      name: "Copenhagen",
      country: "Denmark",
      countryCode: "DK",
      lat: 55.6761,
      lng: 12.5683,
      days: [0, 3],
      items: [
        { category: "FLIGHT", title: "London Heathrow → Copenhagen", provider: "SAS", from: "LHR", to: "CPH", start: [0, "08:30"], end: [0, "11:25"], cost: 520, status: "BOOKED", payment: "PAID", notes: "One-way, 4 people." },
        { category: "ACCOMMODATION", title: "Family room near Tivoli (3 nights)", provider: "Booking.com", start: [0, "15:00"], end: [3, "10:00"], cost: 6900, currency: "DKK", status: "BOOKED", payment: "PAID" },
        { category: "ACTIVITY", title: "Tivoli Gardens with ride passes", start: [0, "15:30"], cost: 1700, currency: "DKK", status: "BOOKED", payment: "PAID", links: [info("https://www.tivoli.dk/en", "Tivoli")] },
        { category: "ACTIVITY", title: "Canal boat tour from Nyhavn", start: [1, "10:00"], cost: 400, currency: "DKK", status: "NOT_NEEDED" },
        { category: "ACTIVITY", title: "Round Tower and Rosenborg Castle gardens", start: [1, "13:00"], cost: 120, currency: "DKK", status: "NOT_NEEDED" },
        { category: "ACTIVITY", title: "Experimentarium science centre", start: [2, "10:00"], cost: 800, currency: "DKK", status: "TO_BOOK" },
        { category: "FOOD", title: "Street food at Reffen", start: [2, "18:00"], cost: 600, currency: "DKK", status: "NOT_NEEDED" },
      ],
    },
    {
      name: "Billund",
      country: "Denmark",
      countryCode: "DK",
      lat: 55.7308,
      lng: 9.1153,
      days: [3, 5],
      items: [
        { category: "TRANSPORT", title: "Train Copenhagen → Vejle, then bus to Billund", provider: "DSB", from: "København H", to: "Billund", start: [3, "10:00"], end: [3, "13:30"], cost: 1100, currency: "DKK", status: "TO_BOOK", notes: "Children under 12 travel free with an adult." },
        { category: "ACCOMMODATION", title: "Themed room at a hotel by the park (2 nights)", start: [3, "15:00"], end: [5, "10:00"], cost: 9500, currency: "DKK", status: "BOOKED", payment: "PAID" },
        { category: "ACTIVITY", title: "LEGO House", start: [3, "15:30"], cost: 1000, currency: "DKK", status: "BOOKED", payment: "PAID", links: [info("https://www.legohouse.com", "LEGO House")] },
        { category: "ACTIVITY", title: "Legoland Billund (full day)", start: [4], cost: 1900, currency: "DKK", status: "BOOKED", payment: "PAID", links: [info("https://www.legoland.dk", "Legoland")] },
        { category: "FLIGHT", title: "Billund → London Stansted", provider: "Ryanair", from: "BLL", to: "STN", start: [5, "12:00"], end: [5, "13:10"], cost: 320, status: "BOOKED", payment: "PAID", notes: "Two cabin bags and two checked bags added." },
      ],
    },
  ],
};

// ---------------------------------------------------------------------------
// 10. Backpacking: Peru, Lima to Arequipa
// ---------------------------------------------------------------------------
const peru: SeedTrip = {
  ownerEmail: owner,
  slugSuffix: "ex-peru",
  coverImageUrl: unsplash("photo-1587595431973-160d0d94add1"),
  title: "Backpacking Peru: Lima to Machu Picchu and Lake Titicaca",
  types: ["BACKPACKING"],
  visibility: "PUBLIC",
  description:
    "Two and a half weeks on a backpacker budget. Acclimatise in Cusco and the Sacred Valley before Machu Picchu, then take the bus south to Lake Titicaca and the Colca Canyon. Machu Picchu tickets sell out weeks ahead in May, so book those first.",
  startDate: "2027-05-01",
  endDate: "2027-05-19",
  currency: "USD",
  budget: 3200,
  travellers: 1,
  items: [
    insurance("Backpacker travel insurance (with altitude cover)", 110),
    { category: "GEAR", title: "Altitude tablets (ask a pharmacist)", status: "TO_BUY" },
    { category: "GEAR", title: "35 L backpack", status: "HAVE" },
    { category: "GEAR", title: "Down jacket for cold nights", status: "HAVE" },
  ],
  stops: [
    {
      name: "Lima",
      country: "Peru",
      countryCode: "PE",
      lat: -12.0464,
      lng: -77.0428,
      days: [0, 2],
      items: [
        { category: "FLIGHT", title: "London Heathrow → Lima (via Madrid)", provider: "Iberia", from: "LHR", to: "LIM", start: [0, "08:00"], end: [0, "17:30"], cost: 850, status: "BOOKED", payment: "PAID" },
        { category: "ACCOMMODATION", title: "Hostel in Miraflores (2 nights, private room)", provider: "Hostelworld", start: [0, "19:00"], end: [2, "05:00"], cost: 80, status: "BOOKED", payment: "PAID" },
        { category: "FOOD", title: "Ceviche lunch in Barranco", start: [1, "13:00"], cost: 60, currency: "PEN", status: "NOT_NEEDED" },
        { category: "ACTIVITY", title: "Free walking tour of the historic centre", start: [1, "10:00"], cost: 30, currency: "PEN", status: "NOT_NEEDED", notes: "Tip-based." },
      ],
    },
    {
      name: "Cusco",
      country: "Peru",
      countryCode: "PE",
      lat: -13.532,
      lng: -71.9675,
      days: [2, 6],
      notes: "3,400 m: take the first two days slowly, drink coca tea, no big hikes.",
      items: [
        { category: "FLIGHT", title: "Lima → Cusco", provider: "LATAM", from: "LIM", to: "CUZ", start: [2, "06:30"], end: [2, "07:50"], cost: 90, status: "BOOKED", payment: "PAID" },
        { category: "ACCOMMODATION", title: "Hostel in San Blas (4 nights)", provider: "Hostelworld", start: [2, "10:00"], end: [6, "08:00"], cost: 120, status: "BOOKED", payment: "PAID" },
        { category: "ACTIVITY", title: "Boleto turístico (16 sites, 10 days)", start: [3, "09:00"], cost: 130, currency: "PEN", status: "NOT_NEEDED", notes: "Covers Sacsayhuamán, Pisac and Moray." },
        { category: "ACTIVITY", title: "Rainbow Mountain day trip", start: [5, "04:00"], cost: 120, currency: "PEN", status: "TO_BOOK", notes: "5,000 m. Leave it until after a few days at altitude." },
        { category: "FOOD", title: "San Pedro market breakfast", start: [3, "08:00"], cost: 15, currency: "PEN", status: "NOT_NEEDED" },
      ],
    },
    {
      name: "Ollantaytambo",
      region: "Sacred Valley",
      country: "Peru",
      countryCode: "PE",
      lat: -13.2584,
      lng: -72.2643,
      days: [6, 8],
      items: [
        { category: "TRANSPORT", title: "Colectivo Cusco → Ollantaytambo via Pisac", from: "Cusco", to: "Ollantaytambo", start: [6, "08:30"], cost: 20, currency: "PEN", status: "NOT_NEEDED" },
        { category: "ACCOMMODATION", title: "Guesthouse by the ruins (2 nights)", start: [6, "13:00"], end: [8, "06:00"], cost: 70, status: "BOOKED", payment: "PAY_ON_ARRIVAL" },
        { category: "ACTIVITY", title: "Ollantaytambo fortress", start: [7, "07:00"], status: "NOT_NEEDED", notes: "Included in the boleto turístico." },
        { category: "ACTIVITY", title: "Maras salt pans and Moray terraces", start: [7, "11:00"], cost: 20, currency: "PEN", status: "NOT_NEEDED" },
      ],
    },
    {
      name: "Aguas Calientes",
      region: "Machu Picchu",
      country: "Peru",
      countryCode: "PE",
      lat: -13.1547,
      lng: -72.5254,
      days: [8, 9],
      items: [
        { category: "TRANSPORT", title: "Train Ollantaytambo → Aguas Calientes", provider: "PeruRail", from: "Ollantaytambo", to: "Aguas Calientes", start: [8, "07:05"], end: [8, "08:35"], cost: 75, status: "BOOKED", payment: "PAID" },
        { category: "ACTIVITY", title: "Machu Picchu entry (circuit 2, 7 am) and bus up", start: [9, "06:30"], cost: 85, status: "TO_BOOK", notes: "Book weeks ahead, and take your passport.", links: [info("https://www.machupicchu.gob.pe", "Official tickets")] },
        { category: "ACCOMMODATION", title: "Hostel in Aguas Calientes", start: [8, "14:00"], end: [9, "05:30"], cost: 40, status: "BOOKED", payment: "PAID" },
        { category: "TRANSPORT", title: "Train and bus back to Cusco", provider: "PeruRail", from: "Aguas Calientes", to: "Cusco", start: [9, "15:20"], end: [9, "20:00"], cost: 80, status: "BOOKED", payment: "PAID" },
      ],
    },
    {
      name: "Puno",
      region: "Lake Titicaca",
      country: "Peru",
      countryCode: "PE",
      lat: -15.8402,
      lng: -70.0219,
      days: [10, 13],
      items: [
        { category: "TRANSPORT", title: "Tourist bus Cusco → Puno with stops", from: "Cusco", to: "Puno", start: [10, "07:00"], end: [10, "17:00"], cost: 60, status: "TO_BOOK" },
        { category: "ACCOMMODATION", title: "Hotel in Puno (1 night)", start: [10, "17:30"], end: [11, "07:00"], cost: 35, status: "BOOKED", payment: "PAID" },
        { category: "ACTIVITY", title: "Uros floating islands and Amantaní homestay (2 days)", start: [11, "07:30"], end: [12, "16:00"], cost: 220, currency: "PEN", status: "TO_BOOK", notes: "Bring a small gift for the host family: fruit or school supplies." },
        { category: "ACCOMMODATION", title: "Hotel in Puno (1 night)", start: [12, "17:00"], end: [13, "07:00"], cost: 35, status: "TO_BOOK" },
      ],
    },
    {
      name: "Arequipa",
      country: "Peru",
      countryCode: "PE",
      lat: -16.409,
      lng: -71.5375,
      days: [13, 17],
      items: [
        { category: "TRANSPORT", title: "Bus Puno → Arequipa", provider: "Cruz del Sur", from: "Puno", to: "Arequipa", start: [13, "08:00"], end: [13, "14:00"], cost: 25, status: "TO_BOOK" },
        { category: "ACCOMMODATION", title: "Hostel near the Plaza de Armas (4 nights)", start: [13, "15:00"], end: [17, "05:00"], cost: 100, status: "BOOKED", payment: "PAID" },
        { category: "ACTIVITY", title: "Santa Catalina Monastery", start: [14, "10:00"], cost: 40, currency: "PEN", status: "NOT_NEEDED" },
        { category: "ACTIVITY", title: "Colca Canyon trek (2 days, condors at Cruz del Cóndor)", start: [15, "03:00"], end: [16, "17:00"], cost: 280, currency: "PEN", status: "TO_BOOK" },
        { category: "FLIGHT", title: "Arequipa → London (via Lima and Madrid)", provider: "LATAM and Iberia", from: "AQP", to: "LHR", start: [17, "06:00"], end: [18, "13:00"], cost: 900, status: "TO_BOOK" },
      ],
    },
  ],
};

export const EXAMPLE_TRIPS: SeedTrip[] = [lisbon, nc500, japan, dolomites, danube, cyclades, tromso, costaRica, denmark, peru];
