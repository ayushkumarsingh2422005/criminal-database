import { Suspense } from "react";
import { LoadingState } from "@/components/ui/feedback";

export default function CriminalsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <Suspense fallback={<LoadingState className="p-6" />}>{children}</Suspense>;
}
