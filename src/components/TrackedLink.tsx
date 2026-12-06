"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { type AnalyticsEventMap, trackEvent } from "@/lib/analytics";

interface TrackedLinkProps {
  href: string;
  cta: AnalyticsEventMap["lp_cta_clicked"]["cta"];
  className?: string;
  children: ReactNode;
}

/**
 * Server Component（LP 等）内でクリック計測を行うための薄い Link ラッパー。
 */
export function TrackedLink({
  href,
  cta,
  className,
  children,
}: TrackedLinkProps) {
  return (
    <Link
      href={href}
      onClick={() => trackEvent("lp_cta_clicked", { cta })}
      className={className}
    >
      {children}
    </Link>
  );
}
