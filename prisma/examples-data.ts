// The live site's example trips: fifteen public trips by "Wayfold", covering
// each kind of trip, so Explore has something to show and the signs on the
// home page somewhere to point. Prices are realistic estimates, not quotes.
// The last five link to where you book each thing; those links were checked on
// 1 January 2027. Loaded by prisma/load-examples.ts.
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
/** Where to book it: the company's own site, never a paid link */
const book = (url: string, label: string): SeedLink => ({ kind: "BOOKING", url, label });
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

// ---------------------------------------------------------------------------
// 11. Road trip: New Zealand's South Island
// ---------------------------------------------------------------------------
const newZealand: SeedTrip = {
  ownerEmail: owner,
  slugSuffix: "ex-new-zealand",
  coverImageUrl: unsplash("photo-1591640040362-f55d95a6b2bc"),
  title: "New Zealand's South Island by car",
  types: ["ROAD_TRIP"],
  visibility: "PUBLIC",
  description:
    "Two weeks in late spring, from Christchurch to Queenstown: stars over Lake Tekapo, a boat among icebergs below Aoraki/Mount Cook, Roys Peak above Wānaka and a day on Milford Sound. Driving days are short, and you drop the car in Queenstown, so there's no doubling back.",
  startDate: "2027-11-13",
  endDate: "2027-11-27",
  currency: "NZD",
  budget: 15500,
  travellers: 2,
  items: [
    { category: "OTHER", title: "NZeTA travel authority and visitor levy", provider: "Immigration New Zealand", cost: 240, status: "TO_BOOK", notes: "British visitors need one before they fly. Apply at least three days ahead, and only on the official site, which this page links to.", links: [info("https://www.gov.uk/foreign-travel-advice/new-zealand/entry-requirements", "Entry rules for New Zealand")] },
    { category: "TRANSPORT", title: "Car hire, Christchurch to Queenstown (11 days)", provider: "Apex Car Rentals", from: "Christchurch Airport", to: "Queenstown Airport", start: [2, "11:30"], end: [13, "11:00"], cost: 1150, status: "TO_BOOK", notes: "Drive on the left. Ask about the one-way fee when you book.", links: [book("https://www.apexrentals.co.nz/", "Book at Apex")] },
    insurance("Travel insurance with excess cover for the car", 260),
  ],
  stops: [
    {
      name: "Christchurch",
      region: "Canterbury",
      country: "New Zealand",
      countryCode: "NZ",
      lat: -43.5321,
      lng: 172.6362,
      days: [2, 3],
      notes: "You lose a day to the clock on the way out: leave on Saturday, arrive on Monday.",
      items: [
        { category: "FLIGHT", title: "London → Christchurch, home from Queenstown", provider: "Singapore Airlines", from: "LHR", to: "CHC", start: [0, "20:30"], end: [2, "10:40"], cost: 6400, status: "TO_BOOK", notes: "Via Singapore. Search for a multi-city ticket: into Christchurch, home from Queenstown. Times are a guide.", links: [book("https://www.singaporeair.com/en_UK/gb/home", "Book at Singapore Airlines")] },
        { category: "ACTIVITY", title: "Tram, punt and gondola", provider: "Christchurch Attractions", start: [2, "14:00"], cost: 244, status: "TO_BOOK", notes: "One pass covers all three. The gondola is best late in the day, if you're still awake.", links: [book("https://www.christchurchattractions.nz/", "Book at Christchurch Attractions")] },
        { category: "ACCOMMODATION", title: "Eco Villa (1 night)", provider: "Eco Villa", start: [2, "15:00"], end: [3, "10:00"], cost: 210, status: "TO_BOOK", links: [book("https://www.ecovilla.co.nz/8rooms", "Book at Eco Villa")] },
        { category: "FOOD", title: "Early dinner at Riverside Market", start: [2, "18:00"], cost: 60, status: "NOT_NEEDED" },
      ],
    },
    {
      name: "Lake Tekapo",
      region: "Canterbury",
      country: "New Zealand",
      countryCode: "NZ",
      lat: -44.0047,
      lng: 170.4771,
      days: [3, 5],
      notes: "About three hours from Christchurch. Fill up with fuel and food in Geraldine or Fairlie.",
      items: [
        { category: "ACTIVITY", title: "Church of the Good Shepherd and the lakefront", start: [3, "14:30"], status: "NOT_NEEDED", notes: "Lupins usually flower along the shore from mid-November." },
        { category: "ACCOMMODATION", title: "Motel studio by the lake (2 nights)", provider: "Lakes Edge Holiday Park", start: [3, "15:00"], end: [5, "10:00"], cost: 480, status: "TO_BOOK", links: [book("https://lakesedgeholidaypark.co.nz/holiday-park-accommodation/motel-studio/", "Book at Lakes Edge")] },
        { category: "ACTIVITY", title: "Walk up Mount John for the view", start: [4, "09:30"], end: [4, "12:30"], status: "NOT_NEEDED", notes: "Three hours there and back, starting by Tekapo Springs." },
        { category: "ACTIVITY", title: "Hot pools at Tekapo Springs", provider: "Tekapo Springs", start: [4, "15:00"], cost: 84, status: "TO_BOOK", links: [book("https://tekaposprings.co.nz/bookings/", "Book at Tekapo Springs")] },
        { category: "ACTIVITY", title: "Stargazing at Mount John Observatory", provider: "Dark Sky Project", start: [4, "22:00"], cost: 478, status: "TO_BOOK", notes: "It gets dark late in November, so expect a late start. Wrap up warm.", links: [book("https://www.darkskyproject.co.nz/experiences/the-summit-experience/", "Book at Dark Sky Project")] },
      ],
    },
    {
      name: "Aoraki/Mount Cook",
      region: "Canterbury",
      country: "New Zealand",
      countryCode: "NZ",
      lat: -43.7361,
      lng: 170.0963,
      days: [5, 7],
      notes: "There's no supermarket in the village: shop in Twizel on the way.",
      items: [
        { category: "ACTIVITY", title: "Drive beside Lake Pukaki, stopping at the viewpoints", start: [5, "10:30"], status: "NOT_NEEDED" },
        { category: "ACCOMMODATION", title: "Studio at Aoraki Court (2 nights)", provider: "Aoraki Court", start: [5, "14:00"], end: [7, "10:00"], cost: 820, status: "TO_BOOK", notes: "Beds in the village sell out months ahead. Book this first.", links: [book("https://aorakicourt.co.nz/booking/", "Book at Aoraki Court"), info("https://www.hermitage.co.nz/stay/mt-cook-lodge", "Cheaper: Mt Cook Lodge")] },
        { category: "ACTIVITY", title: "Boat among the icebergs on Tasman Lake", provider: "Glacier Explorers", start: [5, "15:00"], cost: 460, status: "TO_BOOK", notes: "Booked by phone or email: the page has both.", links: [book("https://www.hermitage.co.nz/experience/glacier-explorers", "Book with Glacier Explorers")] },
        { category: "ACTIVITY", title: "Hooker Valley Track", start: [6, "08:30"], end: [6, "12:30"], status: "NOT_NEEDED", notes: "Free, 10 km there and back, mostly flat, ending at a glacier lake. Check for alerts before you set off.", links: [info("https://www.doc.govt.nz/parks-and-recreation/places-to-go/canterbury/places/aoraki-mount-cook-national-park/things-to-do/tracks/hooker-valley-track/", "Hooker Valley Track")] },
        { category: "ACTIVITY", title: "Kea Point at sunset", start: [6, "19:00"], status: "NOT_NEEDED" },
      ],
    },
    {
      name: "Wānaka",
      region: "Otago",
      country: "New Zealand",
      countryCode: "NZ",
      lat: -44.7032,
      lng: 169.1321,
      days: [7, 9],
      items: [
        { category: "ACTIVITY", title: "Drive over the Lindis Pass", start: [7, "10:00"], end: [7, "13:00"], status: "NOT_NEEDED", notes: "Stop at the Clay Cliffs near Omarama if it's dry." },
        { category: "ACCOMMODATION", title: "Edgewater Hotel (2 nights)", provider: "Edgewater", start: [7, "14:00"], end: [9, "10:00"], cost: 620, status: "TO_BOOK", links: [book("https://www.edgewater.co.nz/wanaka-accommodation", "Book at Edgewater")] },
        { category: "ACTIVITY", title: "Lakeside walk to That Wānaka Tree", start: [7, "17:00"], status: "NOT_NEEDED" },
        { category: "ACTIVITY", title: "Roys Peak", start: [8, "07:00"], end: [8, "13:00"], status: "NOT_NEEDED", notes: "Free, 16 km and steep all the way. It closes for lambing from 1 October to 10 November, so it's open again by now.", links: [info("https://www.doc.govt.nz/parks-and-recreation/places-to-go/otago/places/wanaka-area/things-to-do/roys-peak-track/", "Roys Peak Track")] },
        { category: "FOOD", title: "Dinner by the lake", start: [8, "19:00"], cost: 110, status: "TO_BOOK" },
      ],
    },
    {
      name: "Te Anau",
      region: "Southland",
      country: "New Zealand",
      countryCode: "NZ",
      lat: -45.4145,
      lng: 167.718,
      days: [9, 11],
      notes: "Fill the tank here: fuel is scarce on the road to Milford Sound.",
      items: [
        { category: "ACTIVITY", title: "Drive over the Crown Range to Te Anau", start: [9, "09:30"], end: [9, "14:00"], status: "NOT_NEEDED", notes: "Have lunch in Arrowtown." },
        { category: "ACCOMMODATION", title: "Distinction Te Anau Hotel (2 nights)", provider: "Distinction Hotels", start: [9, "14:00"], end: [11, "10:00"], cost: 510, status: "TO_BOOK", links: [book("https://www.distinctionhotelsteanau.co.nz/", "Book at Distinction Te Anau")] },
        { category: "ACTIVITY", title: "Te Anau glowworm caves", provider: "RealNZ", start: [9, "16:30"], cost: 308, status: "TO_BOOK", links: [book("https://www.realnz.com/en/experiences/glowworm-caves/te-anau-glowworm-caves/", "Book at RealNZ")] },
        { category: "ACTIVITY", title: "Drive to Milford Sound, stopping at Mirror Lakes", start: [10, "07:30"], end: [10, "10:30"], status: "NOT_NEEDED", notes: "Allow two and a half hours with stops, and check the road is open before you leave." },
        { category: "ACTIVITY", title: "Milford Sound cruise", provider: "RealNZ", start: [10, "11:30"], end: [10, "13:30"], cost: 398, status: "TO_BOOK", links: [book("https://www.realnz.com/en/experiences/day-cruises/milford-sound-signature-cruise/", "Book at RealNZ")] },
      ],
    },
    {
      name: "Queenstown",
      region: "Otago",
      country: "New Zealand",
      countryCode: "NZ",
      lat: -45.0312,
      lng: 168.6626,
      days: [11, 13],
      items: [
        { category: "ACTIVITY", title: "Morning on the Kepler Track", start: [11, "08:30"], end: [11, "11:00"], status: "NOT_NEEDED", notes: "Walk the flat forest section from the control gates before you leave Te Anau.", links: [info("https://www.doc.govt.nz/parks-and-recreation/places-to-go/fiordland/places/fiordland-national-park/things-to-do/tracks/kepler-track/", "Kepler Track")] },
        { category: "ACCOMMODATION", title: "Sherwood Queenstown (2 nights)", provider: "Sherwood", start: [11, "15:00"], end: [13, "10:00"], cost: 480, status: "TO_BOOK", links: [book("https://www.sherwoodqueenstown.nz/accommodation/", "Book at Sherwood")] },
        { category: "ACTIVITY", title: "Gondola and three luge rides", provider: "Skyline Queenstown", start: [11, "17:00"], cost: 198, status: "TO_BOOK", links: [book("https://queenstown.skyline.co.nz/book-now/", "Book at Skyline")] },
        { category: "ACTIVITY", title: "Shotover Jet", provider: "Shotover Jet", start: [12, "10:00"], cost: 398, status: "TO_BOOK", links: [book("https://www.shotoverjet.com/prices/individual/", "Book at Shotover Jet")] },
        { category: "ACTIVITY", title: "Lake cruise on the TSS Earnslaw steamship", provider: "RealNZ", start: [12, "15:00"], cost: 258, status: "TO_BOOK", links: [book("https://www.realnz.com/en/experiences/day-cruises/tss-earnslaw-lake-cruises/", "Book at RealNZ")] },
        { category: "FLIGHT", title: "Queenstown → London", provider: "Singapore Airlines", from: "ZQN", to: "LHR", start: [13, "13:00"], end: [14, "06:00"], status: "TO_BOOK", notes: "Part of the multi-city ticket. Times are a guide.", links: [book("https://www.singaporeair.com/en_UK/gb/home", "Book at Singapore Airlines")] },
      ],
    },
  ],
};

