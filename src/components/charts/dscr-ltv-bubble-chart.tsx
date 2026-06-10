
"use client"

import { useMemo } from 'react';
import {
  ScatterChart,
  Scatter,
  XAxis,
  YAxis,
  ZAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Label,
  ReferenceArea,
  Cell,
} from "recharts";
import { formatCurrency } from "@/lib/helpers";

interface DscrLtvBubbleChartProps {
  data: {
    name: string;
    dscr: number;
    ltv: number;
    risk: 'Low' | 'Medium' | 'High';
    marketValue: number;
  }[];
}

const riskColors = {
  Low: "hsl(var(--chart-3))",
  Medium: "hsl(var(--accent))",
  High: "hsl(var(--destructive))",
};


export function DscrLtvBubbleChart({ data }: DscrLtvBubbleChartProps) {
  const validData = useMemo(() => {
    if (!data) return [];
    return data.filter(d => 
      typeof d.dscr === 'number' && isFinite(d.dscr) &&
      typeof d.ltv === 'number' && isFinite(d.ltv) &&
      typeof d.marketValue === 'number' && isFinite(d.marketValue)
    );
  }, [data]);

  if (!validData || validData.length === 0) {
    return (
      <ResponsiveContainer width="100%" height={400}>
        <div className="flex h-full w-full items-center justify-center text-sm text-muted-foreground">
          No property data to display chart.
        </div>
      </ResponsiveContainer>
    );
  }
  
  const dscrDomain = [
    Math.min(...validData.map(d => d.dscr), 1) - 0.2,
    Math.max(...validData.map(d => d.dscr), 1.5) + 0.2,
  ]
  const ltvDomain = [
    Math.min(...validData.map(d => d.ltv), 60) - 5,
    Math.max(...validData.map(d => d.ltv), 80) + 5,
  ]

  return (
    <ResponsiveContainer width="100%" height={400}>
      <ScatterChart
        margin={{
          top: 20,
          right: 30,
          bottom: 20,
          left: 20,
        }}
      >
        <CartesianGrid strokeDasharray="3 3" />
        
        <ReferenceArea x1={dscrDomain[0]} x2={1.25} y1={70} y2={ltvDomain[1]} stroke="none" fill="hsl(var(--destructive) / 0.05)" />
        <ReferenceArea x1={1.25} x2={dscrDomain[1]} y1={70} y2={ltvDomain[1]} stroke="none" fill="hsl(var(--accent) / 0.05)" />
        <ReferenceArea x1={dscrDomain[0]} x2={1.25} y1={ltvDomain[0]} y2={70} stroke="none" fill="hsl(var(--accent) / 0.05)" />
        <ReferenceArea x1={1.25} x2={dscrDomain[1]} y1={ltvDomain[0]} y2={70} stroke="none" fill="hsl(var(--primary) / 0.1)" />

        <XAxis type="number" dataKey="dscr" name="DSCR" domain={dscrDomain} tickLine={{stroke: 'hsl(var(--border))'}} axisLine={{stroke: 'hsl(var(--border))'}}>
            <Label value="DSCR (Debt Service Coverage Ratio)" offset={-15} position="insideBottom" />
        </XAxis>
        <YAxis type="number" dataKey="ltv" name="LTV" unit="%" domain={ltvDomain} tickLine={{stroke: 'hsl(var(--border))'}} axisLine={{stroke: 'hsl(var(--border))'}}>
            <Label value="LTV (Loan to Value)" angle={-90} position="insideLeft" style={{ textAnchor: 'middle' }} />
        </YAxis>
        <ZAxis type="number" dataKey="marketValue" range={[100, 1500]} name="Market Value"/>
        
        <Tooltip cursor={{ strokeDasharray: "3 3" }} content={<CustomTooltip />} />
        
        <Scatter name="Properties" data={validData}>
          {validData.map((entry, index) => (
            <Cell key={`cell-${index}`} fill={riskColors[entry.risk]} />
          ))}
        </Scatter>
      </ScatterChart>
    </ResponsiveContainer>
  );
}

const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="rounded-lg border bg-background/90 p-2 shadow-sm backdrop-blur-sm">
          <div className="grid grid-cols-2 gap-x-4 gap-y-2">
            <div className="flex flex-col col-span-2">
              <span className="text-[0.70rem] uppercase text-muted-foreground">
                Property
              </span>
              <span className="font-bold text-foreground">
                {data.name}
              </span>
            </div>
             <div className="flex flex-col">
              <span className="text-[0.70rem] uppercase text-muted-foreground">
                Risk
              </span>
              <span className="font-bold" style={{color: riskColors[data.risk as keyof typeof riskColors]}} >
                {data.risk}
              </span>
            </div>
            <div className="flex flex-col">
              <span className="text-[0.70rem] uppercase text-muted-foreground">
                Market Value
              </span>
              <span className="font-bold">
                {formatCurrency(data.marketValue)}
              </span>
            </div>
            <div className="flex flex-col">
              <span className="text-[0.70rem] uppercase text-muted-foreground">
                DSCR
              </span>
              <span className="font-bold">
                {payload[0].value}
              </span>
            </div>
            <div className="flex flex-col">
              <span className="text-[0.70rem] uppercase text-muted-foreground">
                LTV
              </span>
              <span className="font-bold">
                {payload[1].value}%
              </span>
            </div>
          </div>
        </div>
      );
    }
  
    return null;
  };
