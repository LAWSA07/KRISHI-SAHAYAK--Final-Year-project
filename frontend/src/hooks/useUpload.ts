import { useMutation } from "@tanstack/react-query";
import { detectDisease } from "../api/client";

export function useDetectDisease() {
  return useMutation({
    mutationFn: (file: File) => detectDisease(file),
  });
}
