"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, PackageSearch, RefreshCw } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  fetchProducts,
  getErrorMessage,
  isAbortError,
  type ProductListResult,
  type SortOption,
} from "@/lib/api/Products.api";
import {
  ProductCard,
  ProductCardSkeleton,
} from "@/components/products/ProductCard";

interface FeaturedProductsProps {
  title?: string;
  subtitle?: string;
  /** Default 10 = two full rows of 5 on xl */
  limit?: number;
  viewAllHref?: string;
  sort?: SortOption;
}

type Status = "loading" | "success" | "error";

export const FeaturedProducts = ({
  title = "New Arrivals",
  subtitle = "Fresh picks from our latest collection.",
  limit = 10,
  viewAllHref = "/products",
  sort = "newest",
}: FeaturedProductsProps) => {
  const [data, setData] = useState<ProductListResult | null>(null);
  const [status, setStatus] = useState<Status>("loading");
  const [error, setError] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setStatus("loading");
    setError(null);

    fetchProducts({ limit, sort }, controller.signal)
      .then((res) => {
        setData(res);
        setStatus("success");
      })
      .catch((err) => {
        if (isAbortError(err)) return;
        setError(getErrorMessage(err));
        setStatus("error");
      });

    return () => controller.abort();
  }, [limit, sort, retry]);

  const items = data?.items ?? [];
  const isLoading = status === "loading" && !data;

  return (
    <section aria-labelledby="featured-products-heading" className="w-full">
      {/* Header */}
      <div className="mb-4 flex flex-wrap items-end justify-between gap-2 sm:mb-5">
        <div className="min-w-0">
          <h2
            id="featured-products-heading"
            className="text-lg font-bold tracking-tight text-foreground sm:text-xl"
          >
            {title}
          </h2>
          <p className="mt-0.5 text-[12px] text-muted-foreground sm:text-[13px]">
            {subtitle}
          </p>
        </div>

        <Link
          href={viewAllHref}
          className="inline-flex h-8 shrink-0 items-center gap-1 whitespace-nowrap rounded-md px-2.5 text-[12px] font-semibold text-primary transition-colors hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 sm:text-[13px]"
        >
          View all
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>

      {/* Content */}
      {isLoading ? (
        <Grid>
          {Array.from({ length: limit }).map((_, i) => (
            <ProductCardSkeleton key={i} />
          ))}
        </Grid>
      ) : status === "error" && !data ? (
        <ErrorState
          message={error ?? "Something went wrong."}
          onRetry={() => setRetry((n) => n + 1)}
        />
      ) : items.length === 0 ? (
        <EmptyState />
      ) : (
        <Grid>
          {items.map((product, index) => (
            <ProductCard
              key={product._id}
              product={product}
              eager={index < 5}
            />
          ))}
        </Grid>
      )}
    </section>
  );
};

/* ============================================================
   SMALL PIECES
   ============================================================ */

// 2 cols mobile → 3 sm → 4 lg → 5 xl — keeps cards ~230px on desktop
const Grid = ({ children }: { children: React.ReactNode }) => (
  <div className="grid grid-cols-2 items-start gap-2.5 sm:grid-cols-3 sm:gap-3 lg:grid-cols-4 xl:grid-cols-5">
    {children}
  </div>
);

const ErrorState = ({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) => (
  <div className="flex flex-col items-center rounded-xl border border-dashed border-border bg-card px-6 py-10 text-center">
    <p className="text-sm font-semibold text-foreground">
      Couldn&apos;t load products
    </p>
    <p className="mt-1 max-w-md text-[12px] text-muted-foreground">{message}</p>
    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={onRetry}
      className="mt-3 gap-1.5"
    >
      <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
      Try again
    </Button>
  </div>
);

const EmptyState = () => (
  <div className="flex flex-col items-center rounded-xl border border-dashed border-border bg-card px-6 py-10 text-center">
    <PackageSearch
      className="mb-2.5 h-8 w-8 text-muted-foreground"
      aria-hidden="true"
    />
    <p className="text-sm font-semibold text-foreground">No products yet</p>
    <p className="mt-1 max-w-sm text-[12px] text-muted-foreground">
      Check back soon — new arrivals are on the way.
    </p>
  </div>
);
