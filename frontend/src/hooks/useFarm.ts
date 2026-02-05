import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getCropOptions, recommendCrop, type CropRecommendationInput } from "../api/client";

export const cropKeys = {
  options: () => ["crop", "options"] as const,
  recommend: () => ["crop", "recommend"] as const,
};

export function useCropOptions() {
  return useQuery({
    queryKey: cropKeys.options(),
    queryFn: getCropOptions,
    staleTime: 5 * 60 * 1000,
  });
}

export function useRecommendCrop() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CropRecommendationInput) => recommendCrop(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: cropKeys.recommend() });
    },
  });
}
