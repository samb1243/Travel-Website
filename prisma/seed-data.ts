// Example trips for development and demos. Prices are realistic estimates,
// not quotes. Confirmation codes are made up.
//
// Day numbers are offsets from the trip's start date (day 0 = startDate).
// Items go under the stop you are *at* (or leaving, for onward transport).

import type { ItemCategory, ItemStatus, PackingCategory, PaymentStatus, LinkKind, SpendCategory, TripType, Visibility } from "../src/generated/prisma/enums";

export type SeedLink = { kind: LinkKind; url: string; label?: string };

export type SeedItem = {
  category: ItemCategory;
  title: string;
  provider?: string;
  /** [day, "HH:MM"]; omit the time for an all-day item */
  start?: [number, string?];
  end?: [number, string?];
  from?: string;
  to?: string;
  cost?: number;
  /** Priced in another currency than the trip's (e.g. local cash prices) */
  currency?: string;
  /** Bookings: BOOKED / TO_BOOK / NOT_NEEDED. Gear and other: BOUGHT / TO_BUY / HAVE, or none */
  status?: ItemStatus;
  payment?: PaymentStatus;
  address?: string;
  confirmationCode?: string;
  notes?: string;
  privateNotes?: string;
  links?: SeedLink[];
  /** Trips planned together: the email of who paid for it */
  paidBy?: string;
};

export type SeedStop = {
  name: string;
  region?: string;
  country: string;
  countryCode: string;
  lat: number;
  lng: number;
  /** [arrive day, depart day] */
  days: [number, number];
  notes?: string;
  items?: SeedItem[];
};

export type SeedTrip = {
  ownerEmail: string;
  coverImageUrl?: string;
  /** Fixed slug suffix so demo share links survive re-seeding */
  slugSuffix: string;
  title: string;
  types: TripType[];
  visibility: Visibility;
  description: string;
  startDate: string;
  endDate: string;
  currency: string;
  budget?: number;
  travellers: number;
  stops: SeedStop[];
  /** Trip-wide items not tied to a stop (insurance, passes, gear) */
  items?: SeedItem[];
  /** Planning together: emails of people who joined the trip */
  members?: string[];
  /** Money already paid back between them */
  settlements?: { from: string; to: string; amount: number }[];
  /** The group's shared packing list: who's bringing what */
  sharedPacking?: { name: string; category: PackingCategory; quantity?: number; bringer?: string }[];
  /** Comments on bookings (by booking title), oldest first */
  comments?: { item: string; by: string; text: string }[];
  /** Spent on the trip so far: who paid (email), split between everyone */
  spending?: { on: string; amount: number; currency?: string; category: SpendCategory; note: string; paidBy: string }[];
};

export type SeedUser = { name: string; email: string; homeCurrency: string };

/** Password for every demo account. Demo data only; never reuse it anywhere real. */
export const DEMO_PASSWORD = "tripstack-demo";

const booking = (url: string, label?: string): SeedLink => ({ kind: "BOOKING", url, label });
const confirmation = (url: string, label = "My booking"): SeedLink => ({ kind: "CONFIRMATION", url, label });
const info = (url: string, label?: string): SeedLink => ({ kind: "INFO", url, label });
// Cover photos from Unsplash (free Unsplash License), served by their CDN.
const unsplash = (photoId: string) =>
  `https://images.unsplash.com/${photoId}?auto=format&fit=crop&w=1200&q=70`;

const map = (lat: number, lng: number, label = "Map"): SeedLink => ({
  kind: "MAP",
  url: `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=16/${lat}/${lng}`,
  label,
});

export const SEED_USERS: SeedUser[] = [
  { name: "Maya Chen", email: "maya@example.com", homeCurrency: "USD" },
  { name: "Lukas Weber", email: "lukas@example.com", homeCurrency: "EUR" },
  { name: "Sophie Martin", email: "sophie@example.com", homeCurrency: "EUR" },
  // Three more travellers with short public Thailand trips that overlap, so
  // "Ideas from other travellers" has something to show (it needs 3 people)
  { name: "Aiko Tanaka", email: "aiko@example.com", homeCurrency: "USD" },
  { name: "Ben Carter", email: "ben@example.com", homeCurrency: "GBP" },
  { name: "Priya Shah", email: "priya@example.com", homeCurrency: "EUR" },
];

