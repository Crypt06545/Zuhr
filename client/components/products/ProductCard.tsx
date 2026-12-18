"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Eye, Heart, ImageOff, Share2, ShoppingCart, Star } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  formatPrice,
  isLowStock,
  isOutOfStock,
  type Product,
} from "@/lib/api/Products.api";
import { pickDefaultVariant } from "@/lib/cart-variant";
import { MAX_QTY_PER_ITEM, useCartStore } from "@/store/cart-store";

type Rating = { average: number; count: number };

type CardProduct = Product & {
  rating?: Rating;
};

type ProductCardProps = {
  product: CardProduct;
  eager?: boolean;
};

// TODO(rating): placeholder until reviews API lands
const PLACEHOLDER_RATING: Rating = { average: 4.5, count: 85 };

export const ProductCard = ({ product, eager = false }: ProductCardProps) => {
  const { variants, images } = product;

  const [liked, setLiked] = useState(false);
  const [peek, setPeek] = useState(false);

  const rating = product.rating ?? PLACEHOLDER_RATING;
  const defaultVariant = pickDefaultVariant(variants);

  const discount =
    defaultVariant?.compareAtPrice &&
    defaultVariant.compareAtPrice > defaultVariant.price
      ? Math.round(
          (1 - defaultVariant.price / defaultVariant.compareAtPrice) * 100,
        )
      : 0;

  const outOfStock = isOutOfStock(product.stockStatus);
  const lowStock = isLowStock(product.stockStatus) && !outOfStock;
  const image = images[0]?.url;
  const hoverImage = images[1]?.url;
  const href = `/products/${product.slug}`;

  const handleAddToCart = () => {
    if (!defaultVariant) return;

    const { status, quantity } = useCartStore.getState().addItem({
      productId: product._id,
      variantId: defaultVariant._id,
      name: product.name,
      slug: product.slug,
      image,
      size: defaultVariant.size,
      color: defaultVariant.color,
      unitPrice: defaultVariant.price,
      compareAtPrice: defaultVariant.compareAtPrice,
    });

    const option = [defaultVariant.size, defaultVariant.color]
      .filter(Boolean)
      .join(" / ");
    if (status === "limit") {
      toast.info(`You can add up to ${MAX_QTY_PER_ITEM} of one item.`, {
        id: "cart-feedback",
      });
      return;
    }

    toast.success("Added to cart", {
      id: "cart-feedback",
      description: `${product.name}${option ? ` · ${option}` : ""} (${quantity} in cart)`,
    });
  };

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}${href}`);
      toast.success("Link copied", { description: product.name });
    } catch {
      toast.error("Couldn't copy the link");
    }
  };

  return (
    <article
      onPointerEnter={() => setPeek(true)}
      className="group flex h-full flex-col rounded-xl border border-border bg-card p-2 transition-all duration-300 has-[:focus-visible]:shadow-lg hover:-translate-y-0.5 hover:shadow-lg motion-reduce:transition-none motion-reduce:hover:translate-y-0 sm:p-2.5"
    >
      {/* Image */}
      <div className="relative">
        <Link
          href={href}
          aria-label={product.name}
          className="relative block aspect-square overflow-hidden rounded-lg bg-muted outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          {image ? (
            <div className="absolute inset-0 transition-transform duration-500 group-hover:scale-105 motion-reduce:transition-none">
              <Image
                src={image}
                alt={product.name}
                fill
                loading={eager ? "eager" : "lazy"}
                sizes="(min-width: 1280px) 20vw, (min-width: 1024px) 24vw, (min-width: 640px) 32vw, 48vw"
                className={cn(
                  "object-cover",
                  outOfStock && "opacity-60 grayscale",
                )}
              />

              {peek && hoverImage && (
                <Image
                  src={hoverImage}
                  alt=""
                  fill
                  sizes="(min-width: 1280px) 20vw, (min-width: 1024px) 24vw, (min-width: 640px) 32vw, 48vw"
                  className={cn(
                    "object-cover opacity-0 transition-opacity duration-300 group-hover:opacity-100 motion-reduce:transition-none",
                    outOfStock && "grayscale",
                  )}
                />
              )}
            </div>
          ) : (
            <div className="flex h-full flex-col items-center justify-center gap-1 text-muted-foreground">
              <ImageOff className="h-6 w-6" aria-hidden="true" />
              <span className="text-[10px]">No image</span>
            </div>
          )}

          {outOfStock && (
            <span className="absolute inset-x-0 bottom-0 bg-foreground/80 py-1 text-center text-[11px] font-semibold text-background">
              Out of stock
            </span>
          )}
        </Link>

        {/* Top-left badges */}
        <div className="pointer-events-none absolute left-2 top-2 flex flex-col items-start gap-1">
          {discount > 0 && !outOfStock && (
            <span className="rounded-full bg-primary px-2 py-0.5 text-[10px] font-bold text-primary-foreground shadow-sm">
              -{discount}%
            </span>
          )}
          {lowStock && (
            <span className="rounded-full bg-amber-500 px-2 py-0.5 text-[10px] font-semibold text-white shadow-sm">
              Few left
            </span>
          )}
        </div>

        {/* Favorite — 40px touch target, compact visual */}
        <button
          type="button"
          onClick={() => setLiked((value) => !value)}
          aria-pressed={liked}
          aria-label={liked ? "Remove from favorites" : "Add to favorites"}
          className="group/heart absolute right-0 top-0 flex h-10 w-10 items-center justify-center rounded-full outline-none"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-full border border-border bg-background shadow-sm transition-colors group-hover/heart:border-destructive/40 group-focus-visible/heart:ring-2 group-focus-visible/heart:ring-primary">
            <Heart
              className={cn(
                "h-3.5 w-3.5 transition-colors",
                liked
                  ? "fill-destructive text-destructive"
                  : "text-foreground/70 group-hover/heart:text-destructive",
              )}
              aria-hidden="true"
            />
          </span>
        </button>

        {/* Hover actions */}
        <div className="pointer-events-none absolute right-2 top-11 flex translate-x-2 flex-col gap-1.5 opacity-0 transition-all duration-300 group-has-[:focus-visible]:pointer-events-auto group-has-[:focus-visible]:translate-x-0 group-has-[:focus-visible]:opacity-100 group-hover:pointer-events-auto group-hover:translate-x-0 group-hover:opacity-100 motion-reduce:transition-none">
          <Link
            href={href}
            aria-label={`View details of ${product.name}`}
            title="View details"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-border bg-background text-foreground/70 shadow-sm outline-none transition-colors hover:border-primary/40 hover:text-primary focus-visible:ring-2 focus-visible:ring-primary"
          >
            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>

          <button
            type="button"
            onClick={handleShare}
            aria-label={`Copy link to ${product.name}`}
            title="Copy link"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-border bg-background text-foreground/70 shadow-sm outline-none transition-colors hover:border-primary/40 hover:text-primary focus-visible:ring-2 focus-visible:ring-primary"
          >
            <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Info */}
      <div className="flex flex-1 flex-col px-1 pt-2.5">
        <h3 className="line-clamp-2 text-[13px] font-semibold leading-[18px]">
          <Link
            href={href}
            className="text-foreground outline-none transition-colors hover:text-primary focus-visible:text-primary"
          >
            {product.name}
          </Link>
        </h3>

        {product.shortDescription && (
          <p
            className="mt-0.5 line-clamp-2 text-[11px] leading-[15px] text-muted-foreground"
            title={product.shortDescription}
          >
            {product.shortDescription}
          </p>
        )}

        {/* Rating */}
        <div className="mt-1 flex items-center gap-1">
          <Stars value={rating.average} />
          <span className="text-[11px] text-muted-foreground">
            ({rating.count})
          </span>
        </div>

        {/* Price */}
        {defaultVariant && (
          <div className="mt-1.5 flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
            <span className="text-[15px] font-bold leading-none text-foreground">
              {formatPrice(defaultVariant.price)}
            </span>

            {discount > 0 && defaultVariant.compareAtPrice && (
              <span className="text-[11px] text-muted-foreground line-through">
                {formatPrice(defaultVariant.compareAtPrice)}
              </span>
            )}
          </div>
        )}

        {/* Action */}
        <div className="mt-auto pt-2.5">
          {outOfStock ? (
            <Button
              type="button"
              disabled
              className="h-9 w-full rounded-lg text-[12px] font-semibold disabled:bg-muted disabled:text-muted-foreground disabled:opacity-100"
            >
              Out of stock
            </Button>
          ) : (
            <Button
              type="button"
              onClick={handleAddToCart}
              disabled={!defaultVariant}
              className="h-9 w-full gap-1.5 rounded-lg px-2 text-[12px] font-semibold"
            >
              <ShoppingCart
                className="h-3.5 w-3.5 shrink-0"
                aria-hidden="true"
              />
              Add to Cart
            </Button>
          )}
        </div>
      </div>
    </article>
  );
};

/* ============================================================
   SMALL PIECES
   ============================================================ */

const Stars = ({ value }: { value: number }) => {
  const clamped = Math.min(5, Math.max(0, value));
  const slots = [0, 1, 2, 3, 4];

  return (
    <span
      role="img"
      aria-label={`${clamped.toFixed(1)} out of 5 stars`}
      className="relative inline-flex"
    >
      <span className="flex gap-0.5">
        {slots.map((slot) => (
          <Star
            key={slot}
            aria-hidden="true"
            className="h-3 w-3 text-muted-foreground/30"
          />
        ))}
      </span>
      <span
        className="absolute inset-y-0 left-0 flex gap-0.5 overflow-hidden"
        style={{ width: `${(clamped / 5) * 100}%` }}
      >
        {slots.map((slot) => (
          <Star
            key={slot}
            aria-hidden="true"
            className="h-3 w-3 shrink-0 fill-amber-500 text-amber-500"
          />
        ))}
      </span>
    </span>
  );
};

export const ProductCardSkeleton = () => (
  <div className="rounded-xl border border-border bg-card p-2 sm:p-2.5">
    <div className="relative aspect-square animate-pulse rounded-lg bg-muted/60">
      <div className="absolute left-2 top-2 h-4 w-10 rounded-full bg-muted" />
      <div className="absolute right-1 top-1 h-8 w-8 rounded-full bg-muted" />
    </div>
    <div className="px-1 pt-2.5">
      <div className="h-3.5 w-4/5 animate-pulse rounded bg-muted/60" />
      <div className="mt-1 h-3 w-3/5 animate-pulse rounded bg-muted/60" />
      <div className="mt-1.5 h-2.5 w-1/2 animate-pulse rounded bg-muted/60" />
      <div className="mt-1.5 h-4 w-2/5 animate-pulse rounded bg-muted/60" />
      <div className="mt-2.5 h-9 w-full animate-pulse rounded-lg bg-muted/60" />
    </div>
  </div>
);
