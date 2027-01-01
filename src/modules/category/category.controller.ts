import { Request, Response } from "express";
import { asyncHandler } from "../../middlewares";
import { categoryServices } from "./category.service";
import { buildPaginationAndSort } from "../../utils/pagination-sort";
import { revalidateClient } from "../../utils/revalidate-client";

const getCategories = asyncHandler(async (req: Request, res: Response) => {
  const { search, isFeatured, isActive, includeInactive } = req.query;

  const { skip, take, orderBy } = buildPaginationAndSort(req.query);

  const booleanIsFeatured =
    isFeatured === "true" ? true : isFeatured === "false" ? false : undefined;
  const booleanIsActive =
    isActive === "true" ? true : isActive === "false" ? false : undefined;

  const result = await categoryServices.getCategories({
    skip,
    take,
    orderBy,
    search: search as string | undefined,
    isFeatured: booleanIsFeatured,
    isActive: booleanIsActive,
    includeInactive: includeInactive === "true",
  });

  res.status(200).json({
    success: true,
    message: "Categories retrieved successfully!",
    meta: {
      total: result.total,
      page: Math.ceil(skip / take) + 1,
      totalPages: Math.ceil(result.total / take),
      limit: take,
      skip: skip,
    },
    data: result.data,
  });
});

const createCategory = asyncHandler(async (req: Request, res: Response) => {
  const result = await categoryServices.createCategory(req.body);
  revalidateClient({
    tags: ["categories"],
    paths: ["/", "/medicines"],
  });
  res.status(201).json({
    success: true,
    message: "Category created successfully!",
    data: result,
  });
});

const updateCategory = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;

  const result = await categoryServices.updateCategory(id as string, req.body);
  revalidateClient({
    tags: ["categories"],
    paths: ["/", "/medicines"],
  });

  res.status(200).json({
    success: true,
    message: "Category updated successfully!",
    data: result,
  });
});

const deleteCategory = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;

  await categoryServices.deleteCategory(id as string);
  revalidateClient({
    tags: ["categories"],
    paths: ["/", "/medicines"],
  });

  res.status(200).json({
    success: true,
    message: "Category deleted successfully!",
  });
});

export const categoryControllers = {
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory,
};
