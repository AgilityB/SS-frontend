import { ApiUsagePage } from "@/components/common/lazy-charts";

export default function ApiUsageRoute() {
  return (
    <main className="container mx-auto px-4 py-8">
      <h1 className="mb-6 text-2xl font-bold">API Usage</h1>
      <ApiUsagePage />
    </main>
  );
}
