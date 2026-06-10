
"use client";

import { usePathname, useRouter } from "next/navigation";
import { SidebarTrigger, useSidebar } from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Search, RefreshCw, RotateCcw, Loader2, LogOut } from "lucide-react";
import { ThemeToggle } from "../theme-toggle";
import { useTransition } from "react";
import { useToast } from "@/hooks/use-toast";
import { fetchSheet } from "@/app/actions";
import type { PropertyIntelligenceData, Company } from "@/lib/types";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useUser } from "@/firebase/auth/use-user";
import { signOut } from "@/firebase/auth";
import { useAuth } from "@/firebase";

const titles: { [key: string]: string } = {
  "/": "Dashboard",
  "/companies": "Company Performance",
  "/properties": "Property Portfolio",
  "/scoring-analogy": "Scoring Methodology",
  "/guides": "Guides & Resources",
  "/billing": "Billing",
  "/property-valuation": "Property Valuation Calculator",
};

// Map common CSV header variations to our internal data model keys
const HEADER_MAP: Record<string, string> = {
  'id': 'id',
  'name': 'name',
  'property': 'name',
  'propertyname': 'name',
  'company': 'companyName',
  'companyname': 'companyName',
  'city': 'city',
  'location': 'city',
  'acquisitiondate': 'acquisitionDate',
  'purchasedate': 'acquisitionDate',
  'purchaseprice': 'purchasePrice',
  'marketvalue': 'marketValue',
  'outstandingloan': 'outstandingLoan',
  'debt': 'outstandingLoan',
  'brightline': 'brightline',
  'icr': 'icr',
  'dscr': 'dscr',
  'ltv': 'ltv',
  'lvr': 'ltv',
  'yieldmv': 'yieldMv',
  'yieldac': 'yieldAc',
  'opmargin': 'opMargin',
  'cagr': 'cagr',
  'lessee': 'lessee',
  'tenant': 'lessee',
  'isinterestonly': 'isInterestOnly',
  'rentfrequency': 'rentFrequency',
  'annualrent': 'annualRent',
  'annualinterest': 'annualInterest',
  'annualdebtservice': 'annualDebtService',
  'noi': 'noi',
  'lender': 'lender',
  'bank': 'lender',
  'facilityname': 'facilityName',
  'interestrate': 'interestRate',
  'ratetype': 'rateType',
  'ratereviewexpirydate': 'rateReviewExpiryDate',
  'reviewdate': 'rateReviewExpiryDate'
};