// ---------------------------------------------------------------------------
// 12. Wildlife: Cape Town, the Garden Route and Kruger
// ---------------------------------------------------------------------------
const southAfrica: SeedTrip = {
  ownerEmail: owner,
  slugSuffix: "ex-south-africa",
  coverImageUrl: unsplash("photo-1594916105020-b28f829993b7"),
  title: "Cape Town, the Garden Route and Kruger",
  types: ["WILDLIFE", "ROAD_TRIP"],
  visibility: "PUBLIC",
  description:
    "South Africa in September: whales off Hermanus, spring flowers in Cape Town, and Kruger in the dry season, when animals gather at the water. Drive the coast, fly north, then drive yourself around Kruger and sleep inside the park.",
  startDate: "2027-09-04",
  endDate: "2027-09-19",
  currency: "ZAR",
  budget: 115000,
  travellers: 2,
  items: [
    { category: "OTHER", title: "Ask a pharmacist or nurse about malaria tablets", start: [0], status: "NOT_NEEDED", notes: "Kruger is a malaria area. Ask at least a month before you go." },
    insurance("Travel insurance", 2400),
  ],
  stops: [
    {
      name: "Cape Town",
      region: "Western Cape",
      country: "South Africa",
      countryCode: "ZA",
      lat: -33.9249,
      lng: 18.4241,
      days: [1, 5],
      notes: "Use Uber after dark rather than walking, and keep a clear day spare for Table Mountain: wind often closes the cable car.",
      items: [
        { category: "FLIGHT", title: "London → Cape Town, home from Kruger", provider: "British Airways", from: "LHR", to: "CPT", start: [0, "21:00"], end: [1, "09:30"], cost: 1700, currency: "GBP", status: "TO_BOOK", notes: "Search for a multi-city ticket: into Cape Town, home from Kruger Mpumalanga (MQP) via Johannesburg. Times are a guide.", links: [book("https://www.britishairways.com/", "Book at British Airways")] },
        { category: "ACCOMMODATION", title: "The Cape Milner (4 nights)", provider: "The Cape Milner", start: [1, "14:00"], end: [5, "10:00"], cost: 9600, status: "TO_BOOK", links: [book("https://capemilner.com/accommodation/", "Book at The Cape Milner")] },
        { category: "ACTIVITY", title: "Kirstenbosch gardens in spring flower", start: [1, "15:00"], cost: 500, status: "NOT_NEEDED", links: [info("https://www.sanbi.org/gardens/kirstenbosch/", "Kirstenbosch")] },
        { category: "ACTIVITY", title: "Table Mountain by cable car", provider: "Table Mountain Aerial Cableway", start: [2, "08:30"], cost: 950, status: "TO_BOOK", notes: "Go on the first clear morning.", links: [book("https://www.tablemountain.net/plan-your-visit/ticket-prices", "Book at Table Mountain")] },
        { category: "ACTIVITY", title: "Bo-Kaap and the V&A Waterfront", start: [2, "14:00"], status: "NOT_NEEDED" },
        { category: "ACTIVITY", title: "Robben Island tour", provider: "Robben Island Museum", start: [3, "09:00"], end: [3, "13:00"], cost: 1200, status: "TO_BOOK", notes: "Sells out days ahead. Boats are cancelled in rough seas, so go early in your stay.", links: [book("https://www.robben-island.org.za/", "Book at Robben Island Museum")] },
        { category: "ACTIVITY", title: "Sunset on Signal Hill", start: [3, "17:30"], status: "NOT_NEEDED" },
        { category: "TRANSPORT", title: "Car hire, Cape Town to Gqeberha (6 days)", provider: "First Car Rental", from: "Cape Town", to: "Gqeberha Airport", start: [4, "08:30"], end: [9, "12:00"], cost: 4800, status: "TO_BOOK", notes: "Includes an estimate for the one-way fee.", links: [book("https://www.firstcarrental.co.za/", "Book at First Car Rental")] },
        { category: "ACTIVITY", title: "Penguins at Boulders Beach", start: [4, "10:00"], cost: 480, status: "NOT_NEEDED", notes: "Cards only, no cash.", links: [info("https://www.sanparks.org/parks/table-mountain/what-to-do/attractions/boulders-penguin-colony", "Boulders penguin colony")] },
        { category: "ACTIVITY", title: "Cape Point and the Cape of Good Hope", start: [4, "12:30"], cost: 1150, status: "NOT_NEEDED", notes: "Gate fee plus the funicular. Drive back over Chapman's Peak (a toll road).", links: [info("https://capepoint.co.za/", "Cape Point")] },
      ],
    },
    {
      name: "Hermanus",
      region: "Western Cape",
      country: "South Africa",
      countryCode: "ZA",
      lat: -34.4187,
      lng: 19.2345,
      days: [5, 6],
      items: [
        { category: "ACTIVITY", title: "Coast road from Gordon's Bay to Hermanus", start: [5, "09:30"], end: [5, "12:30"], status: "NOT_NEEDED" },
        { category: "ACTIVITY", title: "Whale-watching boat trip", provider: "Southern Right Charters", start: [5, "13:30"], end: [5, "15:30"], cost: 2400, status: "TO_BOOK", notes: "September is peak season for southern right whales. Trips depend on the sea.", links: [book("https://secure.activitybridge.com/book?action=book&activityid=372", "Book at Southern Right Charters"), info("https://www.southernrightcharters.co.za/", "About the trip")] },
        { category: "ACCOMMODATION", title: "Harbour House Hotel (1 night)", provider: "Harbour House", start: [5, "16:00"], end: [6, "09:00"], cost: 3900, status: "TO_BOOK", links: [book("https://harbourhousehotel.co.za/rooms/", "Book at Harbour House")] },
        { category: "ACTIVITY", title: "Whales from the cliff path", start: [5, "17:00"], status: "NOT_NEEDED", notes: "Free, and often as good as the boat." },
      ],
    },
    {
      name: "Wilderness",
      region: "Western Cape",
      country: "South Africa",
      countryCode: "ZA",
      lat: -33.9936,
      lng: 22.5772,
      days: [6, 8],
      items: [
        { category: "ACTIVITY", title: "Drive to Wilderness, with lunch in Swellendam", start: [6, "09:00"], end: [6, "15:00"], status: "NOT_NEEDED" },
        { category: "ACCOMMODATION", title: "ANEW Hotel Wilderness (2 nights)", provider: "ANEW Hotels", start: [6, "15:00"], end: [8, "07:30"], cost: 4600, status: "TO_BOOK", links: [book("https://anewhotels.com/hotels/wilderness/", "Book at ANEW Hotels")] },
        { category: "ACTIVITY", title: "Canoe up the Touws River and walk to the waterfall", provider: "Eden Adventures", start: [7, "09:00"], end: [7, "13:00"], cost: 800, status: "TO_BOOK", links: [book("https://eden.co.za/make-a-reservation/", "Book at Eden Adventures")] },
        { category: "ACTIVITY", title: "Map of Africa viewpoint and the beach", start: [7, "15:30"], status: "NOT_NEEDED" },
      ],
    },
    {
      name: "Storms River Mouth",
      region: "Eastern Cape",
      country: "South Africa",
      countryCode: "ZA",
      lat: -34.0215,
      lng: 23.8969,
      days: [8, 9],
      items: [
        { category: "ACTIVITY", title: "Robberg Nature Reserve loop", provider: "CapeNature", start: [8, "09:00"], end: [8, "11:30"], cost: 160, status: "TO_BOOK", notes: "Seals below the path, and sometimes whales. Take the shorter loop to The Gap if you're running late.", links: [book("https://booking.capenature.co.za/booking/Robberg", "Book at CapeNature")] },
        { category: "ACTIVITY", title: "Kayak and lilo up the Storms River gorge", provider: "Untouched Adventures", start: [8, "14:00"], cost: 2100, status: "TO_BOOK", notes: "Ask for an afternoon slot. It depends on the sea.", links: [book("https://www.untouchedadventures.com/adventure-activities/kayak-lilo-up-the-storms-river-gorge-in-tsitsikamma/", "Book at Untouched Adventures")] },
        { category: "ACCOMMODATION", title: "Cabin above the surf (1 night)", provider: "SANParks", start: [8, "14:00"], end: [9, "09:45"], cost: 2000, status: "TO_BOOK", notes: "You pay the park's daily conservation fee as well.", links: [book("https://www.sanparks.org/parks/garden-route/camps/storms-river-mouth", "Book at SANParks")] },
        { category: "ACTIVITY", title: "Suspension bridge before breakfast", start: [9, "07:30"], status: "NOT_NEEDED" },
      ],
    },
    {
      name: "Hazyview",
      region: "Mpumalanga",
      country: "South Africa",
      countryCode: "ZA",
      lat: -25.0436,
      lng: 31.1278,
      days: [9, 10],
      notes: "Kruger's gates close at 18:00 in September, so sleep outside the park tonight and go in early tomorrow.",
      items: [
        { category: "FLIGHT", title: "Gqeberha → Kruger Mpumalanga", provider: "Airlink", from: "PLZ", to: "MQP", start: [9, "13:55"], end: [9, "15:35"], cost: 7000, status: "TO_BOOK", notes: "Only flies on Mondays, Wednesdays and Fridays: this is a Monday. Check the day if you move your dates.", links: [book("https://www.flyairlink.com/", "Book at Airlink")] },
        { category: "TRANSPORT", title: "Car hire from the airport (6 days)", provider: "Avis", from: "Kruger Mpumalanga Airport", to: "Kruger Mpumalanga Airport", start: [9, "16:00"], end: [14, "11:00"], cost: 3600, status: "TO_BOOK", notes: "Get something high, for the view over the grass.", links: [book("https://www.avis.co.za/", "Book at Avis")] },
        { category: "ACCOMMODATION", title: "Rissington Inn (1 night)", provider: "Rissington Inn", start: [9, "17:30"], end: [10, "06:00"], cost: 3000, status: "TO_BOOK", links: [book("https://nightsbridge.co.za/bridge/book?bbid=14406", "Book at Rissington Inn"), info("https://www.rissington.co.za/collections/accommodation/", "The rooms")] },
      ],
    },
    {
      name: "Skukuza",
      region: "Kruger National Park",
      country: "South Africa",
      countryCode: "ZA",
      lat: -24.9948,
      lng: 31.5969,
      days: [10, 12],
      notes: "Stay in the car except at camps and marked picnic spots, and be back before the gates close.",
      items: [
        { category: "OTHER", title: "Kruger conservation fees (5 days)", provider: "SANParks", start: [10, "06:00"], cost: 6920, status: "NOT_NEEDED", notes: "R692 per adult per day until 31 October 2027. SANParks works out the exact total for your stay.", links: [info("https://www.sanparks.org/parks/kruger", "Kruger National Park")] },
        { category: "ACTIVITY", title: "Drive in by Phabeni Gate to Skukuza", start: [10, "06:30"], end: [10, "12:00"], status: "NOT_NEEDED", notes: "Be at the gate when it opens." },
        { category: "ACCOMMODATION", title: "Bungalow at Skukuza (2 nights)", provider: "SANParks", start: [10, "14:00"], end: [12, "10:00"], cost: 3900, status: "TO_BOOK", notes: "Opens for booking about 11 months ahead and sells out.", links: [book("https://www.sanparks.org/parks/kruger/camps/main-rest-camps/skukuza", "Book at SANParks")] },
        { category: "ACTIVITY", title: "Guided morning walk", provider: "SANParks", start: [11, "05:00"], end: [11, "09:00"], cost: 1800, status: "TO_BOOK", notes: "On foot with two armed rangers. Over-12s only.", links: [book("https://www.sanparks.org/parks/kruger/what-to-do/activities/guided-walks", "Book at SANParks")] },
        { category: "ACTIVITY", title: "Lake Panic bird hide", start: [11, "15:00"], status: "NOT_NEEDED" },
      ],
    },
    {
      name: "Lower Sabie",
      region: "Kruger National Park",
      country: "South Africa",
      countryCode: "ZA",
      lat: -25.1198,
      lng: 31.9156,
      days: [12, 14],
      items: [
        { category: "ACTIVITY", title: "Drive the Sabie River road, stopping at Sunset Dam", start: [12, "08:00"], end: [12, "13:00"], status: "NOT_NEEDED", notes: "One of the best roads in the park for lions and leopards." },
        { category: "ACCOMMODATION", title: "Safari tent at Lower Sabie (2 nights)", provider: "SANParks", start: [12, "14:00"], end: [14, "08:00"], cost: 4100, status: "TO_BOOK", links: [book("https://www.sanparks.org/parks/kruger/camps/main-rest-camps/lower-sabie", "Book at SANParks")] },
        { category: "ACTIVITY", title: "Early drive towards Crocodile Bridge", start: [13, "06:00"], end: [13, "11:00"], status: "NOT_NEEDED" },
        { category: "ACTIVITY", title: "Sunset drive with a ranger", provider: "SANParks", start: [13, "16:30"], end: [13, "19:30"], cost: 1500, status: "TO_BOOK", notes: "The only way to be out after the gates close.", links: [book("https://www.sanparks.org/parks/kruger/what-to-do/activities/game-drives", "Book at SANParks")] },
        { category: "FLIGHT", title: "Kruger Mpumalanga → London (via Johannesburg)", provider: "British Airways and Airlink", from: "MQP", to: "LHR", start: [14, "13:00"], end: [15, "06:00"], status: "TO_BOOK", notes: "Part of the multi-city ticket. Allow two and a half hours to drive to the airport. Times are a guide.", links: [book("https://www.britishairways.com/", "Book at British Airways")] },
      ],
    },
  ],
};

