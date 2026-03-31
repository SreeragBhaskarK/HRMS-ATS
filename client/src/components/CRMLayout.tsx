import React, { useState } from "react";
import { useLocation } from "wouter";
import { useAuth } from "@/_core/hooks/useAuth";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import {
  LayoutDashboard,
  Target,
  Building2,
  Video,
  FileText,
  Users,
  Shield,
  ListChecks,
  Settings,
  Layers,
  Activity,
  BarChart2,
  TrendingUp,
  DollarSign,
  Mail,
  BookOpen,
  RefreshCw,
  Bell,
  Eye,
  LogOut,
  Menu,
  X,
  ChevronRight,
  ClipboardList,
  UserCheck,
  CreditCard,
  Kanban,
  Calendar,
  Phone,
  Briefcase,
} from "lucide-react";
import { useImpersonation } from "@/contexts/ImpersonationContext";
import ViewAsDialog from "./ViewAsDialog";

interface NavItem {
  label: string;
  href: string;
  icon: React.ReactNode;
  roles: string[];
  badge?: number;
}

interface NavSection {
  title: string;
  items: NavItem[];
}

const adminNavSections: NavSection[] = [
  {
    title: "MAIN",
    items: [
      {
        label: "Dashboard",
        href: "/admin",
        icon: <LayoutDashboard size={18} />,
        roles: ["admin"],
      },
      {
        label: "Leads",
        href: "/admin/leads",
        icon: <Target size={18} />,
        roles: ["admin"],
      },
      {
        label: "Customers",
        href: "/admin/customers",
        icon: <Building2 size={18} />,
        roles: ["admin"],
      },
      {
        label: "Meetings",
        href: "/admin/meetings",
        icon: <Video size={18} />,
        roles: ["admin"],
      },
      {
        label: "Invoices",
        href: "/admin/invoices",
        icon: <FileText size={18} />,
        roles: ["admin"],
      },
    ],
  },
  {
    title: "USER MANAGEMENT",
    items: [
      {
        label: "Teams",
        href: "/admin/teams",
        icon: <Users size={18} />,
        roles: ["admin"],
      },
      {
        label: "Users",
        href: "/admin/users",
        icon: <Users size={18} />,
        roles: ["admin"],
      },
      {
        label: "Permissions",
        href: "/admin/permissions",
        icon: <Shield size={18} />,
        roles: ["admin"],
      },
      {
        label: "Custom Roles",
        href: "/admin/roles",
        icon: <Shield size={18} />,
        roles: ["admin"],
      },
    ],
  },
  {
    title: "LEAD CONFIGURATION",
    items: [
      {
        label: "Lead Stages",
        href: "/admin/lead-stages",
        icon: <ListChecks size={18} />,
        roles: ["admin"],
      },
      {
        label: "Lead Fields",
        href: "/admin/lead-fields",
        icon: <Settings size={18} />,
        roles: ["admin"],
      },
      {
        label: "Lead Tabs",
        href: "/admin/lead-tabs",
        icon: <Layers size={18} />,
        roles: ["admin"],
      },
      {
        label: "Profile Layout",
        href: "/admin/profile-layout",
        icon: <Settings size={18} />,
        roles: ["admin"],
      },
      {
        label: "Workflow Management",
        href: "/admin/workflow",
        icon: <Kanban size={18} />,
        roles: ["admin"],
      },
    ],
  },
  {
    title: "REPORTS",
    items: [
      {
        label: "Activity Logs",
        href: "/admin/activity-logs",
        icon: <Activity size={18} />,
        roles: ["admin"],
      },
      {
        label: "Reports",
        href: "/admin/reports",
        icon: <BarChart2 size={18} />,
        roles: ["admin"],
      },
      {
        label: "Financial Dashboard",
        href: "/admin/financial",
        icon: <TrendingUp size={18} />,
        roles: ["admin"],
      },
      {
        label: "Recruiter Report",
        href: "/admin/reports/recruiter",
        icon: <Users size={18} />,
        roles: ["admin"],
      },
      {
        label: "Conversion Report",
        href: "/admin/reports/conversion",
        icon: <Target size={18} />,
        roles: ["admin"],
      },
      {
        label: "Revenue Report",
        href: "/admin/reports/revenue",
        icon: <DollarSign size={18} />,
        roles: ["admin"],
      },
      {
        label: "Resume Analytics",
        href: "/admin/analytics",
        icon: <BarChart2 size={18} />,
        roles: ["admin"],
      },
    ],
  },
  {
    title: "EMAIL & CONTRACTS",
    items: [
      {
        label: "Email Templates",
        href: "/email-templates",
        icon: <Mail size={18} />,
        roles: ["admin"],
      },
      {
        label: "Contract Templates",
        href: "/admin/contract-templates",
        icon: <BookOpen size={18} />,
        roles: ["admin"],
      },
    ],
  },
  {
    title: "ATS MODULE",
    items: [
      {
        label: "ATS - Candidates",
        href: "/admin/ats/candidates",
        icon: <Briefcase size={18} />,
        roles: ["admin"],
      },
    ],
  },
  {
    title: "OTHER",
    items: [
      {
        label: "Calendar",
        href: "/admin/calendar",
        icon: <Calendar size={18} />,
        roles: ["admin"],
      },
      {
        label: "Calendar Settings",
        href: "/admin/calendar-settings",
        icon: <Settings size={18} />,
        roles: ["admin"],
      },
      {
        label: "Subscriptions",
        href: "/admin/subscriptions",
        icon: <RefreshCw size={18} />,
        roles: ["admin"],
      },
      {
        label: "Integrations",
        href: "/admin/integration-settings",
        icon: <Settings size={18} />,
        roles: ["admin"],
      },
    ],
  },
];

