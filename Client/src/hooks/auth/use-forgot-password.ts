
import { useMutation } from "@tanstack/react-query";

import { forgotPasswordApi } from "../../api/auth.api";
import type { ForgotPasswordInput } from "../../types/auth.types";

const useForgotPassword = () => {
  return useMutation({
    mutationFn: (data: ForgotPasswordInput) =>
      forgotPasswordApi(data),
  });
};

export default useForgotPassword;
