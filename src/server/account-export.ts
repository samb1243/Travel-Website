import "server-only";
import { db } from "@/lib/db";
import { APP_NAME } from "@/lib/brand";

/**
 * Everything we hold about one person, as one JSON-ready object (Profile →
 * Download or delete). Their account, sign-ins and settings, and every trip
 * they own or plan, as they see it in the app. Left out: their password (only
 * a scrambled form is stored anyway), secret link tokens, other people's email
 * addresses and own packing lists and entry notes, and the bytes of photos and
 * documents (listed, with where to get them).
 */
export async function buildAccountExport(userId: string, siteUrl: string) {
  const user = await db.user.findUniqueOrThrow({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      email: true,
      emailVerified: true,
      image: true,
      homeCurrency: true,
      passportCountry: true,
      colors: true,
      emailReminders: true,
      activityEmails: true,
      defaultVisibility: true,
      showNamePublicly: true,
      hour12: true,
      imperialUnits: true,
      packingList: true,
      termsAcceptedAt: true,
      createdAt: true,
      updatedAt: true,
      accounts: { select: { providerId: true, createdAt: true } },
      sessions: { select: { createdAt: true, expiresAt: true, ipAddress: true, userAgent: true }, orderBy: { createdAt: "desc" } },
      uploads: { select: { id: true, contentType: true, width: true, height: true, createdAt: true }, orderBy: { createdAt: "asc" } },
      savedTrips: { select: { createdAt: true, trip: { select: { title: true, slug: true } } } },
      calendarFeeds: { select: { tripId: true, createdAt: true, revokedAt: true } },
      familyLinks: { select: { tripId: true, createdAt: true, revokedAt: true } },
      remindersSent: { select: { key: true, sentAt: true }, orderBy: { sentAt: "asc" } },
    },
  });

  const trips = await db.trip.findMany({
    where: { OR: [{ ownerId: userId }, { members: { some: { userId } } }] },
    orderBy: { createdAt: "asc" },
    select: {
      id: true,
      ownerId: true,
      owner: { select: { name: true } },
      slug: true,
      title: true,
      types: true,
      description: true,
      coverImageUrl: true,
      startDate: true,
      endDate: true,
      visibility: true,
      currency: true,
      budget: true,
      travellers: true,
      copiedFromTitle: true,
      copiedFromAuthor: true,
      publishedAt: true,
      createdAt: true,
      updatedAt: true,
      members: { select: { createdAt: true, user: { select: { id: true, name: true } } } },
      stops: {
        orderBy: { position: "asc" },
        select: {
          id: true,
          position: true,
          name: true,
          region: true,
          country: true,
          countryCode: true,
          lat: true,
          lng: true,
          arriveOn: true,
          departOn: true,
          notes: true,
        },
      },
      items: {
        orderBy: [{ stopId: "asc" }, { position: "asc" }],
        select: {
          id: true,
          stopId: true,
          category: true,
          title: true,
          provider: true,
          startAt: true,
          endAt: true,
          allDay: true,
          fromPlace: true,
          toPlace: true,
          cost: true,
          currency: true,
          status: true,
          payment: true,
          address: true,
          imageUrl: true,
          confirmationCode: true,
          notes: true,
          privateNotes: true,
          paidById: true,
          splitWith: true,
          createdById: true,
          createdAt: true,
          updatedAt: true,
          links: { orderBy: { position: "asc" }, select: { kind: true, label: true, url: true } },
          documents: { select: { id: true, name: true, contentType: true, size: true, uploadedById: true, createdAt: true } },
          comments: { orderBy: { createdAt: "asc" }, select: { authorId: true, body: true, createdAt: true } },
        },
      },
      // Your own packing list and the group's shared things, not other people's own lists
      packing: {
        where: { OR: [{ ownerId: userId }, { ownerId: null }] },
        select: { name: true, category: true, quantity: true, packed: true, ownerId: true, bringerId: true, createdAt: true },
      },
      expenses: {
        orderBy: { spentOn: "asc" },
        select: { amount: true, currency: true, category: true, note: true, spentOn: true, paidById: true, splitWith: true, createdById: true, createdAt: true },
      },
      settlements: { select: { fromId: true, toId: true, amount: true, currency: true, createdAt: true } },
      countryEntries: { where: { userId }, select: { countryCode: true, done: true, notes: true, updatedAt: true } },
      activity: {
        where: { actorId: userId },
        orderBy: { createdAt: "asc" },
        select: { kind: true, subject: true, createdAt: true },
      },
    },
  });

  return {
    about: `Your ${APP_NAME} data, as of the time below. Trips include everything you can see on them in the app. People are referred to by id; "people" on each trip says who is who. Photos you uploaded and booking documents are listed, not included: open the links, or download documents from each booking.`,
    exportedAt: new Date().toISOString(),
    site: siteUrl,
    account: {
      id: user.id,
      name: user.name,
      email: user.email,
      emailVerified: user.emailVerified,
      profilePhoto: user.image,
      homeCurrency: user.homeCurrency,
      passportCountry: user.passportCountry,
      colours: user.colors,
      emails: { reminders: user.emailReminders, groupUpdates: user.activityEmails },
      tripPrivacy: { newTripsStart: user.defaultVisibility.toLowerCase(), showNameOnSharedTrips: user.showNamePublicly },
      timeAndUnits: { times: user.hour12 ? "12-hour" : "24-hour", units: user.imperialUnits ? "miles and °F" : "km and °C" },
      savedPackingList: user.packingList,
      termsAcceptedAt: user.termsAcceptedAt,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
      signInMethods: user.accounts.map((a) => ({ method: a.providerId === "credential" ? "email and password" : a.providerId, since: a.createdAt })),
      signedInDevices: user.sessions,
    },
    uploadedPhotos: user.uploads.map((u) => ({ ...u, url: `${siteUrl}/img/${u.id}` })),
    savedTrips: user.savedTrips.map((s) => ({ title: s.trip.title, url: `${siteUrl}/t/${s.trip.slug}`, savedAt: s.createdAt })),
    calendarLinks: user.calendarFeeds,
    familyLinks: user.familyLinks,
    emailsSent: user.remindersSent,
    trips: trips.map(({ owner, members, activity, ...t }) => ({
      ...t,
      yourRole: t.ownerId === userId ? "owner" : "planner",
      people: [
        { id: t.ownerId, name: owner.name, role: "owner" },
        ...members.map((m) => ({ id: m.user.id, name: m.user.name, role: "planner", joinedAt: m.createdAt })),
      ],
      yourActivity: activity,
    })),
  };
}