// ---------------------------------------------------------------------------
// 1. Southeast Asia backpacking, 3 weeks
// ---------------------------------------------------------------------------
const southeastAsia: SeedTrip = {
  ownerEmail: "maya@example.com",
  slugSuffix: "sea3wk2027",
  coverImageUrl: unsplash("photo-1694152363060-cc26bde73872"),
  title: "Three weeks in Thailand, Laos & Vietnam",
  types: ["BACKPACKING", "MULTI_CITY"],
  visibility: "PUBLIC",
  description:
    "A classic first-timer loop: Bangkok temples, northern Thailand's mountains, slow days in Laos and Vietnam's food capitals. Overland where it's fun (sleeper train, minivans, the new Laos–China railway), flying where it saves a day.",
  startDate: "2027-01-31",
  endDate: "2027-02-21",
  currency: "USD",
  budget: 2600,
  travellers: 1,
  items: [
    {
      category: "OTHER",
      title: "Travel insurance (3 weeks, backpacker plan)",
      provider: "World Nomads",
      cost: 95,
      status: "BOUGHT",
      confirmationCode: "WN-2027-448190",
      privateNotes: "Policy PDF saved in Google Drive > Travel",
      links: [booking("https://www.worldnomads.com"), confirmation("https://www.worldnomads.com/login", "Policy")],
    },
    {
      category: "OTHER",
      title: "Vietnam e-visa (single entry)",
      provider: "Vietnam Immigration Department",
      cost: 25,
      status: "TO_BUY",
      notes: "Apply at least 2 weeks ahead on the official site only; avoid look-alike agency sites.",
      links: [booking("https://evisa.gov.vn", "Official e-visa site")],
    },
    {
      category: "OTHER",
      title: "Laos visa on arrival",
      cost: 40,
      status: "TO_BUY",
      notes: "Pay in US dollars cash at Luang Prabang airport. Bring a passport photo.",
    },
    {
      category: "GEAR",
      title: "Universal adapter + 10,000 mAh power bank",
      cost: 35,
      status: "HAVE",
      notes: "Thailand, Laos and Vietnam mostly use A/C plugs.",
    },
  ],
  stops: [
    {
      name: "Bangkok",
      country: "Thailand",
      countryCode: "TH",
      lat: 13.7563,
      lng: 100.5018,
      days: [1, 4],
      notes: "Use the BTS Skytrain and river ferries; Grab for everything else.",
      items: [
        {
          category: "FLIGHT",
          title: "London → Bangkok",
          provider: "Thai Airways",
          start: [0, "21:30"],
          end: [1, "15:45"],
          from: "London Heathrow (LHR)",
          to: "Bangkok Suvarnabhumi (BKK)",
          cost: 640,
          status: "BOOKED",
          payment: "PAID",
          confirmationCode: "TG7Q2K",
          privateNotes: "Seat 42A, vegetarian meal requested",
          links: [booking("https://www.thaiairways.com"), confirmation("https://www.thaiairways.com/en/manage-booking")],
        },
        {
          category: "ACCOMMODATION",
          title: "Hostel near Khao San Road (3 nights, 6-bed dorm)",
          provider: "Hostelworld",
          start: [1, "14:00"],
          end: [4, "11:00"],
          cost: 48,
          status: "BOOKED",
          payment: "PAID",
          confirmationCode: "HW-88213471",
          links: [booking("https://www.hostelworld.com"), map(13.7589, 100.4974)],
        },
        {
          category: "ACTIVITY",
          title: "Grand Palace & Wat Pho",
          start: [2, "08:30"],
          end: [2, "13:00"],
          cost: 22,
          status: "NOT_NEEDED",
          payment: "PAY_ON_ARRIVAL",
          notes: "Go at opening to beat the heat. Shoulders and knees must be covered.",
          links: [info("https://www.royalgrandpalace.th/en/home", "Opening hours"), map(13.75, 100.4913)],
        },
        {
          category: "FOOD",
          title: "Street food evening in Chinatown (Yaowarat)",
          start: [2, "19:00"],
          cost: 15,
          status: "NOT_NEEDED",
          payment: "PAY_ON_ARRIVAL",
          links: [map(13.7398, 100.5101)],
        },
        {
          category: "TRANSPORT",
          title: "Overnight sleeper train to Chiang Mai",
          provider: "State Railway of Thailand",
          start: [4, "18:40"],
          end: [5, "07:15"],
          from: "Bangkok Krung Thep Aphiwat",
          to: "Chiang Mai",
          cost: 38,
          status: "BOOKED",
          payment: "PAID",
          confirmationCode: "12GO-5521984",
          notes: "Book a lower berth in the 2nd class sleeper. Sells out 2–4 weeks ahead.",
          links: [booking("https://12go.asia/en/travel/bangkok/chiang-mai"), info("https://www.railway.co.th", "SRT timetable")],
        },
      ],
    },
    {
      name: "Chiang Mai",
      country: "Thailand",
      countryCode: "TH",
      lat: 18.7883,
      lng: 98.9853,
      days: [5, 8],
      items: [
        {
          category: "ACCOMMODATION",
          title: "Guesthouse in the Old City (3 nights)",
          provider: "Booking.com",
          start: [5, "12:00"],
          end: [8, "11:00"],
          cost: 54,
          status: "BOOKED",
          payment: "PAID",
          confirmationCode: "BK-3392018462",
          links: [booking("https://www.booking.com")],
        },
        {
          category: "ACTIVITY",
          title: "Elephant Nature Park (full-day visit)",
          provider: "Elephant Nature Park",
          start: [6],
          cost: 75,
          status: "BOOKED",
          payment: "PAID",
          confirmationCode: "ENP-61022",
          notes: "Ethical sanctuary with no riding. Hotel pickup around 08:00.",
          links: [booking("https://www.elephantnaturepark.org")],
        },
        {
          category: "ACTIVITY",
          title: "Thai cooking class (morning, with market tour)",
          start: [7, "09:00"],
          end: [7, "13:00"],
          cost: 1000,
          currency: "THB",
          status: "TO_BOOK",
          payment: "TO_PAY",
        },
        {
          category: "ACTIVITY",
          title: "Sunset at Wat Phra That Doi Suthep",
          start: [7, "16:30"],
          cost: 10,
          status: "NOT_NEEDED",
          payment: "PAY_ON_ARRIVAL",
          notes: "Shared red songthaew from the zoo, then 306 steps up.",
          links: [map(18.8048, 98.9217)],
        },
        {
          category: "TRANSPORT",
          title: "Minivan Chiang Mai → Pai",
          provider: "Prempracha Transport",
          start: [8, "09:00"],
          end: [8, "12:30"],
          from: "Chiang Mai Arcade Bus Station",
          to: "Pai",
          cost: 250,
          currency: "THB",
          status: "TO_BOOK",
          payment: "TO_PAY",
          notes: "762 curves: take motion-sickness tablets and sit up front.",
          links: [booking("https://12go.asia/en/travel/chiang-mai/pai")],
        },
      ],
    },
    {
      name: "Pai",
      country: "Thailand",
      countryCode: "TH",
      lat: 19.3583,
      lng: 98.44,
      days: [8, 11],
      items: [
        {
          category: "ACCOMMODATION",
          title: "Riverside bamboo bungalow (3 nights)",
          start: [8, "13:00"],
          end: [11, "08:00"],
          cost: 60,
          status: "BOOKED",
          payment: "PAY_ON_ARRIVAL",
          notes: "Reserved by message; pay cash at check-in.",
        },
        {
          category: "TRANSPORT",
          title: "Scooter rental (3 days)",
          start: [8],
          end: [10],
          cost: 15,
          status: "NOT_NEEDED",
          payment: "PAY_ON_ARRIVAL",
          notes: "You need an International Driving Permit with a motorcycle category for insurance to be valid.",
        },
        {
          category: "ACTIVITY",
          title: "Pai Canyon at sunset",
          start: [9, "17:30"],
          cost: 0,
          status: "NOT_NEEDED",
          links: [map(19.3122, 98.4554)],
        },
        {
          category: "ACTIVITY",
          title: "Tha Pai hot springs",
          start: [10, "10:00"],
          cost: 9,
          status: "NOT_NEEDED",
          payment: "PAY_ON_ARRIVAL",
        },
        {
          category: "TRANSPORT",
          title: "Minivan Pai → Chiang Mai Airport",
          start: [11, "08:00"],
          end: [11, "11:30"],
          from: "Pai",
          to: "Chiang Mai Airport (CNX)",
          cost: 7,
          status: "TO_BOOK",
          payment: "TO_PAY",
          links: [booking("https://12go.asia/en/travel/pai/chiang-mai")],
        },
        {
          category: "FLIGHT",
          title: "Chiang Mai → Luang Prabang",
          provider: "Lao Airlines",
          start: [11, "15:20"],
          end: [11, "16:45"],
          from: "Chiang Mai (CNX)",
          to: "Luang Prabang (LPQ)",
          cost: 145,
          status: "TO_BOOK",
          payment: "TO_PAY",
          links: [booking("https://www.laoairlines.com")],
        },
      ],
    },
    {
      name: "Luang Prabang",
      country: "Laos",
      countryCode: "LA",
      lat: 19.8856,
      lng: 102.1347,
      days: [11, 14],
      notes: "Most of town closes by 23:00. Bring US dollars or Thai baht to change.",
      items: [
        {
          category: "ACCOMMODATION",
          title: "Guesthouse on the peninsula (3 nights)",
          provider: "Booking.com",
          start: [11, "14:00"],
          end: [14, "11:00"],
          cost: 66,
          status: "BOOKED",
          payment: "PAID",
          confirmationCode: "BK-4410293387",
          links: [booking("https://www.booking.com")],
        },
        {
          category: "ACTIVITY",
          title: "Kuang Si Falls",
          start: [12, "09:00"],
          end: [12, "15:00"],
          cost: 12,
          status: "NOT_NEEDED",
          payment: "PAY_ON_ARRIVAL",
          notes: "Shared tuk-tuk from the night market corner; entrance fee at the gate. Bring swimwear.",
          links: [map(19.749, 101.9934)],
        },
        {
          category: "ACTIVITY",
          title: "Mount Phousi sunset",
          start: [12, "17:15"],
          cost: 3,
          status: "NOT_NEEDED",
          payment: "PAY_ON_ARRIVAL",
        },
        {
          category: "ACTIVITY",
          title: "Morning alms giving (Tak Bat)",
          start: [13, "05:30"],
          cost: 0,
          status: "NOT_NEEDED",
          notes: "Watch respectfully from across the street. No flash, and don't get in the monks' way.",
        },
        {
          category: "TRANSPORT",
          title: "Laos–China Railway: Luang Prabang → Vang Vieng",
          provider: "Laos-China Railway (LCR)",
          start: [14, "10:00"],
          end: [14, "10:55"],
          from: "Luang Prabang station",
          to: "Vang Vieng station",
          cost: 18,
          status: "TO_BOOK",
          payment: "TO_PAY",
          notes: "Tickets go on sale 3 days ahead in the LCR Ticket app. Bring your passport.",
          links: [booking("https://12go.asia/en/travel/luang-prabang/vang-vieng")],
        },
      ],
    },
    {
      name: "Vang Vieng",
      country: "Laos",
      countryCode: "LA",
      lat: 18.9235,
      lng: 102.4478,
      days: [14, 16],
      items: [
        {
          category: "ACCOMMODATION",
          title: "Hostel with river view (2 nights)",
          provider: "Hostelworld",
          start: [14, "12:00"],
          end: [16, "09:00"],
          cost: 24,
          status: "TO_BOOK",
          payment: "TO_PAY",
          links: [booking("https://www.hostelworld.com")],
        },
        {
          category: "ACTIVITY",
          title: "Tubing on the Nam Song",
          start: [15, "11:00"],
          cost: 10,
          status: "NOT_NEEDED",
          payment: "PAY_ON_ARRIVAL",
        },
        {
          category: "ACTIVITY",
          title: "Blue Lagoon 1 & Phu Kham cave by scooter",
          start: [15, "14:30"],
          cost: 12,
          status: "NOT_NEEDED",
          payment: "PAY_ON_ARRIVAL",
          links: [map(18.9295, 102.3866)],
        },
        {
          category: "TRANSPORT",
          title: "Train Vang Vieng → Vientiane",
          provider: "Laos-China Railway (LCR)",
          start: [16, "09:30"],
          end: [16, "10:30"],
          from: "Vang Vieng station",
          to: "Vientiane station",
          cost: 12,
          status: "TO_BOOK",
          payment: "TO_PAY",
        },
        {
          category: "FLIGHT",
          title: "Vientiane → Hanoi",
          provider: "Vietnam Airlines",
          start: [16, "15:30"],
          end: [16, "16:45"],
          from: "Vientiane (VTE)",
          to: "Hanoi (HAN)",
          cost: 120,
          status: "BOOKED",
          payment: "PAID",
          confirmationCode: "VN3H8L2",
          links: [booking("https://www.vietnamairlines.com"), confirmation("https://www.vietnamairlines.com/manage-booking")],
        },
      ],
    },
    {
      name: "Hanoi",
      country: "Vietnam",
      countryCode: "VN",
      lat: 21.0278,
      lng: 105.8342,
      days: [16, 19],
      items: [
        {
          category: "ACCOMMODATION",
          title: "Old Quarter hostel (3 nights)",
          provider: "Hostelworld",
          start: [16, "18:00"],
          end: [19, "07:00"],
          cost: 30,
          status: "BOOKED",
          payment: "PAID",
          confirmationCode: "HW-90117325",
          links: [booking("https://www.hostelworld.com")],
        },
        {
          category: "FOOD",
          title: "Street food walking tour",
          start: [16, "18:30"],
          end: [16, "21:30"],
          cost: 25,
          status: "TO_BOOK",
          payment: "TO_PAY",
          notes: "Bún chả, phở cuốn and egg coffee to finish.",
        },
        {
          category: "ACTIVITY",
          title: "Ha Long Bay day cruise",
          start: [17, "07:30"],
          end: [17, "20:00"],
          cost: 1650000,
          currency: "VND",
          status: "TO_BOOK",
          payment: "TO_PAY",
          notes: "Pick a cruise that includes kayaking; Lan Ha Bay routes are quieter.",
        },
        {
          category: "ACTIVITY",
          title: "Thang Long water puppet show",
          start: [18, "18:30"],
          cost: 5,
          status: "NOT_NEEDED",
          payment: "PAY_ON_ARRIVAL",
          links: [map(21.0319, 105.8536)],
        },
        {
          category: "FLIGHT",
          title: "Hanoi → Da Nang",
          provider: "VietJet Air",
          start: [19, "08:15"],
          end: [19, "09:35"],
          from: "Hanoi (HAN)",
          to: "Da Nang (DAD)",
          cost: 45,
          status: "TO_BOOK",
          payment: "TO_PAY",
          links: [booking("https://www.vietjetair.com")],
        },
      ],
    },
    {
      name: "Hoi An",
      country: "Vietnam",
      countryCode: "VN",
      lat: 15.8801,
      lng: 108.338,
      days: [19, 21],
      items: [
        {
          category: "TRANSPORT",
          title: "Grab from Da Nang Airport to Hoi An",
          start: [19, "10:00"],
          from: "Da Nang Airport",
          to: "Hoi An",
          cost: 15,
          status: "NOT_NEEDED",
          payment: "PAY_ON_ARRIVAL",
        },
        {
          category: "ACCOMMODATION",
          title: "Homestay near the Ancient Town (2 nights)",
          start: [19, "12:00"],
          end: [21, "08:00"],
          cost: 36,
          status: "TO_BOOK",
          payment: "TO_PAY",
          links: [booking("https://www.booking.com")],
        },
        {
          category: "ACTIVITY",
          title: "Cycle to An Bang beach",
          start: [20, "09:00"],
          cost: 3,
          status: "NOT_NEEDED",
          payment: "PAY_ON_ARRIVAL",
        },
        {
          category: "ACTIVITY",
          title: "Ancient Town ticket + lantern boat at dusk",
          start: [20, "17:30"],
          cost: 11,
          status: "NOT_NEEDED",
          payment: "PAY_ON_ARRIVAL",
        },
        {
          category: "FLIGHT",
          title: "Da Nang → London (via Bangkok)",
          provider: "Thai Airways",
          start: [21, "11:00"],
          end: [21, "19:30"],
          from: "Da Nang (DAD)",
          to: "London Heathrow (LHR)",
          cost: 560,
          status: "BOOKED",
          payment: "PAID",
          confirmationCode: "TG7Q2K",
          links: [confirmation("https://www.thaiairways.com/en/manage-booking")],
        },
      ],
    },
  ],
};

