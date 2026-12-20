"use client";

import { AdminInvoicesReview } from "@/components/admin/AdminInvoicesReview";

export default function AdminInvoicesPage() {
  return (
    <main className="container mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold mb-6">Admin Invoice Management</h1>
      <AdminInvoicesReview />
    </main>
  );
}
