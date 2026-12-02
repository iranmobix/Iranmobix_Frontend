"use client";
import { useRef } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { submitProductComment, type SubmitProductCommentInput } from "../services/product-comments";

export function useSubmitProductComment() {
  const locked = useRef(false);
  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationKey: ["products", "comment-submit"],
    mutationFn: submitProductComment,
    retry: false,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["user-panel", "comments"], refetchType: "none" });
    },
  });
  const submit = async (input: SubmitProductCommentInput) => {
    if (locked.current) return;
    locked.current = true;
    try {
      return await mutation.mutateAsync(input);
    } finally {
      locked.current = false;
    }
  };
  return { submit, isPending: mutation.isPending };
}