// ---------------------------------------------------------------------------
// 2. European multi-city rail trip, 2 weeks, 2 people
// ---------------------------------------------------------------------------
const europeRail: SeedTrip = {
  ownerEmail: "lukas@example.com",
  slugSuffix: "eurail2027",
  coverImageUrl: unsplash("photo-1600623471616-8c1966c91ff6"),
  title: "Two weeks by train: Amsterdam to Budapest",
  types: ["MULTI_CITY", "RAIL"],
  visibility: "PUBLIC",
  description:
    "Five capitals, no flights between them. Eurostar in, Interrail pass across Germany, Czechia, Austria and Hungary, and a cheap flight home. Costs are for two people.",
  startDate: "2027-05-14",
  endDate: "2027-05-27",
  currency: "EUR",
  budget: 3800,
  travellers: 2,
  // Planned together with Sophie, splitting the costs (Budget → Who paid)
  members: ["sophie@example.com"],
  settlements: [{ from: "sophie@example.com", to: "lukas@example.com", amount: 100 }],
  sharedPacking: [
    { name: "First aid kit", category: "HEALTH", bringer: "sophie@example.com" },
    { name: "Card games for the train", category: "OTHER", bringer: "lukas@example.com" },
    { name: "Picnic blanket for the Danube", category: "GEAR" },
  ],
  comments: [
    { item: "Eurostar London → Amsterdam", by: "sophie@example.com", text: "Can we get seats together on the way out? Coach 9 had pairs last time." },
    { item: "Eurostar London → Amsterdam", by: "lukas@example.com", text: "Done: seats 61 and 62 in coach 9." },
  ],
  spending: [
    { on: "2027-05-14", amount: 4.8, category: "FOOD", note: "Coffee and stroopwafels", paidBy: "lukas@example.com" },
    { on: "2027-05-14", amount: 9, category: "TRANSPORT", note: "Tram day tickets", paidBy: "sophie@example.com" },
    { on: "2027-05-15", amount: 36, category: "ACTIVITIES", note: "Canal boat tour", paidBy: "lukas@example.com" },
    { on: "2027-05-17", amount: 18.4, category: "FOOD", note: "Currywurst and beers", paidBy: "sophie@example.com" },
  ],
  items: [
    {
      category: "TRANSPORT",
      title: "Interrail Global Pass: 5 travel days in 1 month (×2)",
      paidBy: "lukas@example.com",
      provider: "Interrail",
      cost: 590,
      status: "BOOKED",
      payment: "PAID",
      confirmationCode: "IR-58810234",
      notes: "Activate the pass in the Rail Planner app before the first train.",
      links: [booking("https://www.interrail.eu/en/interrail-passes/global-pass"), confirmation("https://www.interrail.eu/en/account")],
    },
    {
      category: "OTHER",
      title: "Travel insurance (couple, 2 weeks)",
      paidBy: "sophie@example.com",
      cost: 70,
      status: "BOUGHT",
      confirmationCode: "POL-77120",
    },
  ],
  stops: [
    {
      name: "Amsterdam",
      country: "Netherlands",
      countryCode: "NL",
      lat: 52.3676,
      lng: 4.9041,
      days: [0, 3],
      items: [
        {
          category: "TRANSPORT",
          title: "Eurostar London → Amsterdam",
          paidBy: "lukas@example.com",
          provider: "Eurostar",
          start: [0, "09:01"],
          end: [0, "14:58"],
          from: "London St Pancras",
          to: "Amsterdam Centraal",
          cost: 220,
          status: "BOOKED",
          payment: "PAID",
          confirmationCode: "EUR-QX4T9P",
          privateNotes: "Coach 7, seats 41 & 42",
          links: [booking("https://www.eurostar.com"), confirmation("https://www.eurostar.com/uk-en/manage-booking")],
        },
        {
          category: "ACCOMMODATION",
          title: "Canal-side hotel in the Jordaan (3 nights)",
          paidBy: "sophie@example.com",
          provider: "Booking.com",
          start: [0, "15:00"],
          end: [3, "11:00"],
          cost: 540,
          status: "BOOKED",
          payment: "PAID",
          confirmationCode: "BK-4419028376",
          links: [booking("https://www.booking.com"), map(52.3746, 4.8817)],
        },
        {
          category: "ACTIVITY",
          title: "Rijksmuseum",
          paidBy: "sophie@example.com",
          start: [1, "10:00"],
          end: [1, "13:00"],
          cost: 45,
          status: "BOOKED",
          payment: "PAID",
          links: [booking("https://www.rijksmuseum.nl/en/tickets")],
        },
        {
          category: "ACTIVITY",
          title: "Anne Frank House",
          start: [1, "15:30"],
          cost: 32,
          status: "TO_BOOK",
          payment: "TO_PAY",
          notes: "Online only. Tickets are released 6 weeks ahead and go fast.",
          links: [booking("https://www.annefrank.org/en/museum/tickets/")],
        },
        {
          category: "ACTIVITY",
          title: "Bike rental + canal ring ride",
          start: [2],
          cost: 30,
          status: "NOT_NEEDED",
          payment: "PAY_ON_ARRIVAL",
        },
      ],
    },
    {
      name: "Berlin",
      country: "Germany",
      countryCode: "DE",
      lat: 52.52,
      lng: 13.405,
      days: [3, 6],
      items: [
        {
          category: "TRANSPORT",
          title: "IC Amsterdam → Berlin (seat reservations)",
          provider: "Deutsche Bahn",
          start: [3, "08:00"],
          end: [3, "14:20"],
          from: "Amsterdam Centraal",
          to: "Berlin Hbf",
          cost: 20,
          status: "BOOKED",
          payment: "PAID",
          notes: "Uses 1 Interrail travel day. Reservation optional but recommended on Fridays.",
          links: [booking("https://www.interrail.eu/en/plan-your-trip/reservations")],
        },
        {
          category: "ACCOMMODATION",
          title: "Apartment in Kreuzberg (3 nights)",
          paidBy: "lukas@example.com",
          provider: "Airbnb",
          start: [3, "16:00"],
          end: [6, "10:00"],
          cost: 420,
          status: "BOOKED",
          payment: "PAID",
          confirmationCode: "HMXQ8812",
          privateNotes: "Door code sent 24h before arrival",
          links: [booking("https://www.airbnb.com")],
        },
        {
          category: "ACTIVITY",
          title: "Reichstag dome visit",
          start: [4, "10:15"],
          cost: 0,
          status: "BOOKED",
          payment: "PAID",
          notes: "Free but registration is required. Bring passports.",
          links: [booking("https://visite.bundestag.de/BAPWeb/pages/createBookingRequest/viewBasicInformation.jsf", "Register")],
        },
        {
          category: "ACTIVITY",
          title: "Berlin Wall Memorial & East Side Gallery",
          start: [4, "14:00"],
          cost: 0,
          status: "NOT_NEEDED",
          links: [map(52.5351, 13.3903, "Memorial"), map(52.505, 13.4397, "East Side Gallery")],
        },
        {
          category: "FOOD",
          title: "Markthalle Neun street food Thursday",
          paidBy: "sophie@example.com",
          start: [5, "18:00"],
          cost: 40,
          status: "NOT_NEEDED",
          payment: "PAY_ON_ARRIVAL",
        },
      ],
    },
    {
      name: "Prague",
      country: "Czechia",
      countryCode: "CZ",
      lat: 50.0755,
      lng: 14.4378,
      days: [6, 9],
      items: [
        {
          category: "TRANSPORT",
          title: "EC Berlin → Prague",
          provider: "České dráhy",
          start: [6, "08:46"],
          end: [6, "13:10"],
          from: "Berlin Hbf",
          to: "Praha hlavní nádraží",
          cost: 0,
          status: "NOT_NEEDED",
          notes: "Covered by the Interrail pass; no reservation required. Sit on the left for Elbe valley views.",
        },
        {
          category: "ACCOMMODATION",
          title: "Hotel near Old Town Square (3 nights)",
          paidBy: "sophie@example.com",
          start: [6, "14:00"],
          end: [9, "10:00"],
          cost: 330,
          status: "TO_BOOK",
          payment: "TO_PAY",
          links: [booking("https://www.booking.com")],
        },
        {
          category: "ACTIVITY",
          title: "Prague Castle circuit",
          start: [7, "09:00"],
          cost: 36,
          status: "NOT_NEEDED",
          payment: "PAY_ON_ARRIVAL",
          links: [info("https://www.hrad.cz/en/prague-castle-for-visitors"), map(50.0911, 14.4016)],
        },
        {
          category: "FOOD",
          title: "Czech beer & food walking tour",
          paidBy: "lukas@example.com",
          start: [7, "18:00"],
          end: [7, "21:30"],
          cost: 70,
          status: "TO_BOOK",
          payment: "TO_PAY",
        },
      ],
    },
    {
      name: "Vienna",
      country: "Austria",
      countryCode: "AT",
      lat: 48.2082,
      lng: 16.3738,
      days: [9, 11],
      items: [
        {
          category: "TRANSPORT",
          title: "Railjet Prague → Vienna",
          provider: "ÖBB",
          start: [9, "10:12"],
          end: [9, "14:10"],
          from: "Praha hlavní nádraží",
          to: "Wien Hbf",
          cost: 6,
          status: "TO_BOOK",
          payment: "TO_PAY",
          links: [booking("https://www.oebb.at/en/")],
        },
        {
          category: "ACCOMMODATION",
          title: "Hotel in Neubau (2 nights)",
          provider: "Booking.com",
          start: [9, "15:00"],
          end: [11, "10:00"],
          cost: 280,
          status: "BOOKED",
          payment: "PAID",
          confirmationCode: "BK-4419100221",
          links: [booking("https://www.booking.com")],
        },
        {
          category: "ACTIVITY",
          title: "Schönbrunn Palace Grand Tour",
          start: [10, "09:30"],
          cost: 64,
          status: "TO_BOOK",
          payment: "TO_PAY",
          notes: "Timed entry; book a morning slot.",
          links: [booking("https://www.schoenbrunn.at/en/")],
        },
        {
          category: "ACTIVITY",
          title: "State Opera standing tickets",
          start: [10, "19:00"],
          cost: 36,
          status: "NOT_NEEDED",
          payment: "PAY_ON_ARRIVAL",
          notes: "Standing places go on sale 80 minutes before the performance. Queue early.",
          links: [info("https://www.wiener-staatsoper.at/en/")],
        },
      ],
    },
    {
      name: "Budapest",
      country: "Hungary",
      countryCode: "HU",
      lat: 47.4979,
      lng: 19.0402,
      days: [11, 13],
      items: [
        {
          category: "TRANSPORT",
          title: "Railjet Vienna → Budapest",
          provider: "ÖBB",
          start: [11, "11:42"],
          end: [11, "14:19"],
          from: "Wien Hbf",
          to: "Budapest-Keleti",
          cost: 0,
          status: "NOT_NEEDED",
        },
        {
          category: "ACCOMMODATION",
          title: "Apartment in the Jewish Quarter (2 nights)",
          provider: "Airbnb",
          start: [11, "15:00"],
          end: [13, "10:00"],
          cost: 190,
          status: "BOOKED",
          payment: "PAID",
          confirmationCode: "HMB7T2Q9",
          links: [booking("https://www.airbnb.com")],
        },
        {
          category: "ACTIVITY",
          title: "Széchenyi Thermal Bath",
          start: [12, "09:00"],
          cost: 64,
          status: "TO_BOOK",
          payment: "TO_PAY",
          notes: "Book online to skip the ticket queue. Bring flip-flops.",
          links: [booking("https://www.szechenyibath.hu"), map(47.5186, 19.0815)],
        },
        {
          category: "ACTIVITY",
          title: "Danube evening cruise",
          start: [12, "20:00"],
          cost: 40,
          status: "TO_BOOK",
          payment: "TO_PAY",
        },
        {
          category: "FLIGHT",
          title: "Budapest → London",
          provider: "Wizz Air",
          start: [13, "13:05"],
          end: [13, "14:50"],
          from: "Budapest (BUD)",
          to: "London Luton (LTN)",
          cost: 150,
          status: "BOOKED",
          payment: "PAID",
          confirmationCode: "W6K3PZ",
          links: [booking("https://wizzair.com"), confirmation("https://wizzair.com/en-gb/my-bookings")],
        },
      ],
    },
  ],
};