const navItems: NavItem[] = [
  // Staff
  {
    label: "Dashboard",
    href: "/staff",
    icon: <LayoutDashboard size={18} />,
    roles: ["staff"],
  },
  {
    label: "Email Templates",
    href: "/email-templates",
    icon: <Mail size={18} />,
    roles: ["staff"],
  },
  {
    label: "Leads",
    href: "/staff/leads",
    icon: <Target size={18} />,
    roles: ["staff"],
  },
  {
    label: "Customers",
    href: "/staff/customers",
    icon: <Building2 size={18} />,
    roles: ["staff"],
  },
  {
    label: "Tasks",
    href: "/staff/tasks",
    icon: <ClipboardList size={18} />,
    roles: ["staff"],
  },
  {
    label: "Meetings",
    href: "/staff/meetings",
    icon: <Video size={18} />,
    roles: ["staff"],
  },

  // Trainer
  {
    label: "Dashboard",
    href: "/trainer",
    icon: <LayoutDashboard size={18} />,
    roles: ["trainer"],
  },
  {
    label: "My Customers",
    href: "/trainer/customers",
    icon: <UserCheck size={18} />,
    roles: ["trainer"],
  },
  {
    label: "Sessions",
    href: "/trainer/sessions",
    icon: <BookOpen size={18} />,
    roles: ["trainer"],
  },
  {
    label: "Meetings",
    href: "/trainer/meetings",
    icon: <Video size={18} />,
    roles: ["trainer"],
  },

  // Customer
  {
    label: "Dashboard",
    href: "/customer",
    icon: <LayoutDashboard size={18} />,
    roles: ["customer"],
  },
  {
    label: "Invoices",
    href: "/customer/invoices",
    icon: <FileText size={18} />,
    roles: ["customer"],
  },
  {
    label: "Payments",
    href: "/customer/payments",
    icon: <CreditCard size={18} />,
    roles: ["customer"],
  },
  {
    label: "Meetings",
    href: "/customer/meetings",
    icon: <Video size={18} />,
    roles: ["customer"],
  },

  // Shared
  {
    label: "Kanban Board",
    href: "/kanban",
    icon: <Kanban size={18} />,
    roles: ["admin", "staff"],
  },
  {
    label: "Calendar",
    href: "/calendar",
    icon: <Calendar size={18} />,
    roles: ["admin", "staff", "trainer"],
  },
  {
    label: "Call Logs",
    href: "/call-logs",
    icon: <Phone size={18} />,
    roles: ["admin", "staff"],
  },
];

const roleColors: Record<string, string> = {
  admin: "bg-red-500",
  staff: "bg-green-600",
  trainer: "bg-green-500",
  customer: "bg-purple-500",
};

const roleLabels: Record<string, string> = {
  admin: "Admin",
  staff: "Staff",
  trainer: "Trainer",
  customer: "Customer",
};

