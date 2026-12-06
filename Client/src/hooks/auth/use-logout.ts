
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { logoutApi } from "../../api/auth.api";
import useAuthStore from "../../stores/auth.store";

const useLogout = () => {
  const queryClient = useQueryClient();
  const clearUser = useAuthStore((state) => state.clearUser);

  return useMutation({
    mutationFn: logoutApi,

    onSettled: () => {
      clearUser();
      queryClient.clear();
    },
  });
};

export default useLogout;
