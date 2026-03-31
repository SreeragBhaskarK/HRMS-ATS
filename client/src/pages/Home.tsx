import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Loader2, Users, TrendingUp, Zap, BarChart3 } from "lucide-react";
import { getLoginUrl } from "@/const";
import { Streamdown } from "streamdown";
import { useEffect } from "react";

/**
 * Homepage with SEO optimization
 * Keywords: CRM, lead management, customer relationship management, sales pipeline, business management
 */
export default function Home() {
  let { user, loading, error, isAuthenticated, logout } = useAuth();

  // Update page title for better SEO
  useEffect(() => {
    document.title =
      "CRM Application - Business Management & Lead Management Software";
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-slate-50 to-slate-100">
      {/* Hero Section */}
      <section className="px-4 py-16 md:py-24 text-center">
        <h1 className="text-4xl md:text-5xl font-bold text-slate-900 mb-4">
          CRM Application
        </h1>
        <p className="text-xl text-slate-600 mb-8 max-w-2xl mx-auto">
          Powerful lead management and customer relationship management software
          to streamline your sales pipeline and grow your business.
        </p>
        {!isAuthenticated && (
          <Button
            onClick={() => (window.location.href = getLoginUrl())}
            className="bg-blue-600 hover:bg-blue-700 text-white px-8 py-3 text-lg"
          >
            Get Started
          </Button>
        )}
      </section>

      {/* Features Section */}
      <section className="px-4 py-16 max-w-6xl mx-auto w-full">
        <h2 className="text-3xl font-bold text-slate-900 mb-12 text-center">
          Key Features for Lead Management
        </h2>

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
          {/* Feature 1 */}
          <div className="bg-white rounded-lg p-6 shadow-md hover:shadow-lg transition">
            <Users className="w-12 h-12 text-blue-600 mb-4" />
            <h3 className="text-lg font-semibold text-slate-900 mb-2">
              Customer Management
            </h3>
            <p className="text-slate-600">
              Organize and manage all your customer relationships in one
              centralized platform.
            </p>
          </div>

          {/* Feature 2 */}
          <div className="bg-white rounded-lg p-6 shadow-md hover:shadow-lg transition">
            <TrendingUp className="w-12 h-12 text-green-600 mb-4" />
            <h3 className="text-lg font-semibold text-slate-900 mb-2">
              Sales Pipeline Tracking
            </h3>
            <p className="text-slate-600">
              Track leads through your sales pipeline with real-time visibility
              and analytics.
            </p>
          </div>

          {/* Feature 3 */}
          <div className="bg-white rounded-lg p-6 shadow-md hover:shadow-lg transition">
            <Zap className="w-12 h-12 text-yellow-600 mb-4" />
            <h3 className="text-lg font-semibold text-slate-900 mb-2">
              Workflow Automation
            </h3>
            <p className="text-slate-600">
              Automate repetitive tasks and streamline your business management
              processes.
            </p>
          </div>

          {/* Feature 4 */}
          <div className="bg-white rounded-lg p-6 shadow-md hover:shadow-lg transition">
            <BarChart3 className="w-12 h-12 text-purple-600 mb-4" />
            <h3 className="text-lg font-semibold text-slate-900 mb-2">
              Advanced Analytics
            </h3>
            <p className="text-slate-600">
              Get insights into your sales performance with comprehensive
              reporting and dashboards.
            </p>
          </div>
        </div>
      </section>

      {/* Benefits Section */}
      <section className="px-4 py-16 bg-white">
        <div className="max-w-4xl mx-auto">
          <h2 className="text-3xl font-bold text-slate-900 mb-8 text-center">
            Why Choose Our CRM Solution
          </h2>

          <div className="space-y-6">
            <div className="flex gap-4">
              <div className="flex-shrink-0 w-6 h-6 rounded-full bg-blue-600 flex items-center justify-center text-white font-bold">
                ✓
              </div>
              <div>
                <h3 className="font-semibold text-slate-900 mb-2">
                  Comprehensive Lead Management
                </h3>
                <p className="text-slate-600">
                  Capture, organize, and nurture leads efficiently with our
                  intuitive lead management system.
                </p>
              </div>
            </div>

            <div className="flex gap-4">
              <div className="flex-shrink-0 w-6 h-6 rounded-full bg-blue-600 flex items-center justify-center text-white font-bold">
                ✓
              </div>
              <div>
                <h3 className="font-semibold text-slate-900 mb-2">
                  Real-Time Business Intelligence
                </h3>
                <p className="text-slate-600">
                  Make data-driven decisions with real-time dashboards and
                  business management analytics.
                </p>
              </div>
            </div>

            <div className="flex gap-4">
              <div className="flex-shrink-0 w-6 h-6 rounded-full bg-blue-600 flex items-center justify-center text-white font-bold">
                ✓
              </div>
              <div>
                <h3 className="font-semibold text-slate-900 mb-2">
                  Seamless Integration
                </h3>
                <p className="text-slate-600">
                  Integrate with your existing tools and platforms for a unified
                  customer relationship management experience.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="px-4 py-16 text-center">
        <h2 className="text-3xl font-bold text-slate-900 mb-4">
          Ready to Transform Your Sales Process?
        </h2>
        <p className="text-lg text-slate-600 mb-8">
          Start managing your leads and customers more effectively today.
        </p>
        {!isAuthenticated && (
          <Button
            onClick={() => (window.location.href = getLoginUrl())}
            className="bg-blue-600 hover:bg-blue-700 text-white px-8 py-3 text-lg"
          >
            Sign In to Your CRM
          </Button>
        )}
      </section>
    </div>
  );
}
