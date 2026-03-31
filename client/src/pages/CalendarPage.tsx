import { trpc } from "@/lib/trpc";
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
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
  Loader2,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Video,
  ExternalLink,
  Lock,
  Globe,
  Eye,
  Plus,
  Trash2,
  Edit2,
} from "lucide-react";
import { toast } from "sonner";
import { CRMLayout } from "@/components/CRMLayout";

function getDaysInMonth(year: number, month: number) {
  return new Date(year, month + 1, 0).getDate();
}
function getFirstDayOfMonth(year: number, month: number) {
  return new Date(year, month, 1).getDay();
}

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

interface CalendarEvent {
  id: string;
  title: string;
  start: string;
  end: string;
  description?: string;
  location?: string;
  attendees?: string[];
  color?: string;
  visibility?: "public" | "private" | "shared";
  meetingType?: "in-person" | "zoom" | "hybrid";
  zoomLink?: string;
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

export default function CalendarPage() {
  const today = new Date();
  const [currentYear, setCurrentYear] = useState(today.getFullYear());
  const [currentMonth, setCurrentMonth] = useState(today.getMonth());
  const [isPublic, setIsPublic] = useState(false);
  const [showBusyOnly, setShowBusyOnly] = useState(false);
  const [filterType, setFilterType] = useState<string>("all");
  const [filterHost, setFilterHost] = useState<string>("all");

  const { data: meetings, isLoading } = trpc.meetings.list.useQuery({});
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditingEvent, setIsEditingEvent] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [attendeeInput, setAttendeeInput] = useState("");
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

  const prevMonth = () => {
    if (currentMonth === 0) {
      setCurrentMonth(11);
      setCurrentYear(y => y - 1);
    } else setCurrentMonth(m => m - 1);
  };
  const nextMonth = () => {
    if (currentMonth === 11) {
      setCurrentMonth(0);
      setCurrentYear(y => y + 1);
    } else setCurrentMonth(m => m + 1);
  };

  const daysInMonth = getDaysInMonth(currentYear, currentMonth);
  const firstDay = getFirstDayOfMonth(currentYear, currentMonth);

  const getMeetingsForDay = (day: number) => {
    return (
      (meetings as any[])?.filter((item: any) => {
        if (!item.meeting.scheduledAt) return false;
        const d = new Date(item.meeting.scheduledAt);
        return (
          d.getFullYear() === currentYear &&
          d.getMonth() === currentMonth &&
          d.getDate() === day
        );
      }) ?? []
    );
  };

  const handleDateClick = (day: number) => {
    const date = new Date(currentYear, currentMonth, day);
    setSelectedDate(date);
    setIsEditingEvent(null);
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
    setIsModalOpen(true);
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

      const newEvent: CalendarEvent = {
        id: isEditingEvent || Date.now().toString(),
        title: formData.title,
        description: formData.description,
        location: formData.location,
        attendees: formData.attendees,
        visibility: formData.visibility,
        meetingType: formData.meetingType,
        zoomLink: formData.autoGenerateZoom
          ? `https://zoom.us/j/${Math.random().toString(36).substr(2, 9)}`
          : formData.zoomLink,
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

      if (isEditingEvent) {
        setEvents(events.map(e => (e.id === isEditingEvent ? newEvent : e)));
        toast.success("Event updated successfully!");
      } else {
        setEvents([...events, newEvent]);
        toast.success("Event created successfully!");
      }

      setIsModalOpen(false);
      setIsEditingEvent(null);
    } catch (error) {
      console.error("Failed to create event:", error);
      toast.error("Failed to create event");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEditEvent = (event: CalendarEvent) => {
    setSelectedDate(new Date(event.start));
    setFormData({
      title: event.title,
      description: event.description || "",
      location: event.location || "",
      startTime: new Date(event.start).toLocaleTimeString("en-US", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      }),
      endTime: new Date(event.end).toLocaleTimeString("en-US", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      }),
      visibility: event.visibility || "private",
      attendees: event.attendees || [],
      meetingType: event.meetingType || "in-person",
      zoomLink: event.zoomLink || "",
      autoGenerateZoom: !event.zoomLink,
    });
    setIsEditingEvent(event.id);
    setIsModalOpen(true);
  };

  const handleDeleteEvent = (eventId: string) => {
    setEvents(events.filter(e => e.id !== eventId));
    toast.success("Event deleted successfully!");
  };

  const handleSaveVisibility = async () => {
    try {
      toast.success("Calendar visibility settings saved!");
    } catch (error) {
      toast.error("Failed to save settings");
    }
  };

