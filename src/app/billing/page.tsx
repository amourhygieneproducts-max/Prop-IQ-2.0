
'use client';

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ExternalLink } from "lucide-react";
import Link from "next/link";

// You can easily update your subscription details here
const subscriptionDetails = {
  planName: "PropIQ Pro Plan",
  price: 399,
  managementUrl: "https://buy.stripe.com/5kQ7sL9356vv0Thbuf5J61Q"
};

export default function BillingPage() {
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Billing & Subscription</CardTitle>
          <CardDescription>
            View and manage your subscription details.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between rounded-lg border p-4">
            <div>
              <h3 className="text-lg font-semibold">{subscriptionDetails.planName}</h3>
              <p className="text-sm text-muted-foreground">
                Your current plan includes unlimited access to all features.
              </p>
            </div>
            <div className="text-right">
                <p className="text-2xl font-bold mt-2 sm:mt-0">${subscriptionDetails.price} / month</p>
            </div>
          </div>
          
          <Card>
            <CardHeader>
                <CardTitle className="text-lg">Manage Subscription</CardTitle>
                <CardDescription>
                    You will be redirected to our secure subscription management portal to handle payments, view invoices, or cancel your plan.
                </CardDescription>
            </CardHeader>
            <CardContent>
                <Button asChild>
                    <Link href={subscriptionDetails.managementUrl} target="_blank">
                    Manage Subscription
                    <ExternalLink className="ml-2" />
                    </Link>
                </Button>
            </CardContent>
          </Card>

        </CardContent>
      </Card>
    </div>
  );
}
