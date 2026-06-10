
"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowUpDown,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { formatCurrency } from "@/lib/helpers";
import type { PropertyCalculated } from "@/lib/types";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

type SortKey = 'name' | 'risk' | 'healthScore' | 'dscr' | 'ltv' | 'headroom' | 'icr' | 'marketValue' | 'purchasePrice' | 'companyName' | 'valueCreation';

const RISK_ORDER = { 'High': 2, 'Medium': 1, 'Low': 0 };

export function PropertiesTable({ properties }: { properties: PropertyCalculated[] }) {
  const [sortConfig, setSortConfig] = React.useState<{ key: SortKey; direction: 'asc' | 'desc' } | null>({ key: 'risk', direction: 'desc' });
  const [pagination, setPagination] = React.useState({
    pageIndex: 0,
    pageSize: 20,
  });

  const sortedProperties = React.useMemo(() => {
    let sortableItems = [...properties];
    if (sortConfig !== null) {
      sortableItems.sort((a, b) => {
        let aValue, bValue;
        if (sortConfig.key === 'risk') {
          aValue = RISK_ORDER[a.riskStatus];
          bValue = RISK_ORDER[b.riskStatus];
        } else if (sortConfig.key === 'valueCreation') {
          aValue = a.marketValue - a.purchasePrice;
          bValue = b.marketValue - b.purchasePrice;
        } else if (sortConfig.key === 'headroom') {
            aValue = a.marketValue > 0 ? (a.marketValue * 0.65 - a.outstandingLoan) / a.marketValue : -Infinity;
            bValue = b.marketValue > 0 ? (b.marketValue * 0.65 - b.outstandingLoan) / b.marketValue : -Infinity;
        } else {
          aValue = a[sortConfig.key as keyof typeof a];
          bValue = b[sortConfig.key as keyof typeof b];
        }
        
        const aIsNumber = typeof aValue === 'number';
        const bIsNumber = typeof bValue === 'number';

        if (aIsNumber && !bIsNumber) return -1; // numbers always first
        if (!aIsNumber && bIsNumber) return 1;

        if (aIsNumber && bIsNumber) {
            if (aValue < bValue) {
                return sortConfig.direction === 'asc' ? -1 : 1;
            }
            if (aValue > bValue) {
                return sortConfig.direction === 'asc' ? 1 : -1;
            }
            return 0;
        }

        if (typeof aValue === 'string' && typeof bValue === 'string') {
          return sortConfig.direction === 'asc' ? aValue.localeCompare(bValue) : bValue.localeCompare(aValue);
        }

        return 0;
      });
    }
    return sortableItems;
  }, [properties, sortConfig]);

  const paginatedProperties = React.useMemo(() => {
    const start = pagination.pageIndex * pagination.pageSize;
    const end = start + pagination.pageSize;
    return sortedProperties.slice(start, end);
  }, [sortedProperties, pagination]);

  const pageCount = Math.ceil(sortedProperties.length / pagination.pageSize);

  const requestSort = (key: SortKey) => {
    let direction: 'asc' | 'desc' = 'asc';
    if (sortConfig && sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
  };

  const getSortIcon = (key: SortKey) => {
    if (!sortConfig || sortConfig.key !== key) {
      return <ArrowUpDown className="ml-2 h-4 w-4" />;
    }
    if (sortConfig.direction === 'asc') {
      return <ChevronDown className="ml-2 h-4 w-4 rotate-180" />;
    }
    return <ChevronDown className="ml-2 h-4 w-4" />;
  };

  const renderHeader = (key: SortKey, label: string, isNumeric = false) => (
    <TableHead className={isNumeric ? 'text-right' : ''}>
      <Button variant="ghost" onClick={() => requestSort(key)}>
        {label}
        {getSortIcon(key)}
      </Button>
    </TableHead>
  );

  const getBadgeVariant = (status: 'Low' | 'Medium' | 'High') => {
    switch (status) {
      case 'High':
        return 'destructive';
      case 'Medium':
        return 'secondary';
      default:
        return 'default';
    }
  };

  return (
    <div className="w-full">
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              {renderHeader('name', 'Property')}
              {renderHeader('companyName', 'Company')}
              {renderHeader('risk', 'Risk Status')}
              {renderHeader('healthScore', 'Health Score', true)}
              {renderHeader('dscr', 'DSCR', true)}
              {renderHeader('ltv', 'LTV (%)', true)}
              {renderHeader('headroom', 'Headroom (%)', true)}
              {renderHeader('icr', 'ICR', true)}
              {renderHeader('purchasePrice', 'Purchase Price', true)}
              {renderHeader('marketValue', 'Market Value', true)}
              {renderHeader('valueCreation', 'Value Creation', true)}
              <TableHead className="text-right">Net Expenses</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {paginatedProperties.length ? (
              paginatedProperties.map((property) => (
                <TableRow key={property.id}>
                  <TableCell className="font-medium">
                    <Link href={`/properties/${property.id}`} className="hover:underline">
                      <div>{property.name}</div>
                      <div className="text-sm text-muted-foreground">{property.city}</div>
                    </Link>
                  </TableCell>
                  <TableCell>{property.companyName}</TableCell>
                  <TableCell>
                    <Badge variant={getBadgeVariant(property.riskStatus)}>{property.riskStatus}</Badge>
                  </TableCell>
                  <TableCell className="text-right font-medium">{property.healthScore.toFixed(0)}</TableCell>
                  <TableCell className="text-right">
                    {property.outstandingLoan === 0 ? 'N/A' : (typeof property.dscr === 'number' ? property.dscr.toFixed(2) : property.dscr)}
                  </TableCell>
                  <TableCell className="text-right">
                    {typeof property.ltv === 'number' ? property.ltv.toFixed(2) : property.ltv}
                  </TableCell>
                  <TableCell className="text-right">
                    {`${(property.marketValue > 0 ? ((property.marketValue * 0.65 - property.outstandingLoan) / property.marketValue) * 100 : 0).toFixed(2)}%`}
                  </TableCell>
                  <TableCell className="text-right">
                    {property.outstandingLoan === 0 ? 'N/A' : (typeof property.icr === 'number' ? property.icr.toFixed(2) : property.icr)}
                  </TableCell>
                  <TableCell className="text-right">{formatCurrency(property.purchasePrice)}</TableCell>
                  <TableCell className="text-right">{formatCurrency(property.marketValue)}</TableCell>
                  <TableCell className="text-right">{formatCurrency(property.marketValue - property.purchasePrice)}</TableCell>
                  <TableCell className="text-right">{formatCurrency((property.expenses?.total || 0) - (property.expenses?.recovered || 0))}</TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={12} className="h-24 text-center">
                  No results.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
      <div className="flex items-center justify-between space-x-2 py-4">
        <div className="flex-1 text-sm text-muted-foreground">
          {properties.length} total properties.
        </div>
        <div className="flex items-center space-x-6 lg:space-x-8">
          <div className="flex items-center space-x-2">
            <p className="text-sm font-medium">Rows per page</p>
            <Select
              value={`${pagination.pageSize}`}
              onValueChange={(value) => {
                setPagination(p => ({...p, pageSize: Number(value), pageIndex: 0}));
              }}
            >
              <SelectTrigger className="h-8 w-[70px]">
                <SelectValue placeholder={pagination.pageSize} />
              </SelectTrigger>
              <SelectContent side="top">
                {[10, 20, 30, 40, 50].map((pageSize) => (
                  <SelectItem key={pageSize} value={`${pageSize}`}>
                    {pageSize}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex w-[100px] items-center justify-center text-sm font-medium">
            Page {pagination.pageIndex + 1} of {pageCount || 1}
          </div>
          <div className="flex items-center space-x-2">
            <Button
              variant="outline"
              className="hidden h-8 w-8 p-0 lg:flex"
              onClick={() => setPagination(p => ({...p, pageIndex: 0}))}
              disabled={pagination.pageIndex === 0}
            >
              <span className="sr-only">Go to first page</span>
              <ChevronsLeft className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              className="h-8 w-8 p-0"
              onClick={() => setPagination(p => ({...p, pageIndex: p.pageIndex - 1}))}
              disabled={pagination.pageIndex === 0}
            >
              <span className="sr-only">Go to previous page</span>
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              className="h-8 w-8 p-0"
              onClick={() => setPagination(p => ({...p, pageIndex: p.pageIndex + 1}))}
              disabled={pagination.pageIndex >= pageCount - 1}
            >
              <span className="sr-only">Go to next page</span>
              <ChevronRight className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              className="hidden h-8 w-8 p-0 lg:flex"
              onClick={() => setPagination(p => ({...p, pageIndex: pageCount - 1}))}
              disabled={pagination.pageIndex >= pageCount - 1}
            >
              <span className="sr-only">Go to last page</span>
              <ChevronsRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

    

    



    