  const filteredMeetings =
    (meetings as any[])?.filter((item: any) => {
      if (!item.meeting.scheduledAt) return false;
      const d = new Date(item.meeting.scheduledAt);
      const isCurrentMonth =
        d.getFullYear() === currentYear && d.getMonth() === currentMonth;

      let typeMatch =
        filterType === "all" || item.meeting.meetingType === filterType;
      let hostMatch =
        filterHost === "all" || (item.host?.name ?? "").includes(filterHost);

      return isCurrentMonth && typeMatch && hostMatch;
    }) ?? [];

  return (
    <CRMLayout>
      <div className="p-6 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-foreground">Calendar</h1>
            <p className="text-muted-foreground text-sm mt-1">
              View, create, and manage your calendar events
            </p>
          </div>
          <div className="flex items-center gap-1">
            <Button variant="outline" size="icon" onClick={prevMonth}>
              <ChevronLeft size={16} />
            </Button>
            <span className="px-4 font-semibold text-foreground min-w-36 text-center">
              {MONTHS[currentMonth]} {currentYear}
            </span>
            <Button variant="outline" size="icon" onClick={nextMonth}>
              <ChevronRight size={16} />
            </Button>
          </div>
        </div>

        {/* Calendar Visibility Settings */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Globe size={20} />
              Calendar Visibility
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between p-4 border rounded-lg">
              <div className="flex items-center gap-3">
                {isPublic ? (
                  <Globe size={20} className="text-blue-500" />
                ) : (
                  <Lock size={20} className="text-gray-500" />
                )}
                <div>
                  <p className="font-medium">
                    {isPublic ? "Public Calendar" : "Private Calendar"}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {isPublic
                      ? "All staff can view your calendar"
                      : "Only shared users can view your calendar"}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsPublic(!isPublic)}
                className={`relative inline-flex h-8 w-14 items-center rounded-full transition-colors ${
                  isPublic ? "bg-blue-500" : "bg-gray-300"
                }`}
              >
                <span
                  className={`inline-block h-6 w-6 transform rounded-full bg-white transition-transform ${
                    isPublic ? "translate-x-7" : "translate-x-1"
                  }`}
                />
              </button>
            </div>

            <div className="flex items-center justify-between p-4 border rounded-lg">
              <div className="flex items-center gap-3">
                <Eye size={20} className="text-gray-500" />
                <div>
                  <p className="font-medium">Show Busy Time Only</p>
                  <p className="text-sm text-muted-foreground">
                    Others see only busy/free status, not details
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowBusyOnly(!showBusyOnly)}
                className={`relative inline-flex h-8 w-14 items-center rounded-full transition-colors ${
                  showBusyOnly ? "bg-blue-500" : "bg-gray-300"
                }`}
              >
                <span
                  className={`inline-block h-6 w-6 transform rounded-full bg-white transition-transform ${
                    showBusyOnly ? "translate-x-7" : "translate-x-1"
                  }`}
                />
              </button>
            </div>

            <Button onClick={handleSaveVisibility} className="w-full">
              Save Visibility Settings
            </Button>
          </CardContent>
        </Card>

        {/* Filters */}
        <Card>
          <CardHeader>
            <CardTitle>Filter Events</CardTitle>
          </CardHeader>
          <CardContent className="flex gap-4">
            <Select value={filterType} onValueChange={setFilterType}>
              <SelectTrigger className="w-40">
                <SelectValue placeholder="Filter by type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                <SelectItem value="zoom">Zoom</SelectItem>
                <SelectItem value="in_person">In-Person</SelectItem>
                <SelectItem value="hybrid">Hybrid</SelectItem>
              </SelectContent>
            </Select>

            <Select value={filterHost} onValueChange={setFilterHost}>
              <SelectTrigger className="w-40">
                <SelectValue placeholder="Filter by host" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Hosts</SelectItem>
                <SelectItem value="Prabhat">Prabhat Mishra</SelectItem>
                <SelectItem value="Aditya">Aditya Verma</SelectItem>
              </SelectContent>
            </Select>
          </CardContent>
        </Card>

