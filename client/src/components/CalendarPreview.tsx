import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Calendar, Clock, MapPin, Users } from "lucide-react";
import { useState, useEffect } from "react";

interface CalendarEvent {
  id: string;
  title: string;
  start: string;
  end: string;
  description?: string;
  location?: string;
  attendees?: string[];
}

export default function CalendarPreview() {
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Fetch upcoming events from Google Calendar
    const fetchEvents = async () => {
      try {
        setIsLoading(true);
        // For now, show mock data - in production this would fetch from Google Calendar API
        const mockEvents: CalendarEvent[] = [
          {
            id: "1",
            title: "Team Meeting",
            start: new Date(Date.now() + 86400000).toISOString(),
            end: new Date(Date.now() + 90000000).toISOString(),
            location: "Conference Room A",
            attendees: ["John Doe", "Jane Smith"],
          },
          {
            id: "2",
            title: "Client Call",
            start: new Date(Date.now() + 172800000).toISOString(),
            end: new Date(Date.now() + 176400000).toISOString(),
            description: "Quarterly review",
          },
          {
            id: "3",
            title: "Project Review",
            start: new Date(Date.now() + 259200000).toISOString(),
            end: new Date(Date.now() + 262800000).toISOString(),
            location: "Zoom",
          },
        ];
        setEvents(mockEvents);
        setError(null);
      } catch (err) {
        setError("Failed to load calendar events");
        console.error(err);
      } finally {
        setIsLoading(false);
      }
    };

    fetchEvents();
  }, []);

  const formatTime = (dateString: string) => {
    return new Date(dateString).toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
    });
  };

  return (
    <Card className="col-span-1">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Calendar className="text-blue-600" size={20} />
          Upcoming Events
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {isLoading ? (
          <div className="flex items-center justify-center h-32">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          </div>
        ) : error ? (
          <div className="text-sm text-red-600 p-4 bg-red-50 rounded-lg">
            {error}
          </div>
        ) : events.length === 0 ? (
          <div className="text-sm text-muted-foreground p-4 text-center">
            No upcoming events
          </div>
        ) : (
          <div className="space-y-3">
            {events.slice(0, 3).map((event) => (
              <div
                key={event.id}
                className="border border-border rounded-lg p-3 hover:bg-accent transition-colors"
              >
                <div className="font-semibold text-sm text-foreground mb-1">
                  {event.title}
                </div>

                <div className="space-y-1 text-xs text-muted-foreground">
                  <div className="flex items-center gap-2">
                    <Clock size={14} />
                    <span>
                      {formatDate(event.start)} at {formatTime(event.start)}
                    </span>
                  </div>

                  {event.location && (
                    <div className="flex items-center gap-2">
                      <MapPin size={14} />
                      <span>{event.location}</span>
                    </div>
                  )}

                  {event.attendees && event.attendees.length > 0 && (
                    <div className="flex items-center gap-2">
                      <Users size={14} />
                      <span>{event.attendees.length} attendees</span>
                    </div>
                  )}
                </div>
              </div>
            ))}

            {events.length > 3 && (
              <div className="text-xs text-muted-foreground text-center pt-2 border-t border-border">
                +{events.length - 3} more events
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
