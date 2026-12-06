
import api from "../lib/axios";

import type {
  ApiResponse,
  AuthResponse,
  LoginInput,
  RegisterInput,
  ForgotPasswordInput,
  ResetPasswordInput,
} from "../types/auth.types";

// Get current authenticated user
export const getCurrentUserApi = async () => {
  const response = await api.get<AuthResponse>("/auth/me");
  return response.data;
};


// Login
export const loginApi = async (data: LoginInput) => {
  const response = await api.post<AuthResponse>("/auth/login", data);
  return response.data;
};

// Register
export const registerApi = async (data: RegisterInput) => {
  const response = await api.post<AuthResponse>("/auth/register", data);
  return response.data;
};

// Logout
export const logoutApi = async () => {
  const response = await api.post<ApiResponse>("/auth/logout");
  return response.data;
};

// Forgot password
export const forgotPasswordApi = async (data: ForgotPasswordInput) => {
  const response = await api.post<ApiResponse>(
    "/auth/forgot-password",
    data
  );

  return response.data;
};

// Reset password
export const resetPasswordApi = async (data: ResetPasswordInput) => {
  const response = await api.post<ApiResponse>(
    "/auth/reset-password",
    data
  );

  return response.data;
};
