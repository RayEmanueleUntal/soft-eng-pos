// API helpers for staff user management (/staff-users).
import { apiClient } from "@/lib/api";
import type { AssignedRole, Staff } from "./types";

interface StaffListResponse {
  data?: Staff[];
  [key: string]: unknown;
}

export async function fetchStaffUsers(): Promise<Staff[]> {
  const response = await apiClient.get<StaffListResponse>("/staff-users", {
    params: { limit: 100 },
  });
  const items = response.data?.data;
  return Array.isArray(items) ? items : [];
}

export async function fetchStaffUser(id: number): Promise<Staff> {
  const response = await apiClient.get<Staff>(`/staff-users/${id}`);
  return response.data;
}

// Payload shapes mirror the backend DTOs exactly — the API uses a
// whitelist ValidationPipe, so extra fields (e.g. `id` on update,
// `is_active` on create) are rejected with 400 errors.
export interface CreateStaffPayload {
  username: string;
  first_name: string;
  last_name: string;
  assigned_role: AssignedRole;
  password: string;
}

export interface UpdateStaffPayload {
  username?: string;
  first_name?: string;
  last_name?: string;
  assigned_role?: AssignedRole;
  is_active?: boolean;
  password?: string;
}

export async function createStaffUser(
  payload: CreateStaffPayload,
): Promise<Staff> {
  const response = await apiClient.post<Staff>("/staff-users", payload);
  return response.data;
}

export async function updateStaffUser(
  id: number,
  payload: UpdateStaffPayload,
): Promise<void> {
  await apiClient.patch(`/staff-users/${id}`, payload);
}