// ---------------------------------------------------------------------------
// 3. Multi-day hiking trek: Tour du Mont Blanc
// ---------------------------------------------------------------------------
const stage = (day: number, title: string, notes: string): SeedItem => ({
  category: "ACTIVITY",
  title,
  start: [day],
  cost: 0,
  status: "NOT_NEEDED",
  notes,
});

const tmb: SeedTrip = {
  ownerEmail: "sophie@example.com",
  slugSuffix: "tmb8stages",
  coverImageUrl: unsplash("photo-1600417145424-85b4254fe4b1"),
  title: "Tour du Mont Blanc: 8 stages, 3 countries",
  types: ["HIKING"],
  visibility: "PUBLIC",
  description:
    "Anticlockwise TMB from Chamonix through France, Italy and Switzerland, sleeping in refuges and village gîtes with half board. Shortened to 8 walking days by finishing at Argentière. Book huts in January; they fill fast for July.",
  startDate: "2027-07-03",
  endDate: "2027-07-13",
  currency: "EUR",
  budget: 1500,
  travellers: 1,
  items: [
    {
      category: "FLIGHT",
      title: "Return flights to Geneva",
      provider: "easyJet",
      start: [0, "08:10"],
      end: [10, "19:40"],
      from: "London Gatwick (LGW)",
      to: "Geneva (GVA)",
      cost: 180,
      status: "BOOKED",
      payment: "PAID",
      confirmationCode: "EZY4R9KD",
      links: [booking("https://www.easyjet.com"), confirmation("https://www.easyjet.com/en/manage-bookings")],
    },
    {
      category: "GEAR",
      title: "Silk sleeping-bag liner (required in huts)",
      cost: 35,
      status: "TO_BUY",
    },
    {
      category: "GEAR",
      title: "Trekking poles, waterproof jacket, 30 L pack",
      cost: 0,
      status: "HAVE",
      notes: "Already own. Keep the pack under 8 kg including water.",
    },
    {
      category: "FOOD",
      title: "Packed lunches from huts (~€14/day)",
      cost: 112,
      status: "NOT_NEEDED",
      payment: "PAY_ON_ARRIVAL",
      notes: "Order the evening before.",
    },
    {
      category: "OTHER",
      title: "Cash: euros and Swiss francs",
      cost: 0,
      notes: "Several refuges are cash only. There's an ATM in Courmayeur and in Champex.",
    },
    {
      category: "OTHER",
      title: "Mountain rescue cover (Alpenverein membership)",
      cost: 65,
      status: "BOUGHT",
      links: [info("https://www.alpenverein.at/portal/service/versicherung/")],
    },
  ],
  stops: [
    {
      name: "Chamonix",
      region: "Haute-Savoie",
      country: "France",
      countryCode: "FR",
      lat: 45.9237,
      lng: 6.8694,
      days: [0, 1],
      notes: "Buy gas, snacks and blister plasters here. The Office de Haute Montagne has trail conditions.",
      items: [
        {
          category: "TRANSPORT",
          title: "Shared shuttle Geneva Airport → Chamonix",
          start: [0, "11:30"],
          end: [0, "13:00"],
          from: "Geneva Airport",
          to: "Chamonix",
          cost: 35,
          status: "BOOKED",
          payment: "PAID",
          confirmationCode: "SHT-20931",
        },
        {
          category: "ACCOMMODATION",
          title: "Hostel bunk in Chamonix (1 night)",
          start: [0, "15:00"],
          end: [1, "08:00"],
          cost: 45,
          status: "BOOKED",
          payment: "PAID",
          links: [booking("https://www.booking.com")],
        },
        {
          category: "TRANSPORT",
          title: "Bus to Les Houches + Bellevue cable car",
          start: [1, "07:45"],
          cost: 19,
          status: "NOT_NEEDED",
          payment: "PAY_ON_ARRIVAL",
          notes: "The cable car skips the first 800 m climb.",
        },
        stage(1, "Stage 1: Les Houches → Les Contamines", "16 km · +1,000 m / −1,350 m · 6–7 h via Col de Voza and Bionnassay."),
      ],
    },
    {
      name: "Les Contamines-Montjoie",
      region: "Haute-Savoie",
      country: "France",
      countryCode: "FR",
      lat: 45.8217,
      lng: 6.7275,
      days: [1, 2],
      items: [
        {
          category: "ACCOMMODATION",
          title: "Village gîte, half board",
          start: [1],
          end: [2],
          cost: 65,
          status: "BOOKED",
          payment: "PAID",
          confirmationCode: "GITE-0712",
        },
        stage(2, "Stage 2: Les Contamines → Les Chapieux", "18 km · +1,350 m / −950 m · 7–8 h over Col du Bonhomme and Col de la Croix du Bonhomme."),
      ],
    },
    {
      name: "Les Chapieux",
      region: "Savoie",
      country: "France",
      countryCode: "FR",
      lat: 45.6969,
      lng: 6.7339,
      days: [2, 3],
      items: [
        {
          category: "ACCOMMODATION",
          title: "Auberge, half board",
          start: [2],
          end: [3],
          cost: 60,
          status: "BOOKED",
          payment: "PAID",
        },
        stage(3, "Stage 3: Les Chapieux → Rifugio Elisabetta", "15 km · +1,050 m / −400 m · 5–6 h. Cross Col de la Seigne into Italy."),
      ],
    },
    {
      name: "Rifugio Elisabetta",
      region: "Val Veny, Aosta Valley",
      country: "Italy",
      countryCode: "IT",
      lat: 45.7697,
      lng: 6.8278,
      days: [3, 4],
      items: [
        {
          category: "ACCOMMODATION",
          title: "Rifugio Elisabetta dorm, half board",
          start: [3],
          end: [4],
          cost: 62,
          status: "BOOKED",
          payment: "PAY_ON_ARRIVAL",
          notes: "Deposit paid; balance in cash at the hut.",
          privateNotes: "Deposit ref 2027-0411",
        },
        stage(4, "Stage 4: Elisabetta → Courmayeur", "17 km · +500 m / −1,700 m · 6 h via the Mont Favre balcony."),
      ],
    },
    {
      name: "Courmayeur",
      region: "Aosta Valley",
      country: "Italy",
      countryCode: "IT",
      lat: 45.7969,
      lng: 6.969,
      days: [4, 5],
      items: [
        {
          category: "ACCOMMODATION",
          title: "Small hotel in Courmayeur",
          start: [4, "15:00"],
          end: [5, "08:00"],
          cost: 95,
          status: "BOOKED",
          payment: "PAID",
          links: [booking("https://www.booking.com")],
        },
        stage(5, "Stage 5: Courmayeur → Rifugio Bonatti", "12 km · +1,100 m / −300 m · 4–5 h. Best views of the Grandes Jorasses."),
      ],
    },
    {
      name: "Rifugio Bonatti",
      region: "Val Ferret, Aosta Valley",
      country: "Italy",
      countryCode: "IT",
      lat: 45.8436,
      lng: 7.0353,
      days: [5, 6],
      items: [
        {
          category: "ACCOMMODATION",
          title: "Rifugio Bonatti dorm, half board",
          start: [5],
          end: [6],
          cost: 65,
          status: "BOOKED",
          payment: "PAY_ON_ARRIVAL",
        },
        stage(6, "Stage 6: Bonatti → La Fouly", "20 km · +950 m / −1,200 m · 7 h over the Grand Col Ferret into Switzerland."),
      ],
    },
    {
      name: "La Fouly",
      region: "Val Ferret, Valais",
      country: "Switzerland",
      countryCode: "CH",
      lat: 45.9339,
      lng: 7.095,
      days: [6, 7],
      items: [
        {
          category: "ACCOMMODATION",
          title: "Gîte in La Fouly, half board",
          start: [6],
          end: [7],
          cost: 70,
          status: "TO_BOOK",
          payment: "TO_PAY",
        },
        stage(7, "Stage 7: La Fouly → Champex-Lac", "15 km · +700 m / −550 m · 5 h. Easy valley walk and a swim in the lake."),
      ],
    },
    {
      name: "Champex-Lac",
      region: "Valais",
      country: "Switzerland",
      countryCode: "CH",
      lat: 46.0283,
      lng: 7.115,
      days: [7, 8],
      items: [
        {
          category: "ACCOMMODATION",
          title: "Lakeside guesthouse, half board",
          start: [7],
          end: [8],
          cost: 75,
          status: "TO_BOOK",
          payment: "TO_PAY",
        },
        stage(8, "Stage 8: Champex → Trient (Bovine route)", "16 km · +700 m / −1,000 m · 6 h. Fenêtre d'Arpette is the harder alternative in good weather."),
      ],
    },
    {
      name: "Trient",
      region: "Valais",
      country: "Switzerland",
      countryCode: "CH",
      lat: 46.0567,
      lng: 6.9933,
      days: [8, 9],
      items: [
        {
          category: "ACCOMMODATION",
          title: "Auberge in Trient, half board",
          start: [8],
          end: [9],
          cost: 70,
          status: "TO_BOOK",
          payment: "TO_PAY",
        },
        stage(9, "Stage 9: Trient → Argentière, bus to Chamonix", "14 km · +1,000 m / −1,100 m · 6 h via Col de Balme, back into France."),
      ],
    },
    {
      name: "Chamonix",
      region: "Haute-Savoie",
      country: "France",
      countryCode: "FR",
      lat: 45.9237,
      lng: 6.8694,
      days: [9, 10],
      items: [
        {
          category: "ACCOMMODATION",
          title: "Hotel in Chamonix (celebration night)",
          start: [9, "16:00"],
          end: [10, "10:00"],
          cost: 110,
          status: "TO_BOOK",
          payment: "TO_PAY",
          links: [booking("https://www.booking.com")],
        },
        {
          category: "TRANSPORT",
          title: "Shared shuttle Chamonix → Geneva Airport",
          start: [10, "14:00"],
          end: [10, "15:30"],
          cost: 35,
          status: "TO_BOOK",
          payment: "TO_PAY",
        },
      ],
    },
  ],
};

