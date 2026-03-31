import { useState } from "react";
import { useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, ArrowLeft, CheckCircle2, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import { CRMLayout } from "@/components/CRMLayout";

export default function ConvertLeadPage({
  params,
}: {
  params?: { id: string };
}) {
  const leadId = params ? parseInt(params.id) : 0;
  const [, navigate] = useLocation();
  const [isConverting, setIsConverting] = useState(false);
  const [conversionStatus, setConversionStatus] = useState<
    "pending" | "success" | "error"
  >("pending");
  const [errorMessage, setErrorMessage] = useState("");

  const { data: lead, isLoading } = trpc.leads.getById.useQuery({ id: leadId });

  const convertMutation = trpc.leads.convertToCustomer.useMutation({
    onSuccess: () => {
      setConversionStatus("success");
      toast.success("Lead successfully converted to customer!");
      setTimeout(() => {
        navigate("/admin/leads");
      }, 2000);
    },
    onError: error => {
      setConversionStatus("error");
      setErrorMessage(error.message || "Failed to convert lead");
      toast.error(error.message || "Failed to convert lead");
    },
  });

  const handleConvert = async () => {
    setIsConverting(true);
    try {
      await convertMutation.mutateAsync({ id: leadId });
    } finally {
      setIsConverting(false);
    }
  };

  if (isLoading) {
    return (
      <CRMLayout>
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-8 w-8 animate-spin text-green-600" />
        </div>
      </CRMLayout>
    );
  }

  if (!lead) {
    return (
      <CRMLayout>
        <Card className="border-red-200 bg-red-50">
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <AlertCircle className="h-5 w-5 text-red-600" />
              <p className="text-red-900">Lead not found</p>
            </div>
          </CardContent>
        </Card>
      </CRMLayout>
    );
  }

  const leadData = lead.lead;

  return (
    <CRMLayout>
      <div className="max-w-2xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center gap-3 mb-6">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate(`/leads/${leadId}`)}
            className="text-gray-600 hover:text-gray-900"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Lead
          </Button>
        </div>

        {/* Main Card */}
        <Card className="border-0 shadow-lg">
          <CardHeader className="bg-gradient-to-r from-green-50 to-emerald-50 border-b">
            <CardTitle className="text-2xl font-bold text-gray-900">
              Convert Lead to Customer
            </CardTitle>
            <p className="text-gray-600 mt-2">
              Review the lead information below and confirm the conversion
            </p>
          </CardHeader>

          <CardContent className="pt-8">
            {/* Status Messages */}
            {conversionStatus === "success" && (
              <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-lg flex items-start gap-3">
                <CheckCircle2 className="h-5 w-5 text-green-600 mt-0.5 flex-shrink-0" />
                <div>
                  <p className="font-semibold text-green-900">
                    Conversion Successful!
                  </p>
                  <p className="text-sm text-green-800 mt-1">
                    The lead has been converted to a customer. Redirecting...
                  </p>
                </div>
              </div>
            )}

            {conversionStatus === "error" && (
              <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg flex items-start gap-3">
                <AlertCircle className="h-5 w-5 text-red-600 mt-0.5 flex-shrink-0" />
                <div>
                  <p className="font-semibold text-red-900">
                    Conversion Failed
                  </p>
                  <p className="text-sm text-red-800 mt-1">{errorMessage}</p>
                </div>
              </div>
            )}

            {/* Lead Information Grid */}
            <div className="grid grid-cols-2 gap-6 mb-8">
              {/* Name */}
              <div className="col-span-2 sm:col-span-1">
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide">
                  Name
                </label>
                <p className="text-lg font-semibold text-gray-900 mt-2">
                  {leadData.name}
                </p>
              </div>

              {/* Email */}
              <div className="col-span-2 sm:col-span-1">
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide">
                  Email
                </label>
                <p className="text-lg font-semibold text-gray-900 mt-2">
                  {leadData.email || (
                    <span className="text-gray-400">Not provided</span>
                  )}
                </p>
              </div>

              {/* Phone */}
              <div className="col-span-2 sm:col-span-1">
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide">
                  Phone
                </label>
                <p className="text-lg font-semibold text-gray-900 mt-2">
                  {leadData.phone || (
                    <span className="text-gray-400">Not provided</span>
                  )}
                </p>
              </div>

              {/* Company */}
              <div className="col-span-2 sm:col-span-1">
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide">
                  Company
                </label>
                <p className="text-lg font-semibold text-gray-900 mt-2">
                  {leadData.company || (
                    <span className="text-gray-400">Not provided</span>
                  )}
                </p>
              </div>

              {/* Source */}
              <div className="col-span-2 sm:col-span-1">
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide">
                  Source
                </label>
                <p className="text-lg font-semibold text-gray-900 mt-2">
                  {leadData.source || (
                    <span className="text-gray-400">Not provided</span>
                  )}
                </p>
              </div>

              {/* Value */}
              <div className="col-span-2 sm:col-span-1">
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide">
                  Lead Value
                </label>
                <p className="text-lg font-semibold text-gray-900 mt-2">
                  {leadData.value ? (
                    `$${Number(leadData.value).toLocaleString()}`
                  ) : (
                    <span className="text-gray-400">Not provided</span>
                  )}
                </p>
              </div>
            </div>

            {/* Info Box */}
            <div className="p-4 bg-green-50 border border-green-200 rounded-lg mb-8">
              <p className="text-sm text-green-900">
                <strong>What happens next:</strong> A new customer record will
                be created with the above information. The lead status will be
                marked as "won" and will no longer appear in your open leads
                list. This action cannot be undone.
              </p>
            </div>

            {/* Action Buttons */}
            <div className="flex gap-3 justify-end">
              <Button
                variant="outline"
                onClick={() => navigate(`/leads/${leadId}`)}
                disabled={isConverting || conversionStatus === "success"}
                className="border-gray-300"
              >
                Cancel
              </Button>
              <Button
                onClick={handleConvert}
                disabled={isConverting || conversionStatus !== "pending"}
                className="bg-green-600 hover:bg-green-700 text-white"
              >
                {isConverting ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Converting...
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="h-4 w-4 mr-2" />
                    Confirm Conversion
                  </>
                )}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </CRMLayout>
  );
}
