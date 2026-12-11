import { apiRequest } from "@/services/api";

export function register(email, password, fullName) {
  return apiRequest("/auth/register", { method: "POST", body: { email, password, fullName } });
}

export function login(email, password) {
  return apiRequest("/auth/login", { method: "POST", body: { email, password } });
}

export function logout() {
  return apiRequest("/auth/logout", { method: "POST" });
}

export function getCurrentUser() {
  return apiRequest("/auth/me");
}