// ---------------------------------------------------------------------------
// 4. A private draft, used to check private trips never leak into Explore
// ---------------------------------------------------------------------------
const privateDraft: SeedTrip = {
  ownerEmail: "maya@example.com",
  slugSuffix: "japandraft",
  coverImageUrl: unsplash("photo-1669711675954-ff2581eaedc2"),
  title: "Japan in cherry blossom season (draft)",
  types: ["MULTI_CITY", "CITY_BREAK"],
  visibility: "PRIVATE",
  description: "Rough idea for next spring.",
  startDate: "2027-03-28",
  endDate: "2027-04-08",
  currency: "USD",
  budget: 3500,
  travellers: 1,
  stops: [
    { name: "Tokyo", country: "Japan", countryCode: "JP", lat: 35.6762, lng: 139.6503, days: [0, 5] },
    { name: "Kyoto", country: "Japan", countryCode: "JP", lat: 35.0116, lng: 135.7681, days: [5, 11] },
  ],
  items: [
    { category: "FLIGHT", title: "Flight to Tokyo", cost: 900, status: "TO_BOOK" },
    { category: "TRANSPORT", title: "Shinkansen Tokyo → Kyoto", start: [5], cost: 100, status: "TO_BOOK" },
  ],
};


// ---------------------------------------------------------------------------
// 5–7. Three short public Thailand trips by different travellers. They share
// some plans (the same hostel, cooking class, night train...), which is what
// "Ideas from other travellers" picks up on Maya's trip. Elephant Nature Park
// is in only two of them, so it stays hidden (the rule is 3 travellers).
// ---------------------------------------------------------------------------
const bangkok = { name: "Bangkok", country: "Thailand", countryCode: "TH", lat: 13.7563, lng: 100.5018 };
const chiangMai = { name: "Chiang Mai", country: "Thailand", countryCode: "TH", lat: 18.7883, lng: 98.9853 };
const pai = { name: "Pai", country: "Thailand", countryCode: "TH", lat: 19.3591, lng: 98.4403 };
const lubD = "4 Decho Rd, Silom, Bangkok";
const greenTiger = "10 Sinharat Rd, Chiang Mai";

