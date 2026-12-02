"use client";
import { useQuery } from "@tanstack/react-query";
import { productCommentsOptions } from "../services/product-comments";

export function useProductComments(slug?: string) {
  return useQuery(productCommentsOptions(slug));
}
