import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { deleteReminder, fetchReminders, saveReminder } from "@/lib/api";
import type { ReminderInput } from "@/shared/types";

export function useReminders(params: { category?: string; search?: string } = {}) {
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ["/api/reminders", params],
    queryFn: () => fetchReminders(params),
  });

  const save = useMutation({
    mutationFn: ({ input, id }: { input: ReminderInput; id?: number }) => saveReminder(input, id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["/api/reminders"] }),
  });

  const remove = useMutation({
    mutationFn: (id: number) => deleteReminder(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["/api/reminders"] }),
  });

  return { ...query, save, remove };
}
