import { useMutation } from "@tanstack/react-query";
import { askAI, type AskAIRequest } from "../api/client";

export function useAskAI() {
  return useMutation({
    mutationFn: (payload: AskAIRequest) => askAI(payload),
  });
}
