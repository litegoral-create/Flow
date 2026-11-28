import type {
  AcademicTask,
  Course,
  GoogleCalendarEvent,
  GoogleCalendarMeta,
} from '../types/academic';
import { buildGoogleCalendarPayload } from '../utils/academic';

const BASE = 'https://www.googleapis.com/calendar/v3';

async function gcalFetch<T>(url: string, token: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });
  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    const msg = errBody?.error?.message || `Google Calendar request failed (${res.status})`;
    throw new Error(msg);
  }
  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

export async function listGoogleCalendars(token: string): Promise<GoogleCalendarMeta[]> {
  const data = await gcalFetch<{
    items?: Array<{
      id: string;
      summary: string;
      primary?: boolean;
      backgroundColor?: string;
      accessRole?: string;
    }>;
  }>(`${BASE}/users/me/calendarList?minAccessRole=writer`, token);

  return (data.items ?? []).map((item) => ({
    id: item.id,
    summary: item.summary,
    primary: Boolean(item.primary),
    backgroundColor: item.backgroundColor,
  }));
}

export async function fetchGoogleCalendarEvents(
  token: string,
  calendarId: string,
  timeMin: Date,
  timeMax: Date
): Promise<GoogleCalendarEvent[]> {
  const params = new URLSearchParams({
    singleEvents: 'true',
    orderBy: 'startTime',
    timeMin: timeMin.toISOString(),
    timeMax: timeMax.toISOString(),
    maxResults: '250',
  });

  const data = await gcalFetch<{
    items?: Array<{
      id: string;
      summary?: string;
      description?: string;
      location?: string;
      htmlLink?: string;
      start?: { dateTime?: string; date?: string };
      end?: { dateTime?: string; date?: string };
    }>;
  }>(`${BASE}/calendars/${encodeURIComponent(calendarId)}/events?${params.toString()}`, token);

  return (data.items ?? [])
    .filter((item) => Boolean(item.start?.dateTime || item.start?.date))
    .map((item) => {
      const allDay = Boolean(item.start?.date && !item.start?.dateTime);
      return {
        id: item.id,
        summary: item.summary || 'Untitled Event',
        description: item.description,
        location: item.location,
        htmlLink: item.htmlLink,
        start: item.start?.dateTime || item.start?.date || '',
        end: item.end?.dateTime || item.end?.date || '',
        allDay,
      };
    });
}

export async function upsertGoogleCalendarTask(
  token: string,
  calendarId: string,
  task: AcademicTask,
  course?: Course
): Promise<string> {
  const payload = buildGoogleCalendarPayload(task, course);

  if (task.googleEventId) {
    const updated = await gcalFetch<{ id: string }>(
      `${BASE}/calendars/${encodeURIComponent(calendarId)}/events/${encodeURIComponent(task.googleEventId)}`,
      token,
      {
        method: 'PUT',
        body: JSON.stringify(payload),
      }
    );
    return updated.id;
  }

  const created = await gcalFetch<{ id: string }>(
    `${BASE}/calendars/${encodeURIComponent(calendarId)}/events`,
    token,
    {
      method: 'POST',
      body: JSON.stringify(payload),
    }
  );
  return created.id;
}

export async function deleteGoogleCalendarEvent(
  token: string,
  calendarId: string,
  eventId: string
): Promise<void> {
  await gcalFetch<void>(
    `${BASE}/calendars/${encodeURIComponent(calendarId)}/events/${encodeURIComponent(eventId)}`,
    token,
    { method: 'DELETE' }
  );
}
