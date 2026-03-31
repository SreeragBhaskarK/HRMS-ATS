import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import { useAuth } from "./_core/hooks/useAuth";
import { Loader2 } from "lucide-react";
import { getLoginUrl } from "./const";

// Pages
import AdminDashboard from "./pages/admin/AdminDashboard";
import AdminUsers from "./pages/admin/AdminUsers";
import AdminPermissions from "./pages/admin/AdminPermissions";
import AdminLeadStages from "./pages/admin/AdminLeadStages";
import AdminLeads from "./pages/admin/AdminLeads";
import AdminCustomers from "./pages/admin/AdminCustomers";
import AdminInvoices from "./pages/admin/AdminInvoices";
import AdminMeetings from "./pages/admin/AdminMeetings";
import AdminActivityLogs from "./pages/admin/AdminActivityLogs";
import AdminReports from "./pages/admin/AdminReports";
import AdminIntegrations from "./pages/admin/AdminIntegrations";
import AdminIntegrationSettings from "./pages/admin/AdminIntegrationSettings";
import AdminCalendar from "./pages/admin/AdminCalendar";
import CalendarSettings from "./pages/admin/CalendarSettings";
import AdminLeadFields from "./pages/admin/AdminLeadFields";
import AdminLeadTabs from "./pages/admin/AdminLeadTabs";
import AdminProfileLayout from "./pages/admin/AdminProfileLayout";
import AdminFinancialDashboard from "./pages/admin/AdminFinancialDashboard";
import AdminSubscriptions from "./pages/admin/AdminSubscriptions";
import AdminRecruiterPerformance from "./pages/admin/AdminRecruiterPerformance";
import AdminConversionReport from "./pages/admin/AdminConversionReport";
import AdminRevenueReports from "./pages/admin/AdminRevenueReports";
import AdminContractTemplates from "./pages/admin/AdminContractTemplates";
import AdminRoles from "./pages/admin/AdminRoles";
import AdminTeams from "./pages/admin/AdminTeams";
import AdminUserManagement from "./pages/admin/AdminUserManagement";
import AdminAtsCandidates from "./pages/admin/AdminAtsCandidates";
import AtsCandidateDetail from "./pages/admin/AtsCandidateDetail";
import { AdminAnalytics } from "./pages/admin/AdminAnalytics";
import AdminWorkflowManagement from "./pages/admin/AdminWorkflowManagement";
import AdminTeamManagement from "./pages/admin/AdminTeamManagement";
import EmailTemplates from "./pages/EmailTemplates";
import LeadDetail from "./pages/leads/LeadDetail";
import ConvertLeadPage from "./pages/leads/ConvertLeadPage";
import NotificationsPage from "./pages/NotificationsPage";
import { Settings } from "./pages/Settings";

import StaffDashboard from "./pages/staff/StaffDashboard";
import StaffLeads from "./pages/staff/StaffLeads";
import StaffCustomers from "./pages/staff/StaffCustomers";
import StaffTasks from "./pages/staff/StaffTasks";
import StaffMeetings from "./pages/staff/StaffMeetings";

import TrainerDashboard from "./pages/trainer/TrainerDashboard";
import TrainerCustomers from "./pages/trainer/TrainerCustomers";
import TrainerSessions from "./pages/trainer/TrainerSessions";
import TrainerMeetings from "./pages/trainer/TrainerMeetings";

import CustomerDashboard from "./pages/customer/CustomerDashboard";
import CustomerInvoices from "./pages/customer/CustomerInvoices";
import CustomerPayments from "./pages/customer/CustomerPayments";
import CustomerMeetings from "./pages/customer/CustomerMeetings";

import KanbanBoard from "./pages/KanbanBoard";
import CalendarPage from "./pages/CalendarPage";
import CallLogs from "./pages/CallLogs";
import ImpersonationBanner from "./components/ImpersonationBanner";
import Login from "./pages/Login";

function LoginPage() {
  return <Login />;
}

