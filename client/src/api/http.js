import axios from "axios";

export const http = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "/api",
  withCredentials: true,
  headers: { "Content-Type": "application/json" },
  timeout: 12000,
});

export function getApiError(error) {
  if (error.response?.data?.message) return error.response.data.message;
  if (error.code === "ECONNABORTED") return "The request took too long. Please try again.";
  if (!error.response) return "Could not reach the server. Check your connection and try again.";
  return "Something went wrong. Please try again.";
}

