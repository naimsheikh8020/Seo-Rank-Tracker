import { useMutation, useQueryClient } from "@tanstack/react-query";

import { logoutApi } from "../../api/auth.api";
import useAuthStore from "../../stores/auth.store";

const useLogout = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: logoutApi,

    onSuccess: () => {
      // Clear authenticated user
      useAuthStore.getState().clearUser();

      // Keep the active auth query in a fresh guest state after logout.
      queryClient.setQueryData(["auth", "me"], null);
    },
  });
};

export default useLogout;