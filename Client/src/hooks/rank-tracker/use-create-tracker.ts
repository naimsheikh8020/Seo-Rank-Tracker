
// import { useMutation, useQueryClient } from "@tanstack/react-query";

// import { createRankTrackerApi } from "../../api/rank-tracker.api";
// import type { CreateTrackerInput } from "../../types/rank-tracker.types";
// import { rankTrackerKeys } from "./rank-tracker.keys";

// export const useCreateTracker = () => {
//   const queryClient = useQueryClient();

//   return useMutation({
//     mutationFn: (payload: CreateTrackerInput) =>
//       createRankTrackerApi(payload),

//     onSuccess: () => {
//       queryClient.invalidateQueries({
//         queryKey: rankTrackerKeys.lists(),
//       });
//     },
//   });
// };
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { createRankTrackerApi } from "../../api/rank-tracker.api";
import type { GetTrackersResponse } from "../../types/rank-tracker.types";
import { rankTrackerKeys } from "./rank-tracker.keys";

export function useCreateTracker() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: createRankTrackerApi,

        onSuccess: async (response) => {
            const queryKey = rankTrackerKeys.lists();

            queryClient.setQueryData<GetTrackersResponse>(
                queryKey,
                (current) => ({
                    success: response.success,
                    keywords: [
                        response.data,
                        ...(current?.keywords ?? []).filter(
                            (keyword) => keyword._id !== response.data._id,
                        ),
                    ],
                }),
            );

            await queryClient.invalidateQueries({
                queryKey,
            });
        },
    });
}