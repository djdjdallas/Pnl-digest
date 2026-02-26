"use client";

import { Suspense, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Label } from "@/components/ui/label";

const TIMEZONES = [
  "Pacific/Midway", "Pacific/Honolulu", "America/Anchorage", "America/Los_Angeles",
  "America/Phoenix", "America/Denver", "America/Chicago", "America/New_York",
  "America/Halifax", "America/St_Johns", "America/Sao_Paulo", "Atlantic/Azores",
  "Europe/London", "Europe/Paris", "Europe/Berlin", "Europe/Helsinki",
  "Europe/Moscow", "Asia/Dubai", "Asia/Karachi", "Asia/Kolkata",
  "Asia/Dhaka", "Asia/Bangkok", "Asia/Shanghai", "Asia/Tokyo",
  "Australia/Sydney", "Pacific/Auckland",
  "UTC",
];

const TIME_OPTIONS = [
  { value: "06:00", label: "6:00 AM" },
  { value: "07:00", label: "7:00 AM" },
  { value: "08:00", label: "8:00 AM" },
  { value: "09:00", label: "9:00 AM" },
  { value: "10:00", label: "10:00 AM" },
];

function OnboardingContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const shopDomain = searchParams.get("shop") || "";
  const defaultTimezone = searchParams.get("tz") || "UTC";

  const [step, setStep] = useState(1);
  const [deliveryMethod, setDeliveryMethod] = useState(null);
  const [destination, setDestination] = useState("");
  const [deliveryTime, setDeliveryTime] = useState("08:00");
  const [timezone, setTimezone] = useState(defaultTimezone);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async () => {
    setLoading(true);
    setError("");

    const body = {
      shop_domain: shopDomain,
      delivery_method: deliveryMethod,
      delivery_time: deliveryTime,
      timezone,
    };

    if (deliveryMethod === "email") {
      body.report_email = destination;
    } else {
      body.slack_webhook_url = destination;
    }

    try {
      const res = await fetch("/api/shops/preferences", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to save preferences");
      }

      router.push(`/onboarding/success?shop=${encodeURIComponent(shopDomain)}&time=${deliveryTime}&tz=${encodeURIComponent(timezone)}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f4f4f5] flex items-center justify-center p-4">
      <Card className="w-full max-w-lg">
        <CardHeader>
          <CardTitle>Set up your daily P&L digest</CardTitle>
          <CardDescription>Step {step} of 3</CardDescription>
        </CardHeader>

        <CardContent>
          {/* Step 1: Delivery Method */}
          {step === 1 && (
            <div className="space-y-4">
              <p className="text-sm text-gray-600 mb-4">
                How would you like to receive your daily report?
              </p>
              <div className="grid grid-cols-2 gap-4">
                <button
                  onClick={() => {
                    setDeliveryMethod("email");
                    setStep(2);
                  }}
                  className={`p-6 rounded-lg border-2 text-center transition-all cursor-pointer hover:border-gray-900 hover:bg-gray-50 ${
                    deliveryMethod === "email"
                      ? "border-gray-900 bg-gray-50"
                      : "border-gray-200"
                  }`}
                >
                  <span className="text-3xl block mb-2">&#x1F4E7;</span>
                  <span className="font-medium">Email</span>
                </button>
                <button
                  onClick={() => {
                    setDeliveryMethod("slack");
                    setStep(2);
                  }}
                  className={`p-6 rounded-lg border-2 text-center transition-all cursor-pointer hover:border-gray-900 hover:bg-gray-50 ${
                    deliveryMethod === "slack"
                      ? "border-gray-900 bg-gray-50"
                      : "border-gray-200"
                  }`}
                >
                  <span className="text-3xl block mb-2">&#x1F4AC;</span>
                  <span className="font-medium">Slack</span>
                </button>
              </div>
            </div>
          )}

          {/* Step 2: Delivery Destination */}
          {step === 2 && (
            <div className="space-y-4">
              {deliveryMethod === "email" ? (
                <>
                  <Label htmlFor="destination">Where should we send your report?</Label>
                  <Input
                    id="destination"
                    type="email"
                    placeholder="you@yourstore.com"
                    value={destination}
                    onChange={(e) => setDestination(e.target.value)}
                  />
                </>
              ) : (
                <>
                  <Label htmlFor="destination">Slack Incoming Webhook URL</Label>
                  <Input
                    id="destination"
                    type="url"
                    placeholder="https://hooks.slack.com/services/..."
                    value={destination}
                    onChange={(e) => setDestination(e.target.value)}
                  />
                  <a
                    href="https://api.slack.com/messaging/webhooks"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm text-blue-600 hover:underline"
                  >
                    How to create a webhook &rarr;
                  </a>
                </>
              )}
            </div>
          )}

          {/* Step 3: Schedule */}
          {step === 3 && (
            <div className="space-y-4">
              <div>
                <Label htmlFor="delivery_time">Send my report at</Label>
                <Select
                  id="delivery_time"
                  value={deliveryTime}
                  onChange={(e) => setDeliveryTime(e.target.value)}
                >
                  {TIME_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </Select>
              </div>

              <div>
                <Label htmlFor="timezone">Timezone</Label>
                <Select
                  id="timezone"
                  value={timezone}
                  onChange={(e) => setTimezone(e.target.value)}
                >
                  {TIMEZONES.map((tz) => (
                    <option key={tz} value={tz}>
                      {tz}
                    </option>
                  ))}
                </Select>
              </div>
            </div>
          )}

          {error && (
            <p className="text-sm text-red-600 mt-4">{error}</p>
          )}
        </CardContent>

        <CardFooter className="flex justify-between">
          {step > 1 && (
            <Button variant="outline" onClick={() => setStep(step - 1)}>
              Back
            </Button>
          )}
          {step === 1 && <div />}

          {step === 2 && (
            <Button
              onClick={() => setStep(3)}
              disabled={!destination}
            >
              Continue
            </Button>
          )}

          {step === 3 && (
            <Button onClick={handleSubmit} disabled={loading}>
              {loading ? "Saving..." : "Finish setup"}
            </Button>
          )}
        </CardFooter>
      </Card>
    </div>
  );
}

export default function OnboardingPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-[#f4f4f5] flex items-center justify-center p-4">
        <p className="text-gray-500">Loading...</p>
      </div>
    }>
      <OnboardingContent />
    </Suspense>
  );
}
