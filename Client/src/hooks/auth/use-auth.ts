import { useQuery } from "@tanstack/react-query";
import axios from "axios";

import { getCurrentUserApi } from "../../api/auth.api";
import useAuthStore from "../../stores/auth.store";

const useAuth = () => {
  const setUser = useAuthStore((state) => state.setUser);
  const clearUser = useAuthStore((state) => state.clearUser);

  return useQuery({
    queryKey: ["auth", "me"],

    queryFn: async () => {
      try {
        const response = await getCurrentUserApi();
        setUser(response.data.user);

        return response.data.user;
      } catch (error) {
        if (axios.isAxiosError(error) && error.response?.status === 401) {
          clearUser();
          return null;
        }

        throw error;
      }
    },

    retry: false,
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
  });
};

export default useAuth;