const aikoThailand: SeedTrip = {
  ownerEmail: "aiko@example.com",
  slugSuffix: "aiko-bkk-cnx",
  title: "Ten days in Bangkok and Chiang Mai",
  types: ["CITY_BREAK", "BACKPACKING"],
  visibility: "PUBLIC",
  description: "First time in Thailand: temples, street food and the night train north.",
  startDate: "2026-12-02",
  endDate: "2026-12-11",
  currency: "USD",
  travellers: 1,
  stops: [
    {
      ...bangkok,
      days: [0, 4],
      items: [
        { category: "ACCOMMODATION", title: "Lub d Bangkok Silom", provider: "Hostelworld", start: [0, "14:00"], end: [4, "11:00"], cost: 4400, currency: "THB", status: "BOOKED", payment: "PAID", address: lubD },
        { category: "ACTIVITY", title: "Grand Palace & Wat Pho", start: [1, "08:30"], cost: 700, currency: "THB", status: "NOT_NEEDED", payment: "PAY_ON_ARRIVAL" },
        { category: "FOOD", title: "Chinatown street food (Yaowarat)", start: [1, "19:00"], cost: 400, currency: "THB", status: "NOT_NEEDED" },
        { category: "TRANSPORT", title: "Night train to Chiang Mai", provider: "State Railway of Thailand", from: "Bangkok Krung Thep Aphiwat", to: "Chiang Mai", start: [4, "18:40"], end: [5, "07:15"], cost: 1450, currency: "THB", status: "BOOKED", payment: "PAID" },
      ],
    },
    {
      ...chiangMai,
      days: [5, 9],
      items: [
        { category: "ACCOMMODATION", title: "Green Tiger House", provider: "Booking.com", start: [5, "14:00"], end: [9, "11:00"], cost: 4800, currency: "THB", status: "BOOKED", payment: "PAY_ON_ARRIVAL", address: greenTiger },
        { category: "ACTIVITY", title: "Thai cooking class", start: [6, "09:00"], cost: 1100, currency: "THB", status: "BOOKED", payment: "PAID" },
        { category: "ACTIVITY", title: "Sunset at Doi Suthep", start: [7, "16:30"], cost: 300, currency: "THB", status: "NOT_NEEDED" },
        { category: "ACTIVITY", title: "Elephant Nature Park", start: [8], cost: 2500, currency: "THB", status: "BOOKED", payment: "PAID" },
      ],
    },
  ],
};