// ---------------------------------------------------------------------------
// 13. Rail: Vietnam from Hanoi to Saigon
// ---------------------------------------------------------------------------
const vietnam: SeedTrip = {
  ownerEmail: owner,
  slugSuffix: "ex-vietnam",
  coverImageUrl: unsplash("photo-1701397955118-79059690ef50"),
  title: "Vietnam from Hanoi to Saigon",
  types: ["MULTI_CITY", "RAIL"],
  visibility: "PUBLIC",
  description:
    "Two weeks from north to south in spring: a night among the limestone islands of Bai Tu Long Bay, rowing boats at Ninh Binh, a sleeper train to Hue and the coast railway over the Hai Van Pass, then lantern-lit Hoi An and a last couple of days in Saigon.",
  startDate: "2027-03-27",
  endDate: "2027-04-10",
  currency: "GBP",
  budget: 4300,
  travellers: 2,
  items: [
    { category: "OTHER", title: "Check the entry rules", status: "NOT_NEEDED", notes: "British visitors can stay 45 days without a visa. Others may need an e-visa.", links: [info("https://www.gov.uk/foreign-travel-advice/vietnam/entry-requirements", "Entry rules for Vietnam")] },
    insurance("Travel insurance", 90),
  ],
  stops: [
    {
      name: "Hanoi",
      country: "Vietnam",
      countryCode: "VN",
      lat: 21.0285,
      lng: 105.8542,
      days: [1, 3],
      items: [
        { category: "FLIGHT", title: "London → Hanoi, home from Saigon", provider: "Vietnam Airlines", from: "LHR", to: "HAN", start: [0, "11:00"], end: [1, "05:30"], cost: 1500, status: "TO_BOOK", notes: "Direct on the way out. Search for a multi-city ticket: into Hanoi, home from Ho Chi Minh City. Times are a guide.", links: [book("https://www.vietnamairlines.com/en-gb/flights-from-london-to-hanoi", "Book at Vietnam Airlines")] },
        { category: "ACCOMMODATION", title: "La Siesta Classic Ma May (2 nights)", provider: "La Siesta Hotels", start: [1, "14:00"], end: [3, "08:00"], cost: 170, currency: "USD", status: "TO_BOOK", notes: "Ask to leave your bags when you land.", address: "Ma May, Old Quarter, Hanoi", links: [book("https://book-directonline.com/properties/lasiestaclassicmamaydirect", "Book at La Siesta")] },
        { category: "ACTIVITY", title: "Hoan Kiem Lake and the Old Quarter", start: [1, "09:00"], status: "NOT_NEEDED", notes: "The streets round the lake are closed to traffic at weekends." },
        { category: "FOOD", title: "Street food tour on foot", provider: "Hanoi Street Food Tours", start: [1, "17:30"], cost: 40, currency: "USD", status: "TO_BOOK", links: [book("https://www.hanoistreetfoodtours.com/", "Book at Hanoi Street Food Tours")] },
        { category: "ACTIVITY", title: "Temple of Literature", start: [2, "09:00"], cost: 140000, currency: "VND", status: "NOT_NEEDED", links: [info("https://vanmieu.gov.vn/en", "Temple of Literature")] },
        { category: "ACTIVITY", title: "Hoa Lo Prison museum", start: [2, "13:30"], cost: 100000, currency: "VND", status: "NOT_NEEDED", links: [info("https://hoalo.vn/", "Hoa Lo")] },
      ],
    },
    {
      name: "Bai Tu Long Bay",
      region: "Quang Ninh",
      country: "Vietnam",
      countryCode: "VN",
      lat: 20.9,
      lng: 107.25,
      days: [3, 4],
      notes: "Next to Ha Long Bay, with the same scenery and fewer boats.",
      items: [
        { category: "ACTIVITY", title: "Overnight cruise with kayaking (2 days)", provider: "Indochina Junk", start: [3, "08:00"], end: [4, "12:00"], cost: 380, currency: "USD", status: "TO_BOOK", notes: "Cabin and meals included. Ask them to collect you in Hanoi and drop you in Ninh Binh. Boats stay in port in bad weather.", links: [book("https://www.indochina-junk.com/red-dragon-cruise-bai-tu-long-bay-2-day-1-night-cruise/", "Book at Indochina Junk")] },
      ],
    },
    {
      name: "Ninh Binh",
      region: "Tam Coc",
      country: "Vietnam",
      countryCode: "VN",
      lat: 20.2167,
      lng: 105.9372,
      days: [4, 6],
      items: [
        { category: "TRANSPORT", title: "Transfer from the harbour to Tam Coc", from: "Ha Long", to: "Tam Coc", start: [4, "12:30"], end: [4, "16:00"], cost: 30, currency: "USD", status: "TO_BOOK", notes: "Arrange it with the cruise or your hotel." },
        { category: "ACCOMMODATION", title: "Tam Coc Garden (2 nights)", provider: "Tam Coc Garden", start: [4, "16:00"], end: [6, "12:00"], cost: 240, currency: "USD", status: "TO_BOOK", links: [book("https://www.tamcocgarden.com/stay/", "Book at Tam Coc Garden")] },
        { category: "ACTIVITY", title: "Rowing boat through the Trang An caves", start: [5, "08:00"], end: [5, "11:00"], cost: 500000, currency: "VND", status: "NOT_NEEDED", notes: "Buy tickets at the boat station. Be there by 8 to beat the day trips from Hanoi.", links: [info("https://trangandanhthang.vn/", "Trang An")] },
        { category: "ACTIVITY", title: "Climb Mua Cave for sunset", start: [5, "16:00"], cost: 200000, currency: "VND", status: "NOT_NEEDED", notes: "About 500 steps." },
        { category: "ACTIVITY", title: "Cycle to Bich Dong Pagoda and Hoa Lu", start: [6, "09:00"], end: [6, "14:00"], status: "NOT_NEEDED", notes: "The hotel lends bikes and will keep your bags until the train." },
      ],
    },
    {
      name: "Hue",
      country: "Vietnam",
      countryCode: "VN",
      lat: 16.4637,
      lng: 107.5909,
      days: [7, 9],
      items: [
        { category: "TRANSPORT", title: "Sleeper train Ninh Binh → Hue", provider: "Vietnam Railways", from: "Ninh Binh", to: "Hue", start: [6, "22:00"], end: [7, "09:30"], cost: 1900000, currency: "VND", status: "TO_BOOK", notes: "Two berths in a four-bed cabin. Tickets usually open one to two months ahead: check the time then. The site has an English version.", links: [book("https://dsvn.vn/", "Book at Vietnam Railways")] },
        { category: "ACCOMMODATION", title: "Moonlight Hotel Hue (2 nights)", provider: "Moonlight Hotel", start: [7, "14:00"], end: [9, "06:15"], cost: 120, currency: "USD", status: "TO_BOOK", links: [book("https://www.moonlighthue.com/rooms-suites/", "Book at Moonlight Hotel")] },
        { category: "ACTIVITY", title: "Imperial City", start: [7, "14:30"], cost: 400000, currency: "VND", status: "TO_BOOK", links: [book("https://eticket.hueworldheritage.org.vn/", "Buy tickets from the Hue monuments centre")] },
        { category: "ACTIVITY", title: "Thien Mu Pagoda and the royal tombs", start: [8, "08:30"], end: [8, "15:00"], cost: 600000, currency: "VND", status: "TO_BOOK", notes: "Khai Dinh and Minh Mang are the two to see. Hire a car and driver for the day through the hotel.", links: [book("https://eticket.hueworldheritage.org.vn/", "Buy tickets from the Hue monuments centre")] },
        { category: "FOOD", title: "Bun bo Hue for dinner", start: [8, "18:30"], cost: 150000, currency: "VND", status: "NOT_NEEDED" },
      ],
    },
    {
      name: "Hoi An",
      region: "Quang Nam",
      country: "Vietnam",
      countryCode: "VN",
      lat: 15.8801,
      lng: 108.338,
      days: [9, 12],
      items: [
        { category: "TRANSPORT", title: "Heritage train Hue → Da Nang", provider: "Vietnam Railways", from: "Hue", to: "Da Nang", start: [9, "07:05"], end: [9, "10:10"], cost: 560000, currency: "VND", status: "TO_BOOK", notes: "Train HĐ1, along the cliffs of the Hai Van Pass. Sit on the left for the sea.", links: [book("https://dsvn.vn/", "Book at Vietnam Railways")] },
        { category: "TRANSPORT", title: "Taxi Da Nang → Hoi An", from: "Da Nang station", to: "Hoi An", start: [9, "10:20"], end: [9, "11:10"], cost: 350000, currency: "VND", status: "NOT_NEEDED" },
        { category: "ACCOMMODATION", title: "La Siesta Hoi An (3 nights)", provider: "La Siesta Hotels", start: [9, "14:00"], end: [12, "10:00"], cost: 330, currency: "USD", status: "TO_BOOK", links: [book("https://book-directonline.com/properties/lasiestahoianresort&spadirect", "Book at La Siesta"), info("https://hoianchic.com/accommodation.html", "Quieter, in the rice fields: Hoi An Chic")] },
        { category: "ACTIVITY", title: "Ancient town by lantern light", start: [9, "17:30"], cost: 240000, currency: "VND", status: "NOT_NEEDED", notes: "One ticket covers five of the old houses and halls.", links: [info("https://www.hoianworldheritage.org.vn/", "Hoi An ancient town")] },
        { category: "ACTIVITY", title: "Market, boat trip and cooking class", provider: "Red Bridge Cooking School", start: [10, "08:15"], end: [10, "13:00"], cost: 70, currency: "USD", status: "TO_BOOK", links: [book("https://redbridge.visithoian.com/", "Book at Red Bridge")] },
        { category: "ACTIVITY", title: "My Son temples at opening time", start: [11, "06:00"], end: [11, "11:00"], cost: 300000, currency: "VND", status: "NOT_NEEDED", notes: "Plus about 600,000 VND for a car there and back. Go early: there's little shade.", links: [info("https://disanvanhoamyson.vn/", "My Son")] },
        { category: "ACTIVITY", title: "Afternoon at An Bang Beach", start: [11, "15:00"], status: "NOT_NEEDED" },
      ],
    },
    {
      name: "Saigon",
      region: "Ho Chi Minh City",
      country: "Vietnam",
      countryCode: "VN",
      lat: 10.7769,
      lng: 106.7009,
      days: [12, 14],
      items: [
        { category: "FLIGHT", title: "Da Nang → Ho Chi Minh City", provider: "Vietnam Airlines", from: "DAD", to: "SGN", start: [12, "12:00"], end: [12, "13:30"], cost: 110, currency: "USD", status: "TO_BOOK", links: [book("https://www.vietnamairlines.com/en-vn/flights-from-da-nang-to-ho-chi-minh-city", "Book at Vietnam Airlines")] },
        { category: "ACCOMMODATION", title: "The Myst Dong Khoi (2 nights)", provider: "The Myst", start: [12, "15:00"], end: [14, "11:00"], cost: 300, currency: "USD", status: "TO_BOOK", links: [book("https://www.themystdongkhoihotel.com/accommodation", "Book at The Myst")] },
        { category: "ACTIVITY", title: "War Remnants Museum", start: [12, "15:30"], cost: 80000, currency: "VND", status: "NOT_NEEDED", notes: "Closes at 17:30. Some rooms are hard going.", links: [info("https://baotangchungtichchientranh.vn/", "War Remnants Museum")] },
        { category: "ACTIVITY", title: "Cu Chi tunnels by speedboat", provider: "Les Rives", start: [13, "07:30"], end: [13, "13:00"], cost: 4798000, currency: "VND", status: "TO_BOOK", links: [book("https://lesrivesexperience.com/tours/cu-chi-tunnels-tour/", "Book at Les Rives")] },
        { category: "FOOD", title: "Last night's dinner in District 1", start: [13, "19:00"], cost: 800000, currency: "VND", status: "NOT_NEEDED" },
        { category: "FLIGHT", title: "Ho Chi Minh City → London", provider: "Vietnam Airlines", from: "SGN", to: "LHR", start: [14], status: "TO_BOOK", notes: "Part of the multi-city ticket. Few flights are direct, so you may change in Hanoi.", links: [book("https://www.vietnamairlines.com/en-gb/flights-from-london-to-hanoi", "Book at Vietnam Airlines")] },
      ],
    },
  ],
};

