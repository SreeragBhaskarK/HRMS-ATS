import { useState } from "react";
import { useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";
import { Mail, Lock, ArrowRight, Loader2 } from "lucide-react";

// Role-based redirect mapping
const getRoleRedirectPath = (role: string): string => {
  switch (role) {
    case "admin":
      return "/admin";
    case "staff":
      return "/staff";
    case "trainer":
      return "/trainer";
    case "customer":
      return "/customer";
    default:
      return "/";
  }
};

export default function Login() {
  const [, setLocation] = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [forgotEmail, setForgotEmail] = useState("");

  const utils = trpc.useUtils();

  const loginMutation = trpc.auth.loginWithEmailPassword.useMutation({
    onSuccess: async () => {
      toast.success("Login successful!");

      // Wait a moment for session to be established
      await new Promise(resolve => setTimeout(resolve, 1000));

      // Fetch user data to get role for redirect
      try {
        const user = await utils.auth.me.fetch();
        console.log("User data fetched:", user);
        if (user && user.role) {
          const redirectPath = getRoleRedirectPath(user.role);
          console.log("Redirecting to:", redirectPath);
          setLocation(redirectPath);
        } else {
          console.log("No user role found, redirecting to dashboard");
          setLocation("/dashboard");
        }
      } catch (error) {
        console.error("Failed to fetch user data:", error);
        // Fallback to dashboard on error
        setLocation("/dashboard");
      }
    },
    onError: error => {
      toast.error(error.message || "Login failed");
    },
  });

  const forgotPasswordMutation = trpc.auth.requestPasswordReset.useMutation({
    onSuccess: () => {
      toast.success(
        "If an account exists with this email, a reset link has been sent"
      );
      setShowForgotPassword(false);
      setForgotEmail("");
    },
    onError: error => {
      toast.error(error.message || "Failed to request password reset");
    },
  });

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!email || !password) {
      toast.error("Please enter both email and password");
      return;
    }

    setIsLoading(true);
    try {
      await loginMutation.mutateAsync({ email, password });
    } finally {
      setIsLoading(false);
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!forgotEmail) {
      toast.error("Please enter your email address");
      return;
    }

    await forgotPasswordMutation.mutateAsync({ email: forgotEmail });
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 p-4">
      <div className="w-full max-w-md">
        {/* Logo and Title */}
        <div className="text-center mb-8">
          <div className="flex justify-center mb-4">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center shadow-lg">
              <svg width="40" height="40" viewBox="0 0 32 32" fill="none">
                <path
                  d="M8 24L16 8L24 24"
                  stroke="white"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M10.5 19H21.5"
                  stroke="white"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />
              </svg>
            </div>
          </div>
          <h1 className="text-3xl font-bold text-white mb-2">CRM Portal</h1>
          <p className="text-green-200">Manage your business relationships</p>
        </div>

        {/* Login Card */}
        {!showForgotPassword ? (
          <Card className="bg-white shadow-2xl border-0">
            <CardHeader className="space-y-1">
              <CardTitle className="text-2xl">Sign In</CardTitle>
              <p className="text-sm text-gray-600">
                Enter your credentials to access the CRM
              </p>
            </CardHeader>
            <CardContent className="space-y-6">
              <form onSubmit={handleLogin} className="space-y-4">
                {/* Email Field */}
                <div className="space-y-2">
                  <Label htmlFor="email" className="text-gray-700 font-medium">
                    Email Address
                  </Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-3 w-5 h-5 text-gray-400" />
                    <Input
                      id="email"
                      type="email"
                      placeholder="you@example.com"
                      value={email}
                      onChange={e => setEmail(e.target.value)}
                      className="pl-10 h-11 border-gray-200"
                      disabled={isLoading}
                    />
                  </div>
                </div>

                {/* Password Field */}
                <div className="space-y-2">
                  <Label
                    htmlFor="password"
                    className="text-gray-700 font-medium"
                  >
                    Password
                  </Label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-3 w-5 h-5 text-gray-400" />
                    <Input
                      id="password"
                      type="password"
                      placeholder="Enter your password"
                      value={password}
                      onChange={e => setPassword(e.target.value)}
                      className="pl-10 h-11 border-gray-200"
                      disabled={isLoading}
                    />
                  </div>
                </div>

                {/* Forgot Password Link */}
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => setShowForgotPassword(true)}
                    className="text-sm text-green-600 hover:text-green-700 font-medium"
                  >
                    Forgot password?
                  </button>
                </div>

                {/* Login Button */}
                <Button
                  type="submit"
                  className="w-full h-11 bg-green-600 hover:bg-green-700 text-white font-semibold gap-2"
                  disabled={isLoading}
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Signing in...
                    </>
                  ) : (
                    <>
                      Sign In
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </Button>
              </form>

              {/* Help Text */}
              <p className="text-center text-sm text-gray-600">
                Don't have an account?{" "}
                <span className="text-gray-700 font-medium">
                  Contact your administrator to create one
                </span>
              </p>
            </CardContent>
          </Card>
        ) : (
          /* Forgot Password Card */
          <Card className="bg-white shadow-2xl border-0">
            <CardHeader className="space-y-1">
              <CardTitle className="text-2xl">Reset Password</CardTitle>
              <p className="text-sm text-gray-600">
                Enter your email address and we'll send you a password reset
                link
              </p>
            </CardHeader>
            <CardContent className="space-y-6">
              <form onSubmit={handleForgotPassword} className="space-y-4">
                {/* Email Field */}
                <div className="space-y-2">
                  <Label
                    htmlFor="forgot-email"
                    className="text-gray-700 font-medium"
                  >
                    Email Address
                  </Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-3 w-5 h-5 text-gray-400" />
                    <Input
                      id="forgot-email"
                      type="email"
                      placeholder="you@example.com"
                      value={forgotEmail}
                      onChange={e => setForgotEmail(e.target.value)}
                      className="pl-10 h-11 border-gray-200"
                      disabled={forgotPasswordMutation.isPending}
                    />
                  </div>
                </div>

                {/* Send Button */}
                <Button
                  type="submit"
                  className="w-full h-11 bg-green-600 hover:bg-green-700 text-white font-semibold"
                  disabled={forgotPasswordMutation.isPending}
                >
                  {forgotPasswordMutation.isPending ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin mr-2" />
                      Sending...
                    </>
                  ) : (
                    "Send Reset Link"
                  )}
                </Button>

                {/* Back Button */}
                <Button
                  type="button"
                  variant="outline"
                  className="w-full h-11"
                  onClick={() => setShowForgotPassword(false)}
                >
                  Back to Login
                </Button>
              </form>
            </CardContent>
          </Card>
        )}

        {/* Footer */}
        <p className="text-center text-sm text-green-200 mt-8">
          © 2026 CRM Portal. All rights reserved.
        </p>
      </div>
    </div>
  );
}
