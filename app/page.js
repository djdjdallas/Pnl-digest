"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function LandingPage() {
  const [shop, setShop] = useState("");

  const handleConnect = (e) => {
    e.preventDefault();
    let domain = shop.trim();
    if (!domain) return;

    // Add .myshopify.com if not present
    if (!domain.includes(".myshopify.com")) {
      domain = `${domain}.myshopify.com`;
    }

    window.location.href = `/api/auth/shopify?shop=${encodeURIComponent(domain)}`;
  };

  return (
    <div className="min-h-screen bg-white">
      {/* Hero */}
      <section className="max-w-3xl mx-auto px-6 pt-24 pb-16 text-center">
        <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-gray-900 mb-6">
          Your daily Shopify P&L.
          <br />
          No dashboard. $29/mo.
        </h1>
        <p className="text-lg text-gray-600 max-w-xl mx-auto mb-10">
          Most stores pay $300+/mo for analytics they open once a day to check one number. PnL Digest sends that number to your inbox every morning.
        </p>

        <form onSubmit={handleConnect} className="max-w-md mx-auto">
          <div className="flex gap-2">
            <Input
              placeholder="yourstore.myshopify.com"
              value={shop}
              onChange={(e) => setShop(e.target.value)}
              className="flex-1"
            />
            <Button type="submit" size="lg">
              Connect store
            </Button>
          </div>
          <p className="text-xs text-gray-400 mt-3">
            No credit card required to connect. Cancel anytime.
          </p>
        </form>
      </section>

      {/* Features */}
      <section className="max-w-2xl mx-auto px-6 pb-16">
        <div className="space-y-4">
          {[
            "Revenue and order count from yesterday",
            "Estimated gross profit",
            "7-day trend comparison — up or down vs last week",
          ].map((feature, i) => (
            <div key={i} className="flex items-start gap-3">
              <span className="text-green-600 font-bold mt-0.5">&#x2713;</span>
              <span className="text-gray-700">{feature}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Email Preview Mockup */}
      <section className="max-w-xl mx-auto px-6 pb-24">
        <div className="rounded-lg overflow-hidden shadow-xl border border-gray-200">
          {/* Header */}
          <div className="bg-[#111827] px-8 py-6">
            <p className="text-white font-semibold text-base">Demo Store</p>
            <p className="text-gray-400 text-sm">Daily P&L — Monday, January 6</p>
          </div>

          {/* Body */}
          <div className="bg-white px-8 py-6">
            <p className="text-gray-500 text-xs uppercase tracking-wider font-medium mb-1">
              Revenue
            </p>
            <p className="text-5xl font-bold text-gray-900 mb-2">$4,821</p>
            <p className="text-green-600 text-sm font-semibold mb-6">
              &#x25B2; +12.3% vs last week
            </p>

            <hr className="border-gray-200 mb-6" />

            <div className="grid grid-cols-2 gap-6">
              <div>
                <p className="text-gray-500 text-xs uppercase tracking-wider font-medium mb-1">
                  Orders
                </p>
                <p className="text-2xl font-bold text-gray-900">47</p>
                <p className="text-green-600 text-sm font-semibold">
                  &#x25B2; +8.1% vs last week
                </p>
              </div>
              <div>
                <p className="text-gray-500 text-xs uppercase tracking-wider font-medium mb-1">
                  Gross Profit
                </p>
                <p className="text-2xl font-bold text-gray-900">$4,821</p>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="bg-gray-50 px-8 py-4">
            <p className="text-gray-400 text-xs text-center">
              Powered by PnL Digest &middot; Manage preferences
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
