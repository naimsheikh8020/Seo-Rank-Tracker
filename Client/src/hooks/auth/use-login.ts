
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { loginApi } from "../../api/auth.api";
import useAuthStore from "../../stores/auth.store";
import type { LoginInput } from "../../types/auth.types";

const useLogin = () => {
  const queryClient = useQueryClient();
  const setUser = useAuthStore((state) => state.setUser);

  return useMutation({
    mutationFn: (data: LoginInput) => loginApi(data),

    onSuccess: (response) => {
      setUser(response.data.user);
      queryClient.setQueryData(["auth", "me"], response.data.user);
    },
  });
};

export default useLogin;