export function Header() {
  const { isMobile } = useSidebar();
  const pathname = usePathname();
  const [isSyncing, startSyncTransition] = useTransition();
  const { toast } = useToast();
  const defaultSheetUrl = "https://docs.google.com/spreadsheets/d/e/2PACX-1vQsp9uP3AycWyx8tG7irbhExZiPspUZnmrSFsSU_9SnS9NtJUEKSfKDuoNVh3t97t9u7rMeycfugQhB/pub?output=csv";
  const { user } = useUser();
  const auth = useAuth();
  const router = useRouter();

  const getTitle = () => {
    if (pathname.startsWith("/properties/")) {
      return "Property Deep-Dive";
    }
    return titles[pathname] || "Dashboard";
  };

  const handleSignOut = async () => {
    if (auth) {
        await signOut(auth);
        toast({ title: "Signed out successfully." });
        router.push("/login");
    }
  };

  const handleSync = () => {
    startSyncTransition(async () => {
        const result = await fetchSheet(defaultSheetUrl);
        if (result.success && result.data) {
            try {
                const splitCsvRow = (row: string): string[] => {
                    if (!row) return [];
                    const regex = /(?<=,|^)(?:"(?:[^"]|"")*"|[^,]*)/g;
                    const values = row.match(regex) || [];
                    return values.map(v => {
                        const trimmedValue = v.trim();
                        if (trimmedValue.startsWith('"') && trimmedValue.endsWith('"')) {
                            return trimmedValue.slice(1, -1).replace(/""/g, '"');
                        }
                        return trimmedValue;
                    });
                };

                const rows = result.data.replace(/\r/g, "").split('\n').filter(row => row.trim() !== '');
                const rawHeaders = splitCsvRow(rows[0]).map(h => h.trim());

                const newProperties: PropertyIntelligenceData[] = rows.slice(1).map(rowStr => {
                    const values = splitCsvRow(rowStr);
                    const obj = rawHeaders.reduce((acc, rawHeader, index) => {
                        const normalizedHeader = rawHeader.toLowerCase().replace(/[^a-z0-9_]/g, '');
                        let value: any = values[index] || '';

                        // Handle expenses specially
                        if (normalizedHeader === 'ongoingexpensesrecoveredfromthetenant' || normalizedHeader === 'expenses_recovered' || normalizedHeader === 'recoveredexpenses') {
                             if (!acc.expenses) acc.expenses = {} as any;
                             const numValue = !isNaN(Number(String(value).replace(/[,%$]/g, ''))) && value !== '' ? Number(String(value).replace(/[,%$]/g, '')) : 0;
                             acc.expenses.recovered = numValue;
                        } else if (normalizedHeader.startsWith('expenses_') || normalizedHeader.includes('expense')) {
                            const expenseKey = normalizedHeader.startsWith('expenses_') 
                                ? normalizedHeader.replace('expenses_', '') 
                                : normalizedHeader.replace('expense', '').replace(/[^a-z]/g, '');
                            
                            if (!acc.expenses) acc.expenses = {} as any;
                            const numValue = !isNaN(Number(String(value).replace(/[,%$]/g, ''))) && value !== '' ? Number(String(value).replace(/[,%$]/g, '')) : 0;
                            (acc.expenses as any)[expenseKey] = numValue;
                        } else {
                            // Map generic headers to our internal keys
                            const targetKey = HEADER_MAP[normalizedHeader] || rawHeader;
                            
                            const nonNumericFields = [
                              'id', 'name', 'companyName', 'city', 'acquisitionDate',
                              'brightline', 'lessee', 'rateReviewExpiryDate', 'rentFrequency',
                              'lender', 'facilityName', 'rateType'
                            ];
                            const isBoolean = targetKey === 'isInterestOnly';

                            if (isBoolean) {
                                (acc as any)[targetKey] = String(value).toLowerCase() === 'true';
                            } else if (nonNumericFields.includes(targetKey)) {
                               (acc as any)[targetKey] = value;
                            } else if (value.trim() === '-' || value.trim() === ' - ' || value.trim() === '') {
                                (acc as any)[targetKey] = 0;
                            } else if (!isNaN(Number(String(value).replace(/[,%$]/g, '')))) {
                               (acc as any)[targetKey] = Number(String(value).replace(/[,%$]/g, ''));
                            } else {
                               (acc as any)[targetKey] = value;
                            }
                        }
                        return acc;
                    }, {} as any);
                    
                    return obj as PropertyIntelligenceData;
                });

                const newCompaniesMap = new Map<string, Company>();

                newProperties.forEach(p => {
                  if (p.companyName && !newCompaniesMap.has(p.companyName)) {
                    newCompaniesMap.set(p.companyName, {
                      id: p.companyName,
                      name: p.companyName,
                      propertyIds: [],
                    });
                  }
                });

                newProperties.forEach(p => {
                  if (p.companyName && newCompaniesMap.has(p.companyName)) {
                    newCompaniesMap.get(p.companyName)!.propertyIds.push(p.id);
                  }
                });
                
                const newCompanies = Array.from(newCompaniesMap.values());

                localStorage.setItem('properties', JSON.stringify(newProperties));
                localStorage.setItem('companies', JSON.stringify(newCompanies));
                
                toast({ title: 'Data synced successfully!' });
                window.location.reload();

            } catch (error: any) {
                console.error("Failed to parse data during sync", error);
                toast({ title: 'Sync failed', description: error.message || 'Could not parse the data from the sheet.', variant: 'destructive'});
            }
        } else {
            toast({ title: 'Sync failed', description: result.error, variant: 'destructive' });
        }
    });
  };

  const handleReset = () => {
      localStorage.removeItem('properties');
      localStorage.removeItem('companies');
      toast({ title: 'Data has been reset.' });
      window.location.reload();
  };

  return (
    <header className="sticky top-0 z-10 flex h-16 items-center gap-4 border-b bg-card/80 px-4 backdrop-blur-sm md:px-6">
      {isMobile && <SidebarTrigger variant="outline" size="icon" className="shrink-0 md:hidden" />}
      <h1 className="hidden flex-1 text-xl font-semibold md:text-2xl lg:block">{getTitle()}</h1>
      <div className="flex items-center gap-4 ml-auto">
        <div className="relative flex-1 md:grow-0">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              type="search"
              placeholder="AI Search: 'Why is profit down?'"
              className="w-full rounded-lg bg-background pl-8 md:w-[200px] lg:w-[320px]"
            />
          </div>
        <Button variant="outline" size="icon" onClick={handleSync} disabled={isSyncing}>
          {isSyncing ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
          <span className="sr-only">Sync Data</span>
        </Button>
        <Button variant="outline" size="icon" onClick={handleReset}>
          <RotateCcw className="h-4 w-4" />
          <span className="sr-only">Reset Data</span>
        </Button>
        <ThemeToggle />
         {user && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="relative h-8 w-8 rounded-full">
                <Avatar className="h-8 w-8">
                  <AvatarImage src={user.photoURL || undefined} alt={user.displayName || user.email || ''} />
                  <AvatarFallback>{user.email?.[0].toUpperCase()}</AvatarFallback>
                </Avatar>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-56" align="end" forceMount>
              <DropdownMenuLabel className="font-normal">
                <div className="flex flex-col space-y-1">
                  <p className="text-sm font-medium leading-none">{user.displayName || 'User'}</p>
                  <p className="text-xs leading-none text-muted-foreground">
                    {user.email}
                  </p>
                </div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={handleSignOut}>
                <LogOut className="mr-2 h-4 w-4" />
                <span>Log out</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>
    </header>
  );
}
