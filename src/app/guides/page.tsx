
'use client';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { ExternalLink } from "lucide-react";

const realEstateSites = [
  { name: "realestate.co.nz", url: "https://www.realestate.co.nz/", description: "New Zealand's most comprehensive property website." },
  { name: "Trade Me Property", url: "https://www.trademe.co.nz/a/property", description: "One of the largest platforms for buying, selling, and renting." },
  { name: "OneRoof", url: "https://www.oneroof.co.nz/", description: "Property estimates, market trends, and listings." },
];

const officialGuides = [
  { name: "Settled.govt.nz (REA)", url: "https://www.settled.govt.nz/", description: "The Real Estate Authority's guide for buyers and sellers." },
  { name: "Tenancy Services", url: "https://www.tenancy.govt.nz/", description: "Official information on renting and tenancy laws." },
  { name: "Quotable Value (QV)", url: "https://www.qv.co.nz/", description: "Property valuation and data services for New Zealand." },
];

const marketNews = [
    { name: "Interest.co.nz Property", url: "https://www.interest.co.nz/property", description: "In-depth property news, analysis, and mortgage rates." },
    { name: "CoreLogic NZ", url: "https://www.corelogic.co.nz/news-research", description: "Leading provider of property data and market insights." },
];


export default function GuidesPage() {
  return (
    <div className="space-y-8">
      <Card>
        <CardHeader>
          <CardTitle>Real Estate Guides & Resources</CardTitle>
          <CardDescription>
            A curated list of major real estate websites, official guides, and market news for New Zealand.
          </CardDescription>
        </CardHeader>
      </Card>
      
      <GuideSection title="Major Real Estate Sites" links={realEstateSites} />
      <GuideSection title="Official Guides & Information" links={officialGuides} />
      <GuideSection title="Market News & Insights" links={marketNews} />

    </div>
  );
}

const GuideSection = ({ title, links }: { title: string, links: { name: string, url: string, description: string }[] }) => (
    <Card>
        <CardHeader>
            <CardTitle className="text-xl">{title}</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-2">
            {links.map(link => (
                <Card key={link.name}>
                    <CardHeader>
                        <CardTitle className="text-lg">{link.name}</CardTitle>
                        <CardDescription>{link.description}</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Button asChild>
                            <Link href={link.url} target="_blank" rel="noopener noreferrer">
                                Visit Site <ExternalLink className="ml-2" />
                            </Link>
                        </Button>
                    </CardContent>
                </Card>
            ))}
        </CardContent>
    </Card>
);
