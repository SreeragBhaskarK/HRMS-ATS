import { CRMLayout } from "@/components/CRMLayout";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Calendar,
  Clock,
  MapPin,
  Users,
  ChevronLeft,
  ChevronRight,
  X,
} from "lucide-react";
import { useState, useEffect } from "react";
import { toast } from "sonner";

interface CalendarEvent {
  id: string;
  title: string;
  start: string;
  end: string;
  description?: string;
  location?: string;
  attendees?: string[];
  color?: string;
}

interface EventFormData {
  title: string;
  description: string;
  location: string;
  startTime: string;
  endTime: string;
  visibility: "public" | "private" | "shared";
  attendees: string[];
  meetingType: "in-person" | "zoom" | "hybrid";
  zoomLink?: string;
  autoGenerateZoom: boolean;
}

export default function AdminCalendar() {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState<EventFormData>({
    title: "",
    description: "",
    location: "",
    startTime: "09:00",
    endTime: "10:00",
    visibility: "private",
    attendees: [],
    meetingType: "in-person",
    zoomLink: "",
    autoGenerateZoom: true,
  });
  const [attendeeInput, setAttendeeInput] = useState("");

  useEffect(() => {
    // Fetch calendar events
    const fetchEvents = async () => {
      try {
        setIsLoading(true);
        // Mock data - in production this would fetch from Google Calendar API
        const mockEvents: CalendarEvent[] = [
          {
            id: "1",
            title: "Team Meeting",
            start: new Date(Date.now() + 86400000).toISOString(),
            end: new Date(Date.now() + 90000000).toISOString(),
            location: "Conference Room A",
            attendees: ["John Doe", "Jane Smith", "Mike Johnson"],
            color: "bg-blue-100 border-blue-300",
          },
          {
            id: "2",
            title: "Client Call",
            start: new Date(Date.now() + 172800000).toISOString(),
            end: new Date(Date.now() + 176400000).toISOString(),
            description: "Quarterly review with Acme Corp",
            color: "bg-green-100 border-green-300",
          },
          {
            id: "3",
            title: "Project Review",
            start: new Date(Date.now() + 259200000).toISOString(),
            end: new Date(Date.now() + 262800000).toISOString(),
            location: "Zoom",
            attendees: ["Team Lead", "Project Manager"],
            color: "bg-purple-100 border-purple-300",
          },
          {
            id: "4",
            title: "Budget Planning",
            start: new Date(Date.now() + 345600000).toISOString(),
            end: new Date(Date.now() + 349200000).toISOString(),
            description: "Q2 2026 Budget Review",
            color: "bg-orange-100 border-orange-300",
          },
        ];
        setEvents(mockEvents);
      } catch (err) {
        console.error("Failed to load events:", err);
      } finally {
        setIsLoading(false);
      }
    };

    fetchEvents();
  }, []);

  const getDaysInMonth = (date: Date) => {
    return new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  };

  const getFirstDayOfMonth = (date: Date) => {
    return new Date(date.getFullYear(), date.getMonth(), 1).getDay();
  };

  const formatTime = (dateString: string) => {
    return new Date(dateString).toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      weekday: "long",
      month: "long",
      day: "numeric",
    });
  };

  const monthName = currentDate.toLocaleString("en-US", {
    month: "long",
    year: "numeric",
  });

  const daysInMonth = getDaysInMonth(currentDate);
  const firstDay = getFirstDayOfMonth(currentDate);
  const days = Array.from({ length: daysInMonth }, (_, i) => i + 1);
  const emptyDays = Array.from({ length: firstDay }, (_, i) => i);

  const getEventsForDate = (day: number) => {
    const dateStr = new Date(
      currentDate.getFullYear(),
      currentDate.getMonth(),
      day
    ).toDateString();
    return events.filter(e => new Date(e.start).toDateString() === dateStr);
  };

  const handlePrevMonth = () => {
    setCurrentDate(
      new Date(currentDate.getFullYear(), currentDate.getMonth() - 1)
    );
  };

  const handleNextMonth = () => {
    setCurrentDate(
      new Date(currentDate.getFullYear(), currentDate.getMonth() + 1)
    );
  };

  const handleDateClick = (day: number) => {
    const date = new Date(
      currentDate.getFullYear(),
      currentDate.getMonth(),
      day
    );
    setSelectedDate(date);
    setIsModalOpen(true);
    // Reset form
    setFormData({
      title: "",
      description: "",
      location: "",
      startTime: "09:00",
      endTime: "10:00",
      visibility: "private",
      attendees: [],
      meetingType: "in-person",
      zoomLink: "",
      autoGenerateZoom: true,
    });
    setAttendeeInput("");
  };

  const handleAddAttendee = () => {
    if (attendeeInput.trim()) {
      setFormData({
        ...formData,
        attendees: [...formData.attendees, attendeeInput.trim()],
      });
      setAttendeeInput("");
    }
  };

  const handleRemoveAttendee = (index: number) => {
    setFormData({
      ...formData,
      attendees: formData.attendees.filter((_, i) => i !== index),
    });
  };

  const handleCreateEvent = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.title.trim()) {
      toast.error("Event title is required");
      return;
    }

    if (!selectedDate) {
      toast.error("Please select a date");
      return;
    }

    try {
      setIsSubmitting(true);

      // Create new event
      const newEvent: CalendarEvent = {
        id: Date.now().toString(),
        title: formData.title,
        description: formData.description,
        location: formData.location,
        attendees: formData.attendees,
        start: new Date(
          selectedDate.getFullYear(),
          selectedDate.getMonth(),
          selectedDate.getDate(),
          parseInt(formData.startTime.split(":")[0]),
          parseInt(formData.startTime.split(":")[1])
        ).toISOString(),
        end: new Date(
          selectedDate.getFullYear(),
          selectedDate.getMonth(),
          selectedDate.getDate(),
          parseInt(formData.endTime.split(":")[0]),
          parseInt(formData.endTime.split(":")[1])
        ).toISOString(),
        color:
          formData.visibility === "public"
            ? "bg-green-100 border-green-300"
            : formData.visibility === "shared"
              ? "bg-blue-100 border-blue-300"
              : "bg-gray-100 border-gray-300",
      };

      setEvents([...events, newEvent]);
      setIsModalOpen(false);
      toast.success("Event created successfully!");
    } catch (error) {
      console.error("Failed to create event:", error);
      toast.error("Failed to create event");
    } finally {
      setIsSubmitting(false);
    }
  };

  const upcomingEvents = events
    .filter(e => new Date(e.start) >= new Date())
    .sort((a, b) => new Date(a.start).getTime() - new Date(b.start).getTime());

  return (
    <CRMLayout>
      <div className="p-6 space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Calendar</h1>
          <p className="text-muted-foreground text-sm mt-1">
            View and manage your Google Calendar events
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Calendar Grid */}
          <div className="lg:col-span-2">
            <Card>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle>{monthName}</CardTitle>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={handlePrevMonth}
                    >
                      <ChevronLeft size={18} />
                    </Button>
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={handleNextMonth}
                    >
                      <ChevronRight size={18} />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                {isLoading ? (
                  <div className="flex items-center justify-center h-96">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {/* Weekday headers */}
                    <div className="grid grid-cols-7 gap-2 mb-2">
                      {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(
                        day => (
                          <div
                            key={day}
                            className="text-center text-sm font-semibold text-muted-foreground"
                          >
                            {day}
                          </div>
                        )
                      )}
                    </div>

                    {/* Calendar days */}
                    <div className="grid grid-cols-7 gap-2">
                      {emptyDays.map((_, i) => (
                        <div key={`empty-${i}`} className="aspect-square"></div>
                      ))}

                      {days.map(day => {
                        const dayEvents = getEventsForDate(day);
                        const isToday =
                          new Date().toDateString() ===
                          new Date(
                            currentDate.getFullYear(),
                            currentDate.getMonth(),
                            day
                          ).toDateString();

                        return (
                          <div
                            key={day}
                            className={`aspect-square p-2 rounded-lg border cursor-pointer transition-colors ${
                              isToday
                                ? "bg-blue-50 border-blue-300"
                                : "border-border hover:bg-accent"
                            }`}
                            onClick={() => handleDateClick(day)}
                          >
                            <div className="text-sm font-semibold mb-1">
                              {day}
                            </div>
                            {dayEvents.length > 0 && (
                              <div className="text-xs space-y-0.5">
                                {dayEvents.slice(0, 2).map(event => (
                                  <div
                                    key={event.id}
                                    className={`${event.color} px-1 py-0.5 rounded text-xs truncate border`}
                                  >
                                    {event.title}
                                  </div>
                                ))}
                                {dayEvents.length > 2 && (
                                  <div className="text-xs text-muted-foreground">
                                    +{dayEvents.length - 2} more
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Upcoming Events Sidebar */}
          <div>
            <Card className="h-full">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Calendar size={18} />
                  Upcoming Events
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {upcomingEvents.length === 0 ? (
                  <div className="text-sm text-muted-foreground text-center py-8">
                    No upcoming events
                  </div>
                ) : (
                  upcomingEvents.map(event => (
                    <div
                      key={event.id}
                      className={`${event.color} border rounded-lg p-3 space-y-2`}
                    >
                      <div className="font-semibold text-sm">{event.title}</div>

                      <div className="space-y-1 text-xs text-foreground">
                        <div className="flex items-center gap-2">
                          <Clock size={14} />
                          <span>{formatDate(event.start)}</span>
                        </div>

                        <div className="flex items-center gap-2">
                          <Clock size={14} />
                          <span>
                            {formatTime(event.start)} - {formatTime(event.end)}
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
                            <span className="truncate">
                              {event.attendees.join(", ")}
                            </span>
                          </div>
                        )}

                        {event.description && (
                          <div className="text-xs italic mt-2">
                            {event.description}
                          </div>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {/* Event Creation Modal */}
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Create New Event</DialogTitle>
            <DialogDescription>
              {selectedDate &&
                `${selectedDate.toLocaleDateString("en-US", {
                  weekday: "long",
                  month: "long",
                  day: "numeric",
                })}`}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreateEvent} className="space-y-4">
            {/* Event Title */}
            <div>
              <label className="text-sm font-medium">Event Title *</label>
              <Input
                placeholder="Enter event title"
                value={formData.title}
                onChange={e =>
                  setFormData({ ...formData, title: e.target.value })
                }
                required
              />
            </div>

            {/* Description */}
            <div>
              <label className="text-sm font-medium">Description</label>
              <Textarea
                placeholder="Enter event description"
                value={formData.description}
                onChange={e =>
                  setFormData({ ...formData, description: e.target.value })
                }
                rows={3}
              />
            </div>

            {/* Meeting Type */}
            <div>
              <label className="text-sm font-medium">Meeting Type</label>
              <Select
                value={formData.meetingType}
                onValueChange={value =>
                  setFormData({
                    ...formData,
                    meetingType: value as "in-person" | "zoom" | "hybrid",
                  })
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="in-person">In-Person</SelectItem>
                  <SelectItem value="zoom">Zoom Meeting</SelectItem>
                  <SelectItem value="hybrid">
                    Hybrid (In-Person + Zoom)
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Location */}
            <div>
              <label className="text-sm font-medium">Location</label>
              <Input
                placeholder="Enter location (e.g., Conference Room A)"
                value={formData.location}
                onChange={e =>
                  setFormData({ ...formData, location: e.target.value })
                }
              />
            </div>

            {/* Zoom Link Section */}
            {(formData.meetingType === "zoom" ||
              formData.meetingType === "hybrid") && (
              <div className="space-y-3 p-3 bg-blue-50 rounded-lg border border-blue-200">
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="autoGenerateZoom"
                    checked={formData.autoGenerateZoom}
                    onChange={e =>
                      setFormData({
                        ...formData,
                        autoGenerateZoom: e.target.checked,
                      })
                    }
                    className="rounded"
                  />
                  <label
                    htmlFor="autoGenerateZoom"
                    className="text-sm font-medium cursor-pointer"
                  >
                    Auto-generate Zoom Link
                  </label>
                </div>

                {!formData.autoGenerateZoom && (
                  <div>
                    <label className="text-sm font-medium">
                      Zoom Link (Manual)
                    </label>
                    <Input
                      placeholder="https://zoom.us/j/..."
                      value={formData.zoomLink || ""}
                      onChange={e =>
                        setFormData({ ...formData, zoomLink: e.target.value })
                      }
                    />
                  </div>
                )}
              </div>
            )}

            {/* Time */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium">Start Time</label>
                <Input
                  type="time"
                  value={formData.startTime}
                  onChange={e =>
                    setFormData({ ...formData, startTime: e.target.value })
                  }
                />
              </div>
              <div>
                <label className="text-sm font-medium">End Time</label>
                <Input
                  type="time"
                  value={formData.endTime}
                  onChange={e =>
                    setFormData({ ...formData, endTime: e.target.value })
                  }
                />
              </div>
            </div>

            {/* Visibility */}
            <div>
              <label className="text-sm font-medium">Visibility</label>
              <Select
                value={formData.visibility}
                onValueChange={value =>
                  setFormData({
                    ...formData,
                    visibility: value as "public" | "private" | "shared",
                  })
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="private">Private (Only Me)</SelectItem>
                  <SelectItem value="shared">
                    Shared (Selected Staff)
                  </SelectItem>
                  <SelectItem value="public">Public (All Staff)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Attendees */}
            <div>
              <label className="text-sm font-medium">Attendees</label>
              <div className="flex gap-2 mb-2">
                <Input
                  placeholder="Enter attendee email or name"
                  value={attendeeInput}
                  onChange={e => setAttendeeInput(e.target.value)}
                  onKeyPress={e => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAddAttendee();
                    }
                  }}
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleAddAttendee}
                >
                  Add
                </Button>
              </div>
              {formData.attendees.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {formData.attendees.map((attendee, index) => (
                    <div
                      key={index}
                      className="bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm flex items-center gap-2"
                    >
                      {attendee}
                      <button
                        type="button"
                        onClick={() => handleRemoveAttendee(index)}
                        className="hover:text-blue-600"
                      >
                        <X size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsModalOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? "Creating..." : "Create Event"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </CRMLayout>
  );
}