const benThailand: SeedTrip = {
  ownerEmail: "ben@example.com",
  slugSuffix: "ben-bkk-cnx-pai",
  title: "Bangkok, Chiang Mai & Pai for two",
  types: ["BACKPACKING", "MULTI_CITY"],
  visibility: "PUBLIC",
  description: "Twelve days, two of us, north by train and minivan.",
  startDate: "2027-03-05",
  endDate: "2027-03-16",
  currency: "GBP",
  travellers: 2,
  stops: [
    {
      ...bangkok,
      days: [0, 2],
      items: [
        { category: "ACCOMMODATION", title: "Lub d Bangkok Silom (2 nights)", provider: "Booking.com", start: [0, "14:00"], end: [2, "11:00"], cost: 3000, currency: "THB", status: "BOOKED", payment: "PAID", address: lubD },
        { category: "ACTIVITY", title: "Grand Palace and Wat Pho", start: [1, "09:00"], cost: 1400, currency: "THB", status: "NOT_NEEDED", payment: "PAY_ON_ARRIVAL" },
        { category: "FOOD", title: "Chinatown street food", start: [1, "19:30"], cost: 900, currency: "THB", status: "NOT_NEEDED" },
        { category: "TRANSPORT", title: "Night train to Chiang Mai", provider: "State Railway of Thailand", from: "Bangkok Krung Thep Aphiwat", to: "Chiang Mai", start: [2, "18:40"], end: [3, "07:15"], cost: 2900, currency: "THB", status: "BOOKED", payment: "PAID" },
      ],
    },
    {
      ...chiangMai,
      days: [3, 7],
      items: [
        { category: "ACCOMMODATION", title: "Green Tiger House", provider: "Booking.com", start: [3, "14:00"], end: [7, "11:00"], cost: 5200, currency: "THB", status: "BOOKED", payment: "PAID", address: greenTiger },
        { category: "ACTIVITY", title: "Thai Cooking Class (morning)", start: [4, "09:00"], cost: 2200, currency: "THB", status: "BOOKED", payment: "PAID" },
        { category: "ACTIVITY", title: "Sunset at Doi Suthep", start: [5, "16:30"], cost: 600, currency: "THB", status: "NOT_NEEDED" },
        { category: "ACTIVITY", title: "Elephant Nature Park", start: [6], cost: 5000, currency: "THB", status: "BOOKED", payment: "PAID" },
        { category: "TRANSPORT", title: "Minivan Chiang Mai → Pai", from: "Chiang Mai Arcade", to: "Pai", start: [7, "10:30"], cost: 500, currency: "THB", status: "BOOKED", payment: "PAY_ON_ARRIVAL" },
      ],
    },
    {
      ...pai,
      days: [7, 11],
      items: [{ category: "ACTIVITY", title: "Pai Canyon at sunset", start: [8, "17:30"], status: "NOT_NEEDED" }],
    },
  ],
};

