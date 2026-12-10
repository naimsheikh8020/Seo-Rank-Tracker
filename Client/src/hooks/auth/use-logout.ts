import { useMutation, useQueryClient } from "@tanstack/react-query";

import { logoutApi } from "../../api/auth.api";
import useAuthStore from "../../stores/auth.store";

const useLogout = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: logoutApi,

    onSuccess: () => {
      queryClient.clear();
      useAuthStore.getState().clearUser();

      queryClient.setQueryData(["auth", "me"], null);
    },
  });
};

export default useLogout;