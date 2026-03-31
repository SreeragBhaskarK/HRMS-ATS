import axios from "axios";
import { getIntegrationSettings } from "./db";
import { decryptData } from "./encryption";

const ZOOM_API_BASE = "https://zoom.us/oauth/token";
const ZOOM_API_ENDPOINT = "https://api.zoom.us/v2";

interface ZoomCredentials {
  accountId: string;
  clientId: string;
  clientSecret: string;
}

interface ZoomMeetingResponse {
  id: number;
  uuid: string;
  host_id: string;
  topic: string;
  type: number;
  start_time: string;
  duration: number;
  timezone: string;
  created_at: string;
  join_url: string;
  start_url: string;
  password?: string;
  settings?: {
    auto_recording?: "local" | "cloud" | "none";
    waiting_room?: boolean;
    host_video?: boolean;
    participant_video?: boolean;
  };
}

/**
 * Get Zoom OAuth access token
 */
async function getZoomAccessToken(
  credentials: ZoomCredentials
): Promise<string> {
  try {
    const response = await axios.post(ZOOM_API_BASE, null, {
      params: {
        grant_type: "account_credentials",
        account_id: credentials.accountId,
      },
      auth: {
        username: credentials.clientId,
        password: credentials.clientSecret,
      },
    });

    return response.data.access_token;
  } catch (error) {
    console.error("Failed to get Zoom access token:", error);
    throw new Error("Failed to authenticate with Zoom API");
  }
}

/**
 * Create a Zoom meeting with auto-recording enabled
 */
export async function createZoomMeeting(
  userId: number,
  meetingDetails: {
    topic: string;
    startTime: Date;
    duration: number; // in minutes
    autoRecording?: "local" | "cloud" | "none";
    password?: string;
    waitingRoom?: boolean;
  }
) {
  try {
    // Get Zoom credentials from integration settings
    const settings = await getIntegrationSettings("zoom");
    if (!settings) {
      throw new Error("Zoom not configured");
    }

    let credentials: ZoomCredentials;
    try {
      credentials = decryptData(
        settings.encryptedConfig
      ) as unknown as ZoomCredentials;
    } catch (e) {
      throw new Error("Failed to decrypt Zoom credentials");
    }

    // Get access token
    const accessToken = await getZoomAccessToken(credentials);

    // Create meeting
    const response = await axios.post<ZoomMeetingResponse>(
      `${ZOOM_API_ENDPOINT}/users/${credentials.accountId}/meetings`,
      {
        topic: meetingDetails.topic,
        type: 2, // Scheduled meeting
        start_time: meetingDetails.startTime.toISOString(),
        duration: meetingDetails.duration,
        password: meetingDetails.password || generatePassword(),
        settings: {
          auto_recording: meetingDetails.autoRecording || "cloud",
          waiting_room: meetingDetails.waitingRoom !== false,
          host_video: true,
          participant_video: true,
          meeting_authentication: false,
        },
      },
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
      }
    );

    return {
      meetingId: response.data.id.toString(),
      joinUrl: response.data.join_url,
      startUrl: response.data.start_url,
      passcode: response.data.password || "",
      autoRecording: meetingDetails.autoRecording || "cloud",
      recordingStatus: "not_recorded" as const,
    };
  } catch (error) {
    console.error("Failed to create Zoom meeting:", error);
    throw error;
  }
}

/**
 * Get recording for a meeting
 */
export async function getZoomRecording(meetingId: string) {
  try {
    const settings = await getIntegrationSettings("zoom");
    if (!settings) {
      throw new Error("Zoom not configured");
    }

    let credentials: ZoomCredentials;
    try {
      credentials = decryptData(
        settings.encryptedConfig
      ) as unknown as ZoomCredentials;
    } catch (e) {
      throw new Error("Failed to decrypt Zoom credentials");
    }

    const accessToken = await getZoomAccessToken(credentials);

    const response = await axios.get(
      `${ZOOM_API_ENDPOINT}/meetings/${meetingId}/recordings`,
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      }
    );

    if (
      response.data.recording_files &&
      response.data.recording_files.length > 0
    ) {
      return {
        recordingUrl: response.data.recording_files[0].download_url,
        recordingStatus: "completed" as const,
        recordedAt: response.data.recording_files[0].recording_start,
      };
    }

    return {
      recordingUrl: null,
      recordingStatus: "not_recorded" as const,
    };
  } catch (error) {
    console.error("Failed to get Zoom recording:", error);
    throw error;
  }
}

/**
 * Generate a random 6-digit passcode
 */
function generatePassword(): string {
  return Math.random().toString().slice(2, 8);
}

/**
 * Test Zoom connection
 */
export async function testZoomConnection(): Promise<boolean> {
  try {
    const settings = await getIntegrationSettings("zoom");
    if (!settings) {
      return false;
    }

    let credentials: ZoomCredentials;
    try {
      credentials = decryptData(
        settings.encryptedConfig
      ) as unknown as ZoomCredentials;
    } catch (e) {
      return false;
    }

    // Try to get access token
    await getZoomAccessToken(credentials);
    return true;
  } catch (error) {
    console.error("Zoom connection test failed:", error);
    return false;
  }
}