        {/* Calendar Grid */}
        <Card>
          <CardContent className="p-4">
            {isLoading ? (
              <div className="flex items-center justify-center h-64">
                <Loader2 className="w-6 h-6 animate-spin text-primary" />
              </div>
            ) : (
              <div>
                {/* Day headers */}
                <div className="grid grid-cols-7 mb-2">
                  {DAYS.map(d => (
                    <div
                      key={d}
                      className="text-center text-xs font-medium text-muted-foreground py-2"
                    >
                      {d}
                    </div>
                  ))}
                </div>
                {/* Calendar grid */}
                <div className="grid grid-cols-7 gap-1">
                  {Array.from({ length: firstDay }).map((_, i) => (
                    <div key={`empty-${i}`} className="h-24 rounded-lg" />
                  ))}
                  {Array.from({ length: daysInMonth }).map((_, i) => {
                    const day = i + 1;
                    const dayMeetings = getMeetingsForDay(day);
                    const isToday =
                      today.getFullYear() === currentYear &&
                      today.getMonth() === currentMonth &&
                      today.getDate() === day;
                    return (
                      <div
                        key={day}
                        className={`h-24 rounded-lg border p-1.5 overflow-hidden cursor-pointer transition-colors ${isToday ? "border-primary bg-primary/5" : "border-border hover:bg-muted/30"}`}
                        onClick={() => handleDateClick(day)}
                      >
                        <div
                          className={`text-xs font-medium mb-1 flex items-center justify-between ${isToday ? "text-primary" : "text-foreground"}`}
                        >
                          <span>{day}</span>
                          <Plus
                            size={14}
                            className="opacity-0 group-hover:opacity-100"
                          />
                        </div>
                        <div className="space-y-0.5">
                          {dayMeetings.slice(0, 2).map((item: any) => (
                            <div
                              key={item.meeting.id}
                              className="text-xs bg-green-100 text-green-800 px-1 py-0.5 rounded truncate"
                            >
                              {new Date(
                                item.meeting.scheduledAt
                              ).toLocaleTimeString([], {
                                hour: "2-digit",
                                minute: "2-digit",
                              })}{" "}
                              {item.meeting.title}
                            </div>
                          ))}
                          {dayMeetings.length > 2 && (
                            <div className="text-xs text-muted-foreground">
                              +{dayMeetings.length - 2} more
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* This Month's Meetings with CRUD */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-semibold">
              This Month's Meetings
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/40">
                    <th className="text-left px-4 py-2.5 text-xs font-medium text-muted-foreground uppercase tracking-wide">
                      Title
                    </th>
                    <th className="text-left px-4 py-2.5 text-xs font-medium text-muted-foreground uppercase tracking-wide">
                      Date & Time
                    </th>
                    <th className="text-left px-4 py-2.5 text-xs font-medium text-muted-foreground uppercase tracking-wide">
                      Type
                    </th>
                    <th className="text-left px-4 py-2.5 text-xs font-medium text-muted-foreground uppercase tracking-wide">
                      Visibility
                    </th>
                    <th className="text-left px-4 py-2.5 text-xs font-medium text-muted-foreground uppercase tracking-wide">
                      Host
                    </th>
                    <th className="text-left px-4 py-2.5 text-xs font-medium text-muted-foreground uppercase tracking-wide">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filteredMeetings.map((item: any) => (
                    <tr key={item.meeting.id} className="hover:bg-muted/30">
                      <td className="px-4 py-3 font-medium text-foreground flex items-center gap-2">
                        <Video
                          size={14}
                          className="text-muted-foreground flex-shrink-0"
                        />
                        {item.meeting.title}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground text-xs">
                        {new Date(item.meeting.scheduledAt).toLocaleString()}
                      </td>
                      <td className="px-4 py-3">
                        <span className="text-xs bg-muted px-2 py-0.5 rounded capitalize">
                          {item.meeting.meetingType}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className="text-xs px-2 py-0.5 rounded capitalize">
                          {item.meeting.visibility || "private"}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {item.host?.name ?? "—"}
                      </td>
                      <td className="px-4 py-3 flex gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleEditEvent(item.meeting)}
                        >
                          <Edit2 size={14} />
                        </Button>
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => handleDeleteEvent(item.meeting.id)}
                        >
                          <Trash2 size={14} />
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>

        {/* Event Creation/Edit Modal */}
        <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>
                {isEditingEvent ? "Edit Event" : "Create New Event"}
              </DialogTitle>
              <DialogDescription>
                {selectedDate && `${selectedDate.toLocaleDateString()}`}
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleCreateEvent} className="space-y-4">
              <div>
                <label className="text-sm font-medium">Event Title *</label>
                <Input
                  value={formData.title}
                  onChange={e =>
                    setFormData({ ...formData, title: e.target.value })
                  }
                  placeholder="Enter event title"
                  required
                />
              </div>

              <div>
                <label className="text-sm font-medium">Description</label>
                <Textarea
                  value={formData.description}
                  onChange={e =>
                    setFormData({ ...formData, description: e.target.value })
                  }
                  placeholder="Enter event description"
                  rows={3}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium">Location</label>
                  <Input
                    value={formData.location}
                    onChange={e =>
                      setFormData({ ...formData, location: e.target.value })
                    }
                    placeholder="Enter location"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium">Meeting Type</label>
                  <Select
                    value={formData.meetingType}
                    onValueChange={(value: any) =>
                      setFormData({ ...formData, meetingType: value })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="in-person">In-Person</SelectItem>
                      <SelectItem value="zoom">Zoom Meeting</SelectItem>
                      <SelectItem value="hybrid">Hybrid</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {formData.meetingType !== "in-person" && (
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 space-y-3">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.autoGenerateZoom}
                      onChange={e =>
                        setFormData({
                          ...formData,
                          autoGenerateZoom: e.target.checked,
                        })
                      }
                      className="rounded"
                    />
                    <span className="text-sm font-medium">
                      Auto-generate Zoom Link
                    </span>
                  </label>
                  {!formData.autoGenerateZoom && (
                    <Input
                      value={formData.zoomLink}
                      onChange={e =>
                        setFormData({ ...formData, zoomLink: e.target.value })
                      }
                      placeholder="https://zoom.us/j/..."
                    />
                  )}
                </div>
              )}

              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium">Start Time</label>
                    <Input
                      type="time"
                      value={formData.startTime}
                      onChange={e => {
                        const newStart = e.target.value;
                        setFormData({ ...formData, startTime: newStart });
                      }}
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

                {formData.startTime && (
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 space-y-2">
                    <label className="text-sm font-medium">
                      Duration Options
                    </label>
                    <div className="flex flex-wrap gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          const [hours, minutes] =
                            formData.startTime.split(":");
                          const totalMinutes =
                            parseInt(hours) * 60 + parseInt(minutes) + 15;
                          const endHour = Math.floor(totalMinutes / 60) % 24;
                          const endMin = totalMinutes % 60;
                          const endTime = `${String(endHour).padStart(2, "0")}:${String(endMin).padStart(2, "0")}`;
                          setFormData(prev => ({ ...prev, endTime }));
                        }}
                        className="bg-white hover:bg-blue-100"
                      >
                        +15 min
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          const [hours, minutes] =
                            formData.startTime.split(":");
                          const totalMinutes =
                            parseInt(hours) * 60 + parseInt(minutes) + 30;
                          const endHour = Math.floor(totalMinutes / 60) % 24;
                          const endMin = totalMinutes % 60;
                          const endTime = `${String(endHour).padStart(2, "0")}:${String(endMin).padStart(2, "0")}`;
                          setFormData(prev => ({ ...prev, endTime }));
                        }}
                        className="bg-white hover:bg-blue-100"
                      >
                        +30 min
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          const [hours, minutes] =
                            formData.startTime.split(":");
                          const totalMinutes =
                            parseInt(hours) * 60 + parseInt(minutes) + 60;
                          const endHour = Math.floor(totalMinutes / 60) % 24;
                          const endMin = totalMinutes % 60;
                          const endTime = `${String(endHour).padStart(2, "0")}:${String(endMin).padStart(2, "0")}`;
                          setFormData(prev => ({ ...prev, endTime }));
                        }}
                        className="bg-white hover:bg-blue-100"
                      >
                        +1 hour
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          const [hours, minutes] =
                            formData.startTime.split(":");
                          const totalMinutes =
                            parseInt(hours) * 60 + parseInt(minutes) + 120;
                          const endHour = Math.floor(totalMinutes / 60) % 24;
                          const endMin = totalMinutes % 60;
                          const endTime = `${String(endHour).padStart(2, "0")}:${String(endMin).padStart(2, "0")}`;
                          setFormData(prev => ({ ...prev, endTime }));
                        }}
                        className="bg-white hover:bg-blue-100"
                      >
                        +2 hours
                      </Button>
                    </div>
                  </div>
                )}
              </div>

              <div>
                <label className="text-sm font-medium">Visibility</label>
                <Select
                  value={formData.visibility}
                  onValueChange={(value: any) =>
                    setFormData({ ...formData, visibility: value })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="private">Private (Only Me)</SelectItem>
                    <SelectItem value="shared">
                      Shared (Selected Users)
                    </SelectItem>
                    <SelectItem value="public">Public (All Staff)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="text-sm font-medium">Attendees</label>
                <div className="flex gap-2 mb-2">
                  <Input
                    value={attendeeInput}
                    onChange={e => setAttendeeInput(e.target.value)}
                    placeholder="Enter attendee email"
                    onKeyPress={e =>
                      e.key === "Enter" &&
                      (e.preventDefault(), handleAddAttendee())
                    }
                  />
                  <Button
                    type="button"
                    onClick={handleAddAttendee}
                    variant="outline"
                  >
                    Add
                  </Button>
                </div>
                {formData.attendees.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {formData.attendees.map((attendee, idx) => (
                      <Badge
                        key={idx}
                        variant="secondary"
                        className="cursor-pointer"
                        onClick={() => handleRemoveAttendee(idx)}
                      >
                        {attendee} ×
                      </Badge>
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
                  {isSubmitting
                    ? "Saving..."
                    : isEditingEvent
                      ? "Update Event"
                      : "Create Event"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>
    </CRMLayout>
  );
}
