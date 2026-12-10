export interface User {
  id: string;
  name: string;
  email: string;
  plan: "free" | "pro";
  subscriptionStatus?: "free" | "active" | "expired";
  subscriptionExpiresAt?: string | null;
  
  // 👇 Add these two fields
  analysisCount: number;
  lastAnalysisDate?: string | null;
}

export interface ApiResponse<T = undefined> {
  success: boolean;
  message?: string;
  data?: T;
}

export interface AuthResponse {
  success: boolean;
  message?: string;
  data: {
    user: User;
  };
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
}

export interface ForgotPasswordInput {
  email: string;
}

export interface ResetPasswordInput {
  email: string;
  otp: string;
  password: string;
}