// ---------------------------------------------------------------------------
// 14. Hiking: the Canadian Rockies
// ---------------------------------------------------------------------------
const rockies: SeedTrip = {
  ownerEmail: owner,
  slugSuffix: "ex-rockies",
  coverImageUrl: unsplash("photo-1503614472-8c93d56e92ce"),
  title: "Canadian Rockies: Banff to Jasper",
  types: ["HIKING", "ROAD_TRIP"],
  visibility: "PUBLIC",
  description:
    "Ten days of lake and mountain walks in September, when the summer crowds have gone and the larches start to turn gold. Three nights in Banff, two at Lake Louise, then north along the Icefields Parkway to Jasper.",
  startDate: "2027-09-11",
  endDate: "2027-09-21",
  currency: "CAD",
  budget: 8500,
  travellers: 2,
  items: [
    { category: "TRANSPORT", title: "Car hire from Calgary Airport (9 days)", provider: "Avis", from: "Calgary Airport", to: "Calgary Airport", start: [0, "17:30"], end: [9, "16:00"], cost: 950, status: "TO_BOOK", links: [book("https://www.avis.ca/en/home", "Book at Avis")] },
    { category: "OTHER", title: "Parks Canada Discovery Pass", provider: "Parks Canada", cost: 167.5, status: "TO_BOOK", notes: "One pass covers everyone in the car, and for more than a week it costs less than paying by the day.", links: [book("https://parks.canada.ca/voyage-travel/admission", "Buy from Parks Canada")] },
    { category: "OTHER", title: "eTA travel authorisation", cost: 14, status: "TO_BOOK", notes: "British visitors need one to fly in. Apply only on the Government of Canada site, which this page links to.", links: [info("https://www.gov.uk/foreign-travel-advice/canada/entry-requirements", "Entry rules for Canada")] },
    { category: "GEAR", title: "Bear spray", cost: 50, status: "TO_BUY", notes: "Sold in Banff. You can't take it on a plane, so leave it behind when you go." },
    insurance("Travel insurance", 180),
  ],
  stops: [
    {
      name: "Banff",
      region: "Alberta",
      country: "Canada",
      countryCode: "CA",
      lat: 51.1784,
      lng: -115.5708,
      days: [0, 3],
      items: [
        { category: "FLIGHT", title: "London → Calgary return", provider: "WestJet", from: "LHR", to: "YYC", start: [0, "14:30"], end: [0, "16:45"], cost: 1300, currency: "GBP", status: "TO_BOOK", notes: "Air Canada flies this route too. Times are a guide.", links: [book("https://www.westjet.com/en-ca", "Book at WestJet"), info("https://www.aircanada.com/", "Or Air Canada")] },
        { category: "ACCOMMODATION", title: "Banff Aspen Lodge (3 nights)", provider: "Banff Aspen Lodge", start: [0, "19:30"], end: [3, "08:00"], cost: 1000, status: "TO_BOOK", links: [book("https://direct-book.com/properties/banffaspenlodge", "Book at Banff Aspen Lodge")] },
        { category: "ACTIVITY", title: "Tunnel Mountain and the Bow River", start: [1, "09:30"], end: [1, "13:00"], status: "NOT_NEEDED", notes: "An easy first walk while you get over the flight.", links: [info("https://parks.canada.ca/pn-np/ab/banff/activ/randonnee-hiking", "Walks in Banff")] },
        { category: "ACTIVITY", title: "Banff Gondola for sunset", provider: "Pursuit", start: [1, "18:30"], cost: 140, status: "TO_BOOK", links: [book("https://www.pursuit.com/experiences/banff-gondola/", "Book at Pursuit")] },
        { category: "ACTIVITY", title: "Johnston Canyon and the Ink Pots", start: [2, "08:30"], end: [2, "13:30"], status: "NOT_NEEDED", notes: "Be there before 9, or the car park fills. 11 km there and back to the Ink Pots." },
        { category: "ACTIVITY", title: "Lake Minnewanka shore", start: [2, "16:00"], status: "NOT_NEEDED" },
      ],
    },
    {
      name: "Lake Louise",
      region: "Alberta",
      country: "Canada",
      countryCode: "CA",
      lat: 51.4254,
      lng: -116.1773,
      days: [3, 5],
      notes: "You can't drive your own car to Moraine Lake, and parking at Lake Louise fills before sunrise. Take the shuttle.",
      items: [
        { category: "TRANSPORT", title: "Shuttle to Lake Louise and Moraine Lake (2 days)", provider: "Parks Canada", from: "Lake Louise Park and Ride", to: "The lakes", start: [3, "09:00"], cost: 58, status: "TO_BOOK", notes: "Seats for 2027 are expected to open on 15 April at 8 am Mountain Time and go fast. More open two days before each date. Book one for each day.", links: [book("https://reservation.pc.gc.ca/", "Book at Parks Canada"), info("https://parks.canada.ca/pn-np/ab/banff/visit/parkbus/louise", "How the shuttle works")] },
        { category: "ACTIVITY", title: "Lake Agnes Tea House and the Big Beehive", start: [3, "10:00"], end: [3, "15:00"], cost: 40, status: "NOT_NEEDED", notes: "The tea house takes no bookings. Bring cash." },
        { category: "ACCOMMODATION", title: "Lake Louise Inn (2 nights)", provider: "Lake Louise Inn", start: [3, "16:00"], end: [5, "08:00"], cost: 760, status: "TO_BOOK", links: [book("https://www.lakelouiseinn.com/accommodations/", "Book at Lake Louise Inn")] },
        { category: "ACTIVITY", title: "Moraine Lake and Larch Valley", start: [4, "08:30"], end: [4, "14:30"], status: "NOT_NEEDED", notes: "The larches peak in the last third of September. When bears are about you must walk in a group of four or more, so check the trail report.", links: [info("https://parks.canada.ca/pn-np/ab/banff/activ/randonnee-hiking", "Walks and trail report")] },
      ],
    },
    {
      name: "Jasper",
      region: "Alberta",
      country: "Canada",
      countryCode: "CA",
      lat: 52.8737,
      lng: -118.0814,
      days: [5, 8],
      notes: "Jasper is rebuilding after the 2024 wildfire. Most trails are open again, but at the end of 2026 Maligne Canyon and Mount Edith Cavell were still closed, and the SkyTram is closed for all of 2027.",
      items: [
        { category: "ACTIVITY", title: "Icefields Parkway: Bow Lake and Peyto Lake", start: [5, "08:00"], end: [5, "11:30"], status: "NOT_NEEDED", notes: "Fill up in Lake Louise: fuel on the way is scarce and dear, and there's little phone signal." },
        { category: "ACTIVITY", title: "Ride onto the Athabasca Glacier, and the Skywalk", provider: "Pursuit", start: [5, "12:30"], end: [5, "15:30"], cost: 266, status: "TO_BOOK", links: [book("https://www.pursuit.com/experiences/columbia-icefield/columbia-icefield-adventure/", "Book at Pursuit")] },
        { category: "ACCOMMODATION", title: "Private room at Jasper Downtown Hostel (3 nights)", provider: "Jasper Downtown Hostel", start: [5, "18:00"], end: [8, "09:00"], cost: 600, status: "TO_BOOK", links: [book("https://secure.webrez.com/hotel/1823/book", "Book at Jasper Downtown Hostel")] },
        { category: "ACTIVITY", title: "Maligne Lake cruise to Spirit Island", provider: "Pursuit", start: [6, "10:00"], end: [6, "11:30"], cost: 210, status: "TO_BOOK", notes: "Runs daily until 3 October 2027. Look for moose along the lake road.", links: [book("https://www.pursuit.com/experiences/maligne-lake-cruise/", "Book at Pursuit")] },
        { category: "ACTIVITY", title: "Bald Hills trail above Maligne Lake", start: [6, "12:30"], end: [6, "17:00"], status: "NOT_NEEDED" },
        { category: "ACTIVITY", title: "Valley of the Five Lakes", start: [7, "09:30"], end: [7, "12:00"], status: "NOT_NEEDED", notes: "Reopened in 2026. You walk through some of the burnt forest. Check the bulletins first.", links: [info("https://parks.canada.ca/pn-np/ab/jasper/bulletins", "Jasper bulletins and closures")] },
        { category: "ACTIVITY", title: "Pyramid Lake at dusk", start: [7, "18:30"], status: "NOT_NEEDED", notes: "Jasper is a dark sky preserve: stay for the stars." },
      ],
    },
    {
      name: "Calgary",
      region: "Alberta",
      country: "Canada",
      countryCode: "CA",
      lat: 51.0447,
      lng: -114.0719,
      days: [8, 9],
      items: [
        { category: "ACTIVITY", title: "Drive back to Calgary", start: [8, "09:00"], end: [8, "16:00"], status: "NOT_NEEDED", notes: "Five hours plus stops. Athabasca Falls is just off the road." },
        { category: "ACCOMMODATION", title: "Hotel Arts (1 night)", provider: "Hotel Arts", start: [8, "16:00"], end: [9, "11:00"], cost: 240, status: "TO_BOOK", links: [book("https://hotelarts.ca/guest-rooms-and-amenities/", "Book at Hotel Arts")] },
        { category: "ACTIVITY", title: "Peace Bridge and the Bow River path", start: [9, "10:30"], status: "NOT_NEEDED" },
        { category: "FLIGHT", title: "Calgary → London", provider: "WestJet", from: "YYC", to: "LHR", start: [9, "19:00"], end: [10, "11:00"], status: "TO_BOOK", notes: "The return half of your ticket. Times are a guide.", links: [book("https://www.westjet.com/en-ca", "Book at WestJet")] },
      ],
    },
  ],
};

