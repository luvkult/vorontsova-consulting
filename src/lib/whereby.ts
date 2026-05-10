// Whereby REST API client — minimal POST /v1/meetings.
// Free dev tier: 2000 participant-min/month, enough for ВКР-демо.
// Source: docs.whereby.com/whereby-101/using-the-rest-api (verified 2026-05-07).
//
// Returned roomUrl is live until endDate (+1h grace), Whereby auto-cleanups
// the meeting within 24h after endDate. We persist roomUrl in BookingSlot.

const API_BASE = "https://api.whereby.dev/v1";
const apiKey = process.env.WHEREBY_API_KEY ?? "";

export const wherebyConfigured = !!apiKey;

export type CreateMeetingArgs = {
  startAt: Date;
  endAt: Date;
  topic?: string;
};

export type CreateMeetingResult = {
  meetingId: string;
  roomUrl: string;
  startDate: string;
  endDate: string;
  mocked?: boolean;
};

export async function createMeeting(args: CreateMeetingArgs): Promise<CreateMeetingResult> {
  if (!wherebyConfigured) {
    // Mock URL is intentional in dev; in production it would 404 on Whereby.
    if (process.env.NODE_ENV === "production") {
      throw new Error("[whereby] WHEREBY_API_KEY is not set on the server");
    }
    const id = `mock_meeting_${args.startAt.getTime()}`;
    return {
      meetingId: id,
      roomUrl: `https://example.whereby.com/mock-${id.slice(-10)}`,
      startDate: args.startAt.toISOString(),
      endDate: args.endAt.toISOString(),
      mocked: true,
    };
  }

  const body = {
    startDate: args.startAt.toISOString(),
    endDate: args.endAt.toISOString(),
    fields: ["hostRoomUrl"],
    roomNamePrefix: "vika-",
  };

  const res = await fetch(`${API_BASE}/meetings`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const txt = await res.text();
    throw new Error(`[whereby] create meeting failed ${res.status}: ${txt}`);
  }
  const data = (await res.json()) as {
    meetingId: string;
    roomUrl: string;
    startDate: string;
    endDate: string;
  };
  return {
    meetingId: data.meetingId,
    roomUrl: data.roomUrl,
    startDate: data.startDate,
    endDate: data.endDate,
  };
}
