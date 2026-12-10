
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { registerApi } from "../../api/auth.api";
import useAuthStore from "../../stores/auth.store";
import type { RegisterInput } from "../../types/auth.types";

const useRegister = () => {
  const queryClient = useQueryClient();
  const setUser = useAuthStore((state) => state.setUser);

  return useMutation({
    mutationFn: (data: RegisterInput) => registerApi(data),

    onSuccess: (response) => {
      setUser(response.data.user);
      queryClient.setQueryData(["auth", "me"], response.data.user);
    },
  });
};

export default useRegister;
