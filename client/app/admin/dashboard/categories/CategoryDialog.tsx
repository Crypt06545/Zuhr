"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import { useForm } from "react-hook-form";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { FolderTree, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { FieldError } from "@/components/common/FieldError";
import {
  ImageUpload,
  type ImageItem,
} from "@/components/dashboard/ImageUpload";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  createCategoryApi,
  updateCategoryApi,
  type AdminCategory,
} from "@/lib/api/Categories.api";
import { apiErrorMessage } from "@/lib/api/orders.api";
import { descendantIds } from "@/lib/categories";

type FormValues = { name: string; parentId: string };

const selectClass =
  "h-10 w-full rounded-md border border-input bg-background px-3 text-sm outline-none transition-colors focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/30";

interface CategoryFormProps {
  category: AdminCategory | null;
  all: AdminCategory[];
  onClose: () => void;
}

const CategoryForm = ({ category, all, onClose }: CategoryFormProps) => {
  const queryClient = useQueryClient();
  const isEdit = !!category;

  const [images, setImages] = useState<ImageItem[]>([]);
  const [imageError, setImageError] = useState("");

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({
    defaultValues: {
      name: category?.name ?? "",
      parentId: category?.parentId ?? "",
    },
  });

  const parentOptions = useMemo(() => {
    const blocked = category
      ? new Set([category._id, ...descendantIds(all, category._id)])
      : new Set<string>();

    return all
      .filter((item) => !blocked.has(item._id))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [all, category]);

  const save = useMutation({
    mutationFn: (formData: FormData) =>
      category
        ? updateCategoryApi(category._id, formData)
        : createCategoryApi(formData),
    onSuccess: () => {
      toast.success(isEdit ? "Category updated." : "Category created.");
      queryClient.invalidateQueries({ queryKey: ["admin-categories-list"] });
      queryClient.invalidateQueries({ queryKey: ["admin-categories"] });
      onClose();
    },
    onError: (error) =>
      toast.error(apiErrorMessage(error, "Failed to save the category.")),
  });

  const onSubmit = (values: FormValues) => {
    const name = values.name.trim();
    const file = images[0]?.file;
    const formData = new FormData();

    if (!category) {
      formData.append("name", name);
      if (values.parentId) formData.append("parentId", values.parentId);
    } else {
      const parentChanged = values.parentId !== (category.parentId ?? "");

      if (name !== category.name) formData.append("name", name);
      if (parentChanged) formData.append("parentId", values.parentId || "null");

      if (!file && name === category.name && !parentChanged) {
        toast.info("Nothing to save.");
        return;
      }
    }

    if (file) formData.append("image", file);

    save.mutate(formData);
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
      <div className="space-y-2">
        <Label htmlFor="category-name">
          Name <span className="text-red-500">*</span>
        </Label>
        <Input
          id="category-name"
          autoFocus
          placeholder="e.g. Oud & Woody"
          aria-invalid={!!errors.name}
          {...register("name", {
            required: "Category name is required",
            validate: (value) => {
              const length = value.trim().length;

              if (length < 2) return "At least 2 characters";
              if (length > 100) return "Maximum 100 characters";
              return true;
            },
          })}
        />
        <FieldError message={errors.name?.message} />
        <p className="text-xs text-muted-foreground">
          The web address is made from the name, using English letters and
          numbers.
        </p>
      </div>

      <div className="space-y-2">
        <Label htmlFor="category-parent">Parent category</Label>
        <select
          id="category-parent"
          className={selectClass}
          {...register("parentId")}
        >
          <option value="">None (top level)</option>
          {parentOptions.map((item) => (
            <option key={item._id} value={item._id}>
              {item.name}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-2">
        <Label>Image</Label>

        {category?.image && images.length === 0 && (
          <div className="flex items-center gap-3 rounded-lg border border-border p-2">
            <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-md bg-muted">
              <Image
                src={category.image}
                alt={category.name}
                fill
                sizes="56px"
                className="object-cover"
              />
            </div>
            <p className="text-xs text-muted-foreground">
              Current image. Choose a new one below to replace it.
            </p>
          </div>
        )}

        <ImageUpload
          value={images}
          onChange={(items) => {
            setImages(items);
            setImageError("");
          }}
          max={1}
          error={imageError}
        />
      </div>

      <DialogFooter className="gap-2 sm:gap-0">
        <Button
          type="button"
          variant="outline"
          onClick={onClose}
          disabled={save.isPending}
        >
          Cancel
        </Button>
        <Button type="submit" disabled={save.isPending}>
          {save.isPending ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Saving...
            </>
          ) : isEdit ? (
            "Save changes"
          ) : (
            "Create category"
          )}
        </Button>
      </DialogFooter>
    </form>
  );
};

interface CategoryDialogProps {
  open: boolean;
  category: AdminCategory | null;
  all: AdminCategory[];
  onClose: () => void;
}

export const CategoryDialog = ({
  open,
  category,
  all,
  onClose,
}: CategoryDialogProps) => (
  <Dialog
    open={open}
    onOpenChange={(next) => {
      if (!next) onClose();
    }}
  >
    <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-lg">
      <DialogHeader>
        <DialogTitle className="flex items-center gap-2">
          <FolderTree className="h-5 w-5" aria-hidden="true" />
          {category ? "Edit category" : "New category"}
        </DialogTitle>
        <DialogDescription>
          {category
            ? "Change the name, parent or image."
            : "Add a category to organise your products."}
        </DialogDescription>
      </DialogHeader>

      {open && (
        <CategoryForm
          key={category?._id ?? "new"}
          category={category}
          all={all}
          onClose={onClose}
        />
      )}
    </DialogContent>
  </Dialog>
);
