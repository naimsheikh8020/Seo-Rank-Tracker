
import { useMutation } from "@tanstack/react-query";

import { resetPasswordApi } from "../../api/auth.api";
import type { ResetPasswordInput } from "../../types/auth.types";

const useResetPassword = () => {
  return useMutation({
    mutationFn: (data: ResetPasswordInput) =>
      resetPasswordApi(data),
  });
};

export default useResetPassword;