export function CRMLayout({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const [location, navigate] = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [showViewAs, setShowViewAs] = useState(false);
  const { isImpersonating } = useImpersonation();
  const [expandedSection, setExpandedSection] = useState<string | null>("MAIN");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    if (typeof window !== "undefined") {
      return localStorage.getItem("sidebarCollapsed") === "true";
    }
    return false;
  });

  const toggleSection = (sectionTitle: string) => {
    setExpandedSection(expandedSection === sectionTitle ? null : sectionTitle);
  };

  const toggleSidebarCollapse = () => {
    const newState = !sidebarCollapsed;
    setSidebarCollapsed(newState);
    localStorage.setItem("sidebarCollapsed", String(newState));
  };

  const unreadCount = 0;

  const role = user?.role ?? "customer";
  const filteredNav = navItems.filter(item => item.roles.includes(role));

  const isActive = (href: string) => {
    if (
      href === "/admin" ||
      href === "/staff" ||
      href === "/trainer" ||
      href === "/customer"
    ) {
      return location === href || location === "/";
    }
    return location.startsWith(href);
  };

  const SidebarContent = () => (
    <div className="flex flex-col h-full">
      {/* Logo */}
      <div className="px-5 py-4 border-b border-sidebar-border">
        <img
          src="https://d2xsxph8kpxj0f.cloudfront.net/310519663458080451/PU9Hy9fdb5LgMbYBgjtgQB/Companylogo_bba84062.webp"
          alt="ClassBoxes"
          className="h-10 w-auto object-contain"
        />
      </div>

      {/* User Info */}
      <div className="px-4 py-3 border-b border-sidebar-border">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-sidebar-primary/30 flex items-center justify-center flex-shrink-0">
            <span className="text-sidebar-foreground text-sm font-semibold">
              {user?.name?.charAt(0)?.toUpperCase() ?? "U"}
            </span>
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-sidebar-foreground text-sm font-medium truncate">
              {user?.name ?? "User"}
            </div>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span
                className={`w-1.5 h-1.5 rounded-full ${roleColors[role]}`}
              />
              <span className="text-sidebar-foreground/60 text-xs">
                {roleLabels[role]}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <ScrollArea className="flex-1 px-0 py-3 overflow-hidden">
        <nav className="space-y-0.5 px-4 pr-3">
          {role === "admin"
            ? // Admin: Render sections with collapsible dropdowns
              adminNavSections.map(section => (
                <div key={section.title} className="mb-1">
                  <button
                    onClick={() => toggleSection(section.title)}
                    className="w-full flex items-center justify-between px-3 py-2 text-xs font-semibold text-sidebar-foreground/50 uppercase tracking-wider hover:text-sidebar-foreground/70 transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      <span className="flex-shrink-0">
                        {section.items[0]?.icon}
                      </span>
                      <span>{section.title}</span>
                    </div>
                    <ChevronRight
                      size={14}
                      className={`transition-transform ${
                        expandedSection === section.title ? "rotate-90" : ""
                      }`}
                    />
                  </button>
                  {expandedSection === section.title && (
                    <div className="space-y-0.5 mt-1">
                      {section.items.map(item => (
                        <button
                          key={item.href}
                          onClick={() => {
                            navigate(item.href);
                            setSidebarOpen(false);
                          }}
                          className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-all ${
                            isActive(item.href)
                              ? "bg-sidebar-primary text-sidebar-primary-foreground font-medium"
                              : "text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                          }`}
                        >
                          <span className="flex-shrink-0">{item.icon}</span>
                          <span className="flex-1 text-left">{item.label}</span>
                          {item.badge ? (
                            <Badge
                              variant="secondary"
                              className="text-xs h-5 min-w-5 flex items-center justify-center bg-sidebar-primary/20 text-sidebar-primary-foreground"
                            >
                              {item.badge}
                            </Badge>
                          ) : null}
                          {isActive(item.href) && (
                            <ChevronRight
                              size={14}
                              className="flex-shrink-0 opacity-60"
                            />
                          )}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ))
            : // Other roles: Render flat list
              filteredNav.map(item => (
                <button
                  key={item.href}
                  onClick={() => {
                    navigate(item.href);
                    setSidebarOpen(false);
                  }}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-all ${
                    isActive(item.href)
                      ? "bg-sidebar-primary text-sidebar-primary-foreground font-medium"
                      : "text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                  }`}
                >
                  <span className="flex-shrink-0">{item.icon}</span>
                  <span className="flex-1 text-left">{item.label}</span>
                  {item.badge ? (
                    <Badge
                      variant="secondary"
                      className="text-xs h-5 min-w-5 flex items-center justify-center bg-sidebar-primary/20 text-sidebar-primary-foreground"
                    >
                      {item.badge}
                    </Badge>
                  ) : null}
                  {isActive(item.href) && (
                    <ChevronRight
                      size={14}
                      className="flex-shrink-0 opacity-60"
                    />
                  )}
                </button>
              ))}
        </nav>
        <div className="h-px" />
      </ScrollArea>

      {/* Bottom Actions */}
      <div className="px-3 py-3 border-t border-sidebar-border space-y-0.5">
        <button
          onClick={() => {
            navigate("/notifications");
            setSidebarOpen(false);
          }}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground transition-all"
        >
          <Bell size={18} />
          <span className="flex-1 text-left">Notifications</span>
          {unreadCount > 0 && (
            <Badge className="text-xs h-5 min-w-5 flex items-center justify-center bg-red-500 text-white border-0">
              {unreadCount}
            </Badge>
          )}
        </button>
        {role === "admin" && (
          <button
            onClick={() => setShowViewAs(true)}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-all ${
              isImpersonating
                ? "bg-amber-500/20 text-amber-400 font-medium"
                : "text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
            }`}
          >
            <Eye size={18} />
            <span className="flex-1 text-left">View As</span>
            {isImpersonating && (
              <span className="text-xs bg-amber-500 text-white px-1.5 py-0.5 rounded-full">
                ON
              </span>
            )}
          </button>
        )}
        <button
          onClick={() => logout()}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground transition-all"
        >
          <LogOut size={18} />
          <span className="flex-1 text-left">Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex h-screen bg-background">
      {/* Desktop Sidebar */}
      <div
        className={`hidden md:flex border-r border-sidebar-border bg-sidebar transition-all duration-300 ease-in-out ${
          sidebarCollapsed ? "md:w-20" : "md:w-64"
        }`}
      >
        <div className="flex flex-col w-full">
          {/* Collapse Button */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-sidebar-border">
            {!sidebarCollapsed && (
              <img
                src="https://d2xsxph8kpxj0f.cloudfront.net/310519663458080451/PU9Hy9fdb5LgMbYBgjtgQB/Companylogo_bba84062.webp"
                alt="ClassBoxes"
                className="h-8 w-auto object-contain"
              />
            )}
            <button
              onClick={toggleSidebarCollapse}
              className="p-1.5 hover:bg-sidebar-accent rounded-lg transition-colors ml-auto"
              title={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            >
              {sidebarCollapsed ? (
                <ChevronRight size={18} />
              ) : (
                <ChevronRight size={18} className="rotate-180" />
              )}
            </button>
          </div>
          {/* Sidebar Content */}
          <div
            className={`flex-1 overflow-hidden ${sidebarCollapsed ? "hidden" : ""}`}
          >
            <SidebarContent />
          </div>
          {/* Collapsed View */}
          {sidebarCollapsed && (
            <div className="flex flex-col items-center gap-2 px-2 py-3 flex-1 overflow-y-auto">
              {adminNavSections.map(section =>
                section.items.slice(0, 1).map(item => (
                  <button
                    key={item.href}
                    onClick={() => {
                      navigate(item.href);
                    }}
                    className={`p-2 rounded-lg transition-all tooltip-trigger ${
                      isActive(item.href)
                        ? "bg-sidebar-primary text-sidebar-primary-foreground"
                        : "text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                    }`}
                    title={section.title}
                  >
                    {item.icon}
                  </button>
                ))
              )}
            </div>
          )}
        </div>
      </div>

      {/* Mobile Sidebar */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 md:hidden">
          <div
            className="absolute inset-0 bg-black/50"
            onClick={() => setSidebarOpen(false)}
          />
          <div className="absolute left-0 top-0 bottom-0 w-64 bg-sidebar border-r border-sidebar-border z-50">
            <SidebarContent />
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Top Bar */}
        <div className="h-16 border-b border-border bg-background flex items-center justify-between px-4 md:px-6">
          <div className="flex items-center gap-4">
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="md:hidden p-2 hover:bg-accent rounded-lg transition-colors"
            >
              {sidebarOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
            <h1 className="text-lg font-semibold">CRM Portal</h1>
          </div>
          <div className="flex items-center gap-4">
            <button
              onClick={() => navigate("/notifications")}
              className="relative p-2 hover:bg-accent rounded-lg transition-colors"
            >
              <Bell size={20} />
              {unreadCount > 0 && (
                <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full" />
              )}
            </button>
          </div>
        </div>

        {/* Page Content */}
        <div className="flex-1 overflow-auto">{children}</div>
      </div>

      {/* View As Dialog */}
      {showViewAs && (
        <ViewAsDialog open={showViewAs} onClose={() => setShowViewAs(false)} />
      )}
    </div>
  );
}
