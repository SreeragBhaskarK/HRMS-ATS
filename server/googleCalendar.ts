import { google } from "googleapis";
import { getIntegrationSettings } from "./db";

const calendar = google.calendar("v3");

/**
 * Get authenticated Google Calendar client for a user
 */
export async function getGoogleCalendarClient(userId: number) {
  const settings = await getIntegrationSettings("google_calendar");
  if (!settings) {
    throw new Error("Google Calendar not configured");
  }

  const config = settings.config as any;
  const oauth2Client = new google.auth.OAuth2(
    config.clientId,
    config.clientSecret,
    config.redirectUrl
  );

  // In production, you'd fetch the user's access token from the database
  // For now, we'll use the admin's credentials
  oauth2Client.setCredentials({
    access_token: config.accessToken,
    refresh_token: config.refreshToken,
  });

  return oauth2Client;
}

/**
 * Fetch events from Google Calendar for a date range
 */
export async function fetchGoogleCalendarEvents(
  userId: number,
  startDate: Date,
  endDate: Date
) {
  try {
    const auth = await getGoogleCalendarClient(userId);

    const response = await calendar.events.list({
      auth,
      calendarId: "primary",
      timeMin: startDate.toISOString(),
      timeMax: endDate.toISOString(),
      singleEvents: true,
      orderBy: "startTime",
    });

    return response.data.items || [];
  } catch (error) {
    console.error("Failed to fetch Google Calendar events:", error);
    throw error;
  }
}

/**
 * Create an event in Google Calendar
 */
export async function createGoogleCalendarEvent(
  userId: number,
  event: {
    title: string;
    description?: string;
    startTime: Date;
    endTime: Date;
    location?: string;
    attendees?: string[];
  }
) {
  try {
    const auth = await getGoogleCalendarClient(userId);

    const googleEvent = {
      summary: event.title,
      description: event.description,
      location: event.location,
      start: {
        dateTime: event.startTime.toISOString(),
        timeZone: "UTC",
      },
      end: {
        dateTime: event.endTime.toISOString(),
        timeZone: "UTC",
      },
      attendees: event.attendees?.map(email => ({ email })),
    };

    const response = await calendar.events.insert({
      auth,
      calendarId: "primary",
      requestBody: googleEvent,
    });

    return response.data;
  } catch (error) {
    console.error("Failed to create Google Calendar event:", error);
    throw error;
  }
}

/**
 * Update an event in Google Calendar
 */
export async function updateGoogleCalendarEvent(
  userId: number,
  eventId: string,
  event: {
    title?: string;
    description?: string;
    startTime?: Date;
    endTime?: Date;
    location?: string;
    attendees?: string[];
  }
) {
  try {
    const auth = await getGoogleCalendarClient(userId);

    // First, get the existing event
    const existingEvent = await calendar.events.get({
      auth,
      calendarId: "primary",
      eventId,
    });

    // Merge updates
    const updatedEvent = {
      ...existingEvent.data,
      summary: event.title || existingEvent.data.summary,
      description: event.description || existingEvent.data.description,
      location: event.location || existingEvent.data.location,
      start: event.startTime
        ? {
            dateTime: event.startTime.toISOString(),
            timeZone: "UTC",
          }
        : existingEvent.data.start,
      end: event.endTime
        ? {
            dateTime: event.endTime.toISOString(),
            timeZone: "UTC",
          }
        : existingEvent.data.end,
      attendees: event.attendees?.map(email => ({ email })),
    };

    const response = await calendar.events.update({
      auth,
      calendarId: "primary",
      eventId,
      requestBody: updatedEvent,
    });

    return response.data;
  } catch (error) {
    console.error("Failed to update Google Calendar event:", error);
    throw error;
  }
}

/**
 * Delete an event from Google Calendar
 */
export async function deleteGoogleCalendarEvent(
  userId: number,
  eventId: string
) {
  try {
    const auth = await getGoogleCalendarClient(userId);

    await calendar.events.delete({
      auth,
      calendarId: "primary",
      eventId,
    });

    return true;
  } catch (error) {
    console.error("Failed to delete Google Calendar event:", error);
    throw error;
  }
}
