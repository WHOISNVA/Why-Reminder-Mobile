import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getMe, login, logout, register } from "@/lib/api";
import type { PublicUser } from "@/shared/types";

export function useAuth() {
  const queryClient = useQueryClient();

  const me = useQuery({
    queryKey: ["/api/auth/me"],
    queryFn: getMe,
  });

  const loginMutation = useMutation({
    mutationFn: login,
    onSuccess: async (user) => {
      queryClient.setQueryData(["/api/auth/me"], user);
      await queryClient.invalidateQueries({ queryKey: ["/api/reminders"] });
    },
  });

  const registerMutation = useMutation({
    mutationFn: register,
    onSuccess: async (user) => {
      queryClient.setQueryData(["/api/auth/me"], user);
      await queryClient.invalidateQueries({ queryKey: ["/api/reminders"] });
    },
  });

  const logoutMutation = useMutation({
    mutationFn: logout,
    onSuccess: () => {
      queryClient.setQueryData(["/api/auth/me"], null);
      queryClient.clear();
    },
  });

  return {
    user: (me.data ?? null) as PublicUser | null,
    isLoading: me.isPending,
    login: loginMutation,
    register: registerMutation,
    logout: logoutMutation,
  };
}
