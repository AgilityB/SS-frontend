import Link from "next/link";
import { Calculator } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FeeScheduleContent } from "@/components/fees/FeeScheduleContent";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Fee Schedule — StellarState" };

export default function FeesPage() {
  usePageTitle("Fee Schedule");
  const [feeSchedule, setFeeSchedule] = useState<FeeScheduleResponse | null>(null);
  const [feeHistory, setFeeHistory] = useState<FeeChangeLogEntry[] | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isHistoryLoading, setIsHistoryLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [historyError, setHistoryError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"schedule" | "examples" | "comparison" | "details" | "history">("schedule");
  
  useEffect(() => {
    async function loadFees() {
      try {
        const data = await fetchFeeSchedule();
        setFeeSchedule(data);
      } catch (err) {
        setError("Failed to load fee schedule. Using default rates.");
        logError("Failed to load fee schedule", err);
      } finally {
        setIsLoading(false);
      }
    }
    loadFees();
  }, []);

  useEffect(() => {
    async function loadHistory() {
      try {
        const data = await fetchPublicFeeHistory();
        setFeeHistory(data);
      } catch (err) {
        setHistoryError("Failed to load fee history.");
        logError("Failed to load fee history", err);
      } finally {
        setIsHistoryLoading(false);
      }
    }
    loadHistory();
  }, []);

  if (isLoading) {
    return (
      <main className="container mx-auto min-h-[1100px] px-4 py-8">
        <h1 className="text-2xl font-bold mb-6">Fee Schedule</h1>
        <div className="space-y-4">
          {[1, 2, 3, 4].map((i) => (
            <Card key={`placeholder-${i}`}>
              <CardContent className="py-8">
                <div className="h-4 w-1/4 bg-muted animate-pulse rounded mb-4" />
                <div className="h-32 bg-muted animate-pulse rounded" />
              </CardContent>
            </Card>
          ))}
        </div>
      </main>
    );
  }

  if (error && !feeSchedule) {
    return (
      <main className="container mx-auto min-h-[1100px] px-4 py-8">
        <div className="text-center py-12">
          <AlertCircle className="size-12 text-destructive mx-auto mb-4" />
          <h2 className="text-xl font-bold mb-2">Unable to Load Fee Schedule</h2>
          <p className="text-muted-foreground">{error}</p>
        </div>
      </main>
    );
  }

  if (!feeSchedule) {
    return null;
  }

  return (
    <main className="container mx-auto px-4 py-8 space-y-6">
      <header className="space-y-3">
        <h1 className="text-3xl font-bold">Fee Schedule</h1>
        <p className="text-muted-foreground">
          Transparent breakdown of all platform fees with worked examples and industry comparisons.
        </p>
        <Button asChild variant="outline" size="sm">
          <Link href="/fees/calculator">
            <Calculator className="size-4" />
            Compare fee scenarios
          </Link>
        </Button>
      </header>

      <FeeScheduleContent />
    </main>
  );
}