function AppRouter() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!user) {
    return <LoginPage />;
  }

  const role = user.role;

  return (
    <Switch>
      {/* Admin Routes */}
      {role === "admin" && (
        <>
          <Route path="/" component={AdminDashboard} />
          <Route path="/admin" component={AdminDashboard} />
          <Route path="/admin/users" component={AdminUserManagement} />
          <Route path="/admin/permissions" component={AdminPermissions} />
          <Route path="/admin/lead-stages" component={AdminLeadStages} />
          <Route path="/admin/leads" component={AdminLeads} />
          <Route path="/admin/customers" component={AdminCustomers} />
          <Route path="/admin/invoices" component={AdminInvoices} />
          <Route path="/admin/meetings" component={AdminMeetings} />
          <Route path="/admin/activity-logs" component={AdminActivityLogs} />
          <Route path="/admin/reports" component={AdminReports} />
          <Route path="/admin/integrations" component={AdminIntegrations} />
          <Route
            path="/admin/integration-settings"
            component={AdminIntegrationSettings}
          />
          <Route path="/admin/calendar" component={CalendarPage} />
          <Route path="/admin/calendar-settings" component={CalendarSettings} />
          <Route path="/admin/lead-fields" component={AdminLeadFields} />
          <Route path="/admin/lead-tabs" component={AdminLeadTabs} />
          <Route path="/admin/profile-layout" component={AdminProfileLayout} />
          <Route path="/admin/financial" component={AdminFinancialDashboard} />
          <Route path="/admin/subscriptions" component={AdminSubscriptions} />
          <Route
            path="/admin/reports/recruiter"
            component={AdminRecruiterPerformance}
          />
          <Route
            path="/admin/reports/conversion"
            component={AdminConversionReport}
          />
          <Route
            path="/admin/reports/revenue"
            component={AdminRevenueReports}
          />
          <Route path="/admin/analytics" component={AdminAnalytics} />
          <Route path="/admin/workflow" component={AdminWorkflowManagement} />
          <Route
            path="/admin/team-management"
            component={AdminTeamManagement}
          />
          <Route
            path="/admin/contract-templates"
            component={AdminContractTemplates}
          />
          <Route path="/admin/roles" component={AdminRoles} />
          <Route path="/admin/teams" component={AdminTeams} />
          <Route path="/admin/users" component={AdminUserManagement} />
          <Route path="/email-templates" component={EmailTemplates} />
          <Route path="/admin/leads/:id">
            {(params: any) => (
              <LeadDetail
                leadId={parseInt(params.id)}
                backPath="/admin/leads"
              />
            )}
          </Route>
          <Route path="/leads/:id/convert">
            {(params: any) => <ConvertLeadPage params={params} />}
          </Route>
        </>
      )}

      {/* Staff Routes */}
      {role === "staff" && (
        <>
          <Route path="/" component={StaffDashboard} />
          <Route path="/staff" component={StaffDashboard} />
          <Route path="/staff/leads" component={StaffLeads} />
          <Route path="/staff/customers" component={StaffCustomers} />
          <Route path="/staff/tasks" component={StaffTasks} />
          <Route path="/staff/meetings" component={StaffMeetings} />
          <Route path="/staff/leads/:id">
            {(params: any) => (
              <LeadDetail
                leadId={parseInt(params.id)}
                backPath="/staff/leads"
              />
            )}
          </Route>
          <Route path="/leads/:id/convert">
            {(params: any) => <ConvertLeadPage params={params} />}
          </Route>
          <Route path="/email-templates" component={EmailTemplates} />
        </>
      )}

      {/* Trainer Routes */}
      {role === "trainer" && (
        <>
          <Route path="/" component={TrainerDashboard} />
          <Route path="/trainer" component={TrainerDashboard} />
          <Route path="/trainer/customers" component={TrainerCustomers} />
          <Route path="/trainer/sessions" component={TrainerSessions} />
          <Route path="/trainer/meetings" component={TrainerMeetings} />
          <Route path="/trainer/leads/:id">
            {(params: any) => (
              <LeadDetail
                leadId={parseInt(params.id)}
                backPath="/trainer/leads"
              />
            )}
          </Route>
        </>
      )}

      {/* Customer Routes */}
      {role === "customer" && (
        <>
          <Route path="/" component={CustomerDashboard} />
          <Route path="/customer" component={CustomerDashboard} />
          <Route path="/customer/invoices" component={CustomerInvoices} />
          <Route path="/customer/payments" component={CustomerPayments} />
          <Route path="/customer/meetings" component={CustomerMeetings} />
        </>
      )}

      {/* Admin Routes */}
      <Route path="/admin" component={AdminDashboard} />
      <Route path="/admin/ats/candidates" component={AdminAtsCandidates} />
      <Route path="/admin/ats/candidates/:id" component={AtsCandidateDetail} />
      <Route path="/calendar" component={CalendarPage} />
      <Route path="/call-logs" component={CallLogs} />
      <Route path="/notifications" component={NotificationsPage} />
      <Route path="/settings" component={Settings} />

      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="light">
        <TooltipProvider>
          <Toaster />
          <ImpersonationBanner />
          <AppRouter />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