const priyaThailand: SeedTrip = {
  ownerEmail: "priya@example.com",
  slugSuffix: "priya-thai-budget",
  title: "Thailand on a budget: Bangkok to the north",
  types: ["BACKPACKING"],
  visibility: "PUBLIC",
  description: "Hostels, night trains and a lot of khao soi, on about €40 a day.",
  startDate: "2027-01-10",
  endDate: "2027-01-22",
  currency: "EUR",
  travellers: 1,
  stops: [
    {
      ...bangkok,
      days: [0, 3],
      items: [
        { category: "ACCOMMODATION", title: "Lub d Bangkok Silom", provider: "Hostelworld", start: [0, "14:00"], end: [3, "11:00"], cost: 3900, currency: "THB", status: "BOOKED", payment: "PAID", address: lubD },
        { category: "ACTIVITY", title: "Grand palace & Wat Pho (go early)", start: [1, "08:00"], cost: 700, currency: "THB", status: "NOT_NEEDED", payment: "PAY_ON_ARRIVAL" },
        { category: "FOOD", title: "Chinatown street food (Yaowarat)", start: [2, "19:00"], cost: 350, currency: "THB", status: "NOT_NEEDED" },
        { category: "TRANSPORT", title: "Night train to Chiang Mai", provider: "State Railway of Thailand", from: "Bangkok Krung Thep Aphiwat", to: "Chiang Mai", start: [3, "18:40"], end: [4, "07:15"], cost: 1450, currency: "THB", status: "BOOKED", payment: "PAID" },
      ],
    },
    {
      ...chiangMai,
      days: [4, 8],
      items: [
        { category: "ACCOMMODATION", title: "Green Tiger House", provider: "Booking.com", start: [4, "14:00"], end: [8, "11:00"], cost: 4600, currency: "THB", status: "BOOKED", payment: "PAY_ON_ARRIVAL", address: greenTiger },
        { category: "ACTIVITY", title: "Thai cooking class", start: [5, "09:00"], cost: 1000, currency: "THB", status: "BOOKED", payment: "PAID" },
        { category: "ACTIVITY", title: "Sunset at Doi Suthep", start: [6, "16:30"], cost: 300, currency: "THB", status: "NOT_NEEDED" },
        { category: "TRANSPORT", title: "Minivan Chiang Mai → Pai", from: "Chiang Mai Arcade", to: "Pai", start: [8, "10:30"], cost: 250, currency: "THB", status: "BOOKED", payment: "PAY_ON_ARRIVAL" },
      ],
    },
    {
      ...pai,
      days: [8, 12],
      items: [{ category: "ACTIVITY", title: "Pai Canyon at sunset", start: [9, "17:30"], status: "NOT_NEEDED" }],
    },
  ],
};

export const SEED_TRIPS: SeedTrip[] = [southeastAsia, europeRail, tmb, privateDraft, aikoThailand, benThailand, priyaThailand];
