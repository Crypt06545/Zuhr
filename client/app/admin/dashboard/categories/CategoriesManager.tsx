"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import {
  keepPreviousData,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { FolderTree, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { PaginationBar } from "@/components/common/Paginationbar";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useDebouncedValue } from "@/hooks/Usecursorpagination";
import {
  deleteCategoryApi,
  getCategoriesApi,
  getCategoryListApi,
  type AdminCategory,
} from "@/lib/api/Categories.api";
import { apiErrorMessage } from "@/lib/api/orders.api";
import { childCounts } from "@/lib/categories";

import { ConfirmDeleteDialog } from "../ConfirmDeleteDialog";
import { CategoryDialog } from "./CategoryDialog";

type ParentFilter = string;

const formatDate = (value?: string) =>
  value
    ? new Date(value).toLocaleDateString("en-GB", { dateStyle: "medium" })
    : "—";

export const CategoriesManager = () => {
  const queryClient = useQueryClient();

  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [query, setQuery] = useState("");
  const [parentFilter, setParentFilter] = useState<ParentFilter>("all");

  const [editing, setEditing] = useState<AdminCategory | "new" | null>(null);
  const [deleting, setDeleting] = useState<AdminCategory | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const search = useDebouncedValue(query.trim(), 400);

  useEffect(() => {
    setPage(1);
  }, [search, parentFilter, limit]);

  const list = useQuery({
    queryKey: ["admin-categories-list", page, limit, search, parentFilter],
    queryFn: ({ signal }) =>
      getCategoryListApi(
        {
          page,
          limit,
          search: search || undefined,
          rootOnly: parentFilter === "root",
          parentId:
            parentFilter !== "all" && parentFilter !== "root"
              ? parentFilter
              : undefined,
        },
        signal,
      ),
    placeholderData: keepPreviousData,
    retry: 1,
  });

  const allQuery = useQuery({
    queryKey: ["admin-categories"],
    queryFn: ({ signal }) => getCategoriesApi(signal),
    staleTime: 5 * 60 * 1000,
  });

  const all = useMemo<AdminCategory[]>(
    () =>
      (allQuery.data ?? []).map((item) => ({
        ...item,
        image: item.image ?? "",
        parentId: item.parentId ?? null,
      })),
    [allQuery.data],
  );

  const names = useMemo(
    () => new Map(all.map((item) => [item._id, item.name])),
    [all],
  );
  const children = useMemo(() => childCounts(all), [all]);

  const rows = list.data?.data ?? [];
  const meta = list.data?.meta;
  const totalPages = meta?.totalPages ?? 1;

  useEffect(() => {
    if (meta && page > Math.max(1, totalPages))
      setPage(Math.max(1, totalPages));
  }, [meta, page, totalPages]);

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ["admin-categories-list"] });
    queryClient.invalidateQueries({ queryKey: ["admin-categories"] });
  };

  const handleDelete = async () => {
    if (!deleting) return;
    setIsDeleting(true);

    try {
      await deleteCategoryApi(deleting._id);
      toast.success(`${deleting.name} deleted.`);
      setDeleting(null);
      refresh();
    } catch (error) {
      toast.error(apiErrorMessage(error, "Failed to delete the category."));
    } finally {
      setIsDeleting(false);
    }
  };

  const filtered = parentFilter !== "all" || search !== "";
  const topLevel = all.filter((item) => !item.parentId);

  return (
    <>
      <Card>
        <CardHeader className="gap-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <CardTitle>All categories</CardTitle>
              <CardDescription>
                {meta
                  ? `${meta.total} ${meta.total === 1 ? "category" : "categories"}${filtered ? " match your filters" : ""}`
                  : "Loading..."}
              </CardDescription>
            </div>
            <Button type="button" onClick={() => setEditing("new")}>
              <Plus className="mr-2 h-4 w-4" />
              Add category
            </Button>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative w-full sm:max-w-xs">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search categories..."
                aria-label="Search categories"
                className="h-9 pl-9"
              />
            </div>

            <select
              value={parentFilter}
              onChange={(e) => setParentFilter(e.target.value)}
              aria-label="Filter by parent"
              className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-primary/30 sm:w-56"
            >
              <option value="all">All categories</option>
              <option value="root">Top level only</option>
              {topLevel.length > 0 && (
                <optgroup label="Inside a parent">
                  {topLevel
                    .sort((a, b) => a.name.localeCompare(b.name))
                    .map((item) => (
                      <option key={item._id} value={item._id}>
                        {item.name}
                      </option>
                    ))}
                </optgroup>
              )}
            </select>

            {filtered && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  setQuery("");
                  setParentFilter("all");
                }}
              >
                Clear filters
              </Button>
            )}
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          {list.isLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <div
                  key={i}
                  className="h-14 animate-pulse rounded-md bg-muted/50"
                />
              ))}
            </div>
          ) : list.isError ? (
            <div className="flex flex-col items-center gap-3 py-10 text-center">
              <p className="text-sm text-muted-foreground">
                {apiErrorMessage(list.error, "Failed to load categories.")}
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => list.refetch()}
              >
                Try again
              </Button>
            </div>
          ) : (
            <div
              className={
                list.isFetching ? "opacity-60 transition-opacity" : undefined
              }
            >
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Category</TableHead>
                    <TableHead className="hidden sm:table-cell">Slug</TableHead>
                    <TableHead className="hidden md:table-cell">
                      Parent
                    </TableHead>
                    <TableHead className="hidden lg:table-cell">
                      Created
                    </TableHead>
                    <TableHead className="w-28 text-right">
                      <span className="sr-only">Actions</span>
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="h-40 text-center">
                        <div className="flex flex-col items-center gap-3 text-muted-foreground">
                          <FolderTree className="h-8 w-8" aria-hidden="true" />
                          <p className="text-sm">
                            {filtered
                              ? "No categories match your filters."
                              : "No categories yet."}
                          </p>
                          {!filtered && (
                            <Button
                              type="button"
                              size="sm"
                              onClick={() => setEditing("new")}
                            >
                              <Plus className="mr-2 h-4 w-4" />
                              Add your first category
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ) : (
                    rows.map((category) => {
                      const subCount = children.get(category._id) ?? 0;
                      const parentName = category.parentId
                        ? (names.get(category.parentId) ?? "—")
                        : null;

                      return (
                        <TableRow key={category._id}>
                          <TableCell>
                            <div className="flex items-center gap-3">
                              <div className="relative flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border bg-muted text-muted-foreground">
                                {category.image ? (
                                  <Image
                                    src={category.image}
                                    alt=""
                                    fill
                                    sizes="44px"
                                    className="object-cover"
                                  />
                                ) : (
                                  <FolderTree
                                    className="h-5 w-5"
                                    aria-hidden="true"
                                  />
                                )}
                              </div>
                              <div className="min-w-0">
                                <p className="max-w-[10rem] truncate text-sm font-medium sm:max-w-xs">
                                  {category.name}
                                </p>
                                <p className="text-xs text-muted-foreground">
                                  {subCount > 0
                                    ? `${subCount} sub-${subCount === 1 ? "category" : "categories"}`
                                    : parentName
                                      ? `in ${parentName}`
                                      : "Top level"}
                                </p>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell className="hidden font-mono text-xs text-muted-foreground sm:table-cell">
                            {category.slug}
                          </TableCell>
                          <TableCell className="hidden text-sm md:table-cell">
                            {parentName ?? (
                              <span className="text-muted-foreground">—</span>
                            )}
                          </TableCell>
                          <TableCell className="hidden text-sm text-muted-foreground lg:table-cell">
                            {formatDate(category.createdAt)}
                          </TableCell>
                          <TableCell>
                            <div className="flex justify-end gap-1">
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                aria-label={`Edit ${category.name}`}
                                title="Edit"
                                onClick={() => setEditing(category)}
                              >
                                <Pencil className="h-4 w-4" />
                              </Button>
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                aria-label={`Delete ${category.name}`}
                                title="Delete"
                                className="text-muted-foreground hover:text-destructive"
                                onClick={() => setDeleting(category)}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </div>
          )}

          <PaginationBar
            page={page}
            count={rows.length}
            total={meta?.total}
            limit={limit}
            onLimitChange={setLimit}
            hasPrev={page > 1}
            hasNext={page < totalPages}
            onPrev={() => setPage((current) => Math.max(1, current - 1))}
            onNext={() => setPage((current) => current + 1)}
          />
        </CardContent>
      </Card>

      <CategoryDialog
        open={editing !== null}
        category={editing && editing !== "new" ? editing : null}
        all={all}
        onClose={() => setEditing(null)}
      />

      <ConfirmDeleteDialog
        open={deleting !== null}
        onOpenChange={(open) => {
          if (!open && !isDeleting) setDeleting(null);
        }}
        title="Delete this category?"
        description={`${deleting?.name ?? "This category"} will be removed. A category that still has products or sub-categories cannot be deleted. Move or delete those first.`}
        onConfirm={handleDelete}
        isLoading={isDeleting}
      />
    </>
  );
};
