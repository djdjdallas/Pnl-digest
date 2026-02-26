"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

function SuccessContent() {
  const searchParams = useSearchParams();
  const shopDomain = searchParams.get("shop") || "";
  const time = searchParams.get("time") || "08:00";
  const tz = searchParams.get("tz") || "UTC";

  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  const formatTime = (t) => {
    const [h] = t.split(":");
    const hour = parseInt(h, 10);
    const ampm = hour >= 12 ? "PM" : "AM";
    const display = hour > 12 ? hour - 12 : hour;
    return `${display}:00 ${ampm}`;
  };

  const handleSendTest = async () => {
    setSending(true);
    setError("");

    try {
      const res = await fetch(
        `/api/reports/send-test?shop=${encodeURIComponent(shopDomain)}`,
        { method: "POST" }
      );

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to send test report");
      }

      setSent(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f4f4f5] flex items-center justify-center p-4">
      <Card className="w-full max-w-lg text-center">
        <CardHeader>
          <CardTitle>You&#39;re all set.</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <p className="text-gray-600">
            Your first report arrives tomorrow at{" "}
            <span className="font-semibold text-gray-900">{formatTime(time)}</span>{" "}
            <span className="text-gray-500">{tz}</span>.
          </p>

          {!sent ? (
            <Button
              onClick={handleSendTest}
              disabled={sending}
              size="lg"
              className="w-full"
            >
              {sending ? "Sending..." : "Send a test report now"}
            </Button>
          ) : (
            <p className="text-green-600 font-medium">
              Test report sent! Check your inbox or Slack.
            </p>
          )}

          {error && <p className="text-sm text-red-600">{error}</p>}
        </CardContent>
      </Card>
    </div>
  );
}

export default function OnboardingSuccessPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-[#f4f4f5] flex items-center justify-center p-4">
        <p className="text-gray-500">Loading...</p>
      </div>
    }>
      <SuccessContent />
    </Suspense>
  );
}
