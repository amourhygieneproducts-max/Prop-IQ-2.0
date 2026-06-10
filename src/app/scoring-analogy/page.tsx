
'use client';

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

const pillarData = [
  {
    title: "Pillar 1: Capital & Value Creation",
    weight: 25,
    description: "Measures quality of appreciation and tax efficiency.",
    metrics: [
      {
        name: "A. Value Growth CAGR %",
        points: 18,
        brackets: [
          { range: "< 5%", points: 4 },
          { range: "5% - 8%", points: 7 },
          { range: "8% - 12%", points: 13 },
          { range: "> 12%", points: 18 },
        ],
        formula: "CAGR = (Current Value / Purchase Value)^(1 / Years Held) - 1"
      },
      {
        name: "B. Brightline / Tax Status",
        points: 7,
        brackets: [
          { range: "Active", points: 3 },
          { range: "Over", points: 7 },
        ],
      },
    ],
  },
  {
    title: "Pillar 2: Income & Returns",
    weight: 25,
    description: "Measures sustainable income efficiency.",
    metrics: [
      {
        name: "A. Yield on Market Value",
        points: 12,
        brackets: [
          { range: "< 3%", points: 3 },
          { range: "3% - 5%", points: 6 },
          { range: "5% - 7%", points: 9 },
          { range: "> 7%", points: 12 },
        ],
      },
      {
        name: "B. Operating Margin",
        points: 13,
        brackets: [
          { range: "< 40%", points: 4 },
          { range: "40% - 60%", points: 7 },
          { range: "60% - 75%", points: 10 },
          { range: "> 75%", points: 13 },
        ],
      },
    ],
  },
  {
    title: "Pillar 3: Leverage & Risk",
    weight: 20,
    description: "Measures capital safety and refinancing risk.",
    metrics: [
        {
            name: "A. LTV (Loan to Value)",
            points: 12,
            brackets: [
                { range: "> 65%", points: 3 },
                { range: "50% - 65%", points: 6 },
                { range: "35% - 50%", points: 9 },
                { range: "< 35%", points: 12 },
            ],
        },
        {
            name: "B. Equity Headroom %",
            points: 5,
            brackets: [
                { range: "< 15%", points: 1 },
                { range: "15% - 30%", points: 3 },
                { range: "30% - 45%", points: 4 },
                { range: "> 45%", points: 5 },
            ],
        },
        {
            name: "C. Interest Structure",
            points: 3,
            brackets: [
                { range: "Floating / High Risk", points: 1 },
                { range: "Fixed, Expiring < 12m", points: 2 },
                { range: "Fixed, Expiring > 12m", points: 3 },
            ],
        },
    ],
  },
  {
    title: "Pillar 4: Cash Flow & Coverage",
    weight: 20,
    description: "Measures debt service resilience.",
    metrics: [
        {
            name: "A. DSCR",
            points: 10,
            brackets: [
                { range: "< 1.20", points: 3 },
                { range: "1.20 - 1.50", points: 5 },
                { range: "1.50 - 2.50", points: 8 },
                { range: "> 2.50", points: 10 },
            ],
        },
        {
            name: "B. ICR (Interest Coverage Ratio)",
            points: 5,
            brackets: [
                { range: "< 1.75", points: 2 },
                { range: "1.75 - 3.00", points: 4 },
                { range: "> 3.00", points: 5 },
            ],
        },
        {
            name: "C. Cash Buffer (NOI ÷ Debt Service)",
            points: 5,
            brackets: [
                { range: "< 1.5x", points: 2 },
                { range: "1.5x - 3x", points: 4 },
                { range: "> 3x", points: 5 },
            ],
        },
    ],
  },
  {
    title: "Pillar 5: Operations & Tenant Quality",
    weight: 10,
    description: "Measures income durability and cost discipline.",
    metrics: [
        {
            name: "A. Expense Ratio",
            points: 4,
            brackets: [
                { range: "> 35%", points: 1 },
                { range: "25% - 35%", points: 2 },
                { range: "15% - 25%", points: 3 },
                { range: "< 15%", points: 4 },
            ],
        },
        {
            name: "B. Tenant Quality",
            points: 3,
            brackets: [
                { range: "Short-term / Unrated", points: 1 },
                { range: "Private Stable", points: 2 },
                { range: "Institutional / Govt", points: 3 },
            ],
        },
        {
            name: "C. Lease Stability",
            points: 3,
            brackets: [
                { range: "Monthly / Informal", points: 1 },
                { range: "Formal Lease", points: 2 },
                { range: "Long-term Indexed Lease", points: 3 },
            ],
        },
    ],
  },
];

const ratingBands = [
    { score: "90-100", rating: "A+", interpretation: "Core / Hold / Re-leverage candidate" },
    { score: "80-89", rating: "A", interpretation: "Strong hold" },
    { score: "70-79", rating: "B", interpretation: "Optimize" },
    { score: "60-69", rating: "C", interpretation: "Monitor" },
    { score: "< 60", rating: "D", interpretation: "Review / Exit" },
]

export default function ScoringAnalogyPage() {
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Health Score Methodology</CardTitle>
          <CardDescription>
            The Property Health Score is a proprietary metric designed to provide a single, comprehensive measure of an asset&apos;s performance and risk profile. The score is out of 100 and is composed of five distinct pillars, each with a specific weight.
          </CardDescription>
        </CardHeader>
      </Card>

      {pillarData.map((pillar) => (
        <Card key={pillar.title}>
          <CardHeader>
            <CardTitle>{pillar.title} ({pillar.weight} Points)</CardTitle>
            <CardDescription>{pillar.description}</CardDescription>
          </CardHeader>
          <CardContent>
            {pillar.metrics.map((metric) => (
              <div key={metric.name} className="mb-6">
                <h4 className="font-semibold">{metric.name} ({metric.points} pts)</h4>
                {metric.formula && <p className="text-sm text-muted-foreground italic mt-1">Formula: {metric.formula}</p>}
                <Table className="mt-2">
                  <TableHeader>
                    <TableRow>
                      <TableHead>Metric Range</TableHead>
                      <TableHead className="text-right">Points Awarded</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {metric.brackets.map((bracket, i) => (
                      <TableRow key={i}>
                        <TableCell>{bracket.range}</TableCell>
                        <TableCell className="text-right">{bracket.points}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            ))}
          </CardContent>
        </Card>
      ))}

        <Card>
            <CardHeader>
                <CardTitle>Rating Bands (Portfolio Use)</CardTitle>
                <CardDescription>The final score is translated into a rating for quick interpretation.</CardDescription>
            </CardHeader>
            <CardContent>
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Score</TableHead>
                            <TableHead>Rating</TableHead>
                            <TableHead>Interpretation</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {ratingBands.map((band) => (
                            <TableRow key={band.score}>
                                <TableCell className="font-semibold">{band.score}</TableCell>
                                <TableCell>{band.rating}</TableCell>
                                <TableCell>{band.interpretation}</TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </CardContent>
        </Card>
    </div>
  );
}