// ---------------------------------------------------------------------------
// 15. Backpacking: Morocco from Marrakech to Fes
// ---------------------------------------------------------------------------
const morocco: SeedTrip = {
  ownerEmail: owner,
  slugSuffix: "ex-morocco",
  coverImageUrl: unsplash("photo-1662009867642-933d25d401fe"),
  title: "Morocco: Marrakech, the Sahara and Fes",
  types: ["BACKPACKING", "MULTI_CITY"],
  visibility: "PUBLIC",
  description:
    "Ten days in April by public bus: riads and souks in Marrakech, over the High Atlas to the mud-brick walls of Aït Ben Haddou, a night in the dunes of Erg Chebbi, and the thousand-year-old medina of Fes. Cheaper than a tour, and you choose where to stop.",
  startDate: "2027-04-17",
  endDate: "2027-04-26",
  currency: "GBP",
  budget: 1900,
  travellers: 2,
  items: [
    { category: "OTHER", title: "Check the entry rules", status: "NOT_NEEDED", notes: "British visitors can stay 90 days without a visa.", links: [info("https://www.gov.uk/foreign-travel-advice/morocco/entry-requirements", "Entry rules for Morocco")] },
    insurance("Travel insurance", 50),
  ],
  stops: [
    {
      name: "Marrakech",
      country: "Morocco",
      countryCode: "MA",
      lat: 31.6295,
      lng: -7.9811,
      days: [0, 3],
      notes: "You can only get dirhams in Morocco. Take out enough cash here for the desert.",
      items: [
        { category: "FLIGHT", title: "London Gatwick → Marrakech", provider: "easyJet", from: "LGW", to: "RAK", start: [0, "08:00"], end: [0, "11:40"], cost: 220, status: "TO_BOOK", notes: "Times are a guide.", links: [book("https://www.easyjet.com/en", "Book at easyJet")] },
        { category: "ACCOMMODATION", title: "Riad BE Marrakech (3 nights)", provider: "Riad BE", start: [0, "14:00"], end: [3, "07:00"], cost: 390, currency: "EUR", status: "TO_BOOK", notes: "Ask the riad to send someone to meet you: the lanes are hard to follow.", links: [book("https://www.be-marrakech.com/rooms", "Book at Riad BE")] },
        { category: "ACTIVITY", title: "Jemaa el-Fna at dusk", start: [0, "18:30"], status: "NOT_NEEDED" },
        { category: "ACTIVITY", title: "Jardin Majorelle and the Berber museum", provider: "Jardin Majorelle", start: [1, "08:30"], cost: 500, currency: "MAD", status: "TO_BOOK", notes: "Tickets are only sold online, on this site. Lookalike sites sell fakes.", links: [book("https://tickets.jardinmajorelle.com/", "Book at Jardin Majorelle")] },
        { category: "ACTIVITY", title: "Ben Youssef Madrasa and the souks", start: [1, "14:00"], cost: 100, currency: "MAD", status: "NOT_NEEDED", notes: "Tickets at the door only.", links: [info("https://www.medersabenyoussef.ma/", "Ben Youssef Madrasa")] },
        { category: "FOOD", title: "Tagine cooking class and lunch", provider: "Amal", start: [2, "10:00"], end: [2, "13:00"], cost: 900, currency: "MAD", status: "TO_BOOK", notes: "A charity that trains women to work in restaurants. Monday to Saturday.", links: [book("https://amalnonprofit.org/targa.html?reserve=class", "Book at Amal")] },
        { category: "ACTIVITY", title: "Hammam and scrub", provider: "Les Bains de Marrakech", start: [2, "16:00"], cost: 700, currency: "MAD", status: "TO_BOOK", links: [book("https://lesbainsdemarrakech.com/reservation", "Book at Les Bains de Marrakech")] },
      ],
    },
    {
      name: "Ouarzazate",
      region: "Drâa-Tafilalet",
      country: "Morocco",
      countryCode: "MA",
      lat: 30.9335,
      lng: -6.937,
      days: [3, 4],
      items: [
        { category: "TRANSPORT", title: "Bus Marrakech → Ouarzazate", provider: "Supratours", from: "Marrakech", to: "Ouarzazate", start: [3, "08:00"], end: [3, "12:30"], cost: 240, currency: "MAD", status: "TO_BOOK", notes: "Over the Tizi n'Tichka pass at 2,260 m. Lots of bends: take something if you get travel sick. Check the time when you book.", links: [book("https://www.supratours.ma/", "Book at Supratours")] },
        { category: "ACCOMMODATION", title: "Dar Kamar (1 night)", provider: "Dar Kamar", start: [3, "13:00"], end: [4, "11:00"], cost: 900, currency: "MAD", status: "TO_BOOK", links: [book("https://darkamar.com/", "Book at Dar Kamar")] },
        { category: "ACTIVITY", title: "Aït Ben Haddou", start: [3, "15:30"], end: [3, "19:00"], cost: 300, currency: "MAD", status: "NOT_NEEDED", notes: "Half an hour by taxi: agree a price for there, waiting and back. Climb to the top for sunset." },
        { category: "ACTIVITY", title: "Taourirt Kasbah", start: [4, "09:30"], cost: 60, currency: "MAD", status: "NOT_NEEDED" },
      ],
    },
    {
      name: "Merzouga",
      region: "Erg Chebbi",
      country: "Morocco",
      countryCode: "MA",
      lat: 31.0994,
      lng: -4.0127,
      days: [4, 6],
      items: [
        { category: "TRANSPORT", title: "Bus Ouarzazate → Merzouga", provider: "Supratours", from: "Ouarzazate", to: "Merzouga", start: [4, "13:00"], end: [4, "20:30"], cost: 400, currency: "MAD", status: "TO_BOOK", notes: "One bus a day, through the Dadès valley. Check the time when you book, and bring lunch.", links: [book("https://www.supratours.ma/", "Book at Supratours")] },
        { category: "ACCOMMODATION", title: "Kasbah Mohayut (1 night)", provider: "Kasbah Mohayut", start: [4, "20:45"], end: [5, "12:00"], cost: 80, currency: "EUR", status: "TO_BOOK", notes: "At the foot of the dunes. Tell them which bus you're on.", links: [book("https://hotelmohayut.com/online-reservation.html", "Book at Kasbah Mohayut")] },
        { category: "ACTIVITY", title: "Camel ride and a night in a desert camp", provider: "Auberge Café du Sud", start: [5, "17:00"], end: [6, "08:00"], cost: 200, currency: "EUR", status: "TO_BOOK", notes: "Dinner, tent and breakfast included. It gets cold at night, even in April.", links: [book("https://www.aubergedusud.com/booking/", "Book at Auberge Café du Sud"), info("https://www.aubergedusud.com/merzouga-luxury-desert-camp/", "The camp")] },
        { category: "ACTIVITY", title: "Gnaoua music in Khamlia", start: [6, "11:00"], cost: 100, currency: "MAD", status: "NOT_NEEDED", notes: "A tip is expected." },
      ],
    },
    {
      name: "Fes",
      region: "Fès-Meknès",
      country: "Morocco",
      countryCode: "MA",
      lat: 34.0181,
      lng: -5.0078,
      days: [7, 9],
      items: [
        { category: "TRANSPORT", title: "Night bus Merzouga → Fes", provider: "Supratours", from: "Merzouga", to: "Fes", start: [6, "19:00"], end: [7, "04:30"], cost: 580, currency: "MAD", status: "TO_BOOK", notes: "Check the time when you book. It arrives before dawn, so ask the riad to let you in early.", links: [book("https://www.supratours.ma/", "Book at Supratours")] },
        { category: "ACCOMMODATION", title: "Riad Laaroussa (2 nights)", provider: "Riad Laaroussa", start: [7, "14:00"], end: [9, "11:00"], cost: 300, currency: "EUR", status: "TO_BOOK", links: [book("https://riad-laaroussa.com/suites-and-rooms/", "Book at Riad Laaroussa")] },
        { category: "ACTIVITY", title: "Medina walk with a guide", provider: "Civitatis", start: [7, "10:00"], end: [7, "13:00"], cost: 27, status: "TO_BOOK", notes: "The tanneries, the madrasas and the metalworkers' square. Worth it on your first day: you will get lost.", links: [book("https://www.civitatis.com/en/fez/guided-tour/", "Book at Civitatis")] },
        { category: "FOOD", title: "Camel burger at Café Clock", start: [7, "19:00"], cost: 250, currency: "MAD", status: "NOT_NEEDED", links: [info("https://cafeclock.com/", "Café Clock")] },
        { category: "ACTIVITY", title: "Volubilis, Moulay Idriss and Meknes", provider: "Civitatis", start: [8, "08:30"], end: [8, "18:00"], cost: 42, status: "TO_BOOK", notes: "Roman mosaics out in the fields. Take a hat. The link is to all their trips from Fes: pick the shared one.", links: [book("https://www.civitatis.com/en/fez/", "Book at Civitatis"), info("https://www.oncf-voyages.ma/", "Or go to Meknes by train")] },
        { category: "FLIGHT", title: "Fes → London Stansted", provider: "Ryanair", from: "FEZ", to: "STN", start: [9], cost: 110, status: "TO_BOOK", notes: "Doesn't fly every day. If there's no flight on the 26th, leave a day either side.", links: [book("https://www.ryanair.com/gb/en", "Book at Ryanair")] },
      ],
    },
  ],
};

export const EXAMPLE_TRIPS: SeedTrip[] = [
  lisbon,
  nc500,
  japan,
  dolomites,
  danube,
  cyclades,
  tromso,
  costaRica,
  denmark,
  peru,
  newZealand,
  southAfrica,
  vietnam,
  rockies,
  morocco,
];
