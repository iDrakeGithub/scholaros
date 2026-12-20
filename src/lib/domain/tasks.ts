export type TaskStatus = "not_started" | "in_progress" | "completed" | "archived";
export type Priority = "low" | "medium" | "high" | "urgent";

export function isOverdue(task: { due_at?: string | null; status: TaskStatus }, now = new Date()) {
  return Boolean(task.due_at && task.status !== "completed" && task.status !== "archived" && new Date(task.due_at).getTime() < now.getTime());
}

export function taskSortValue(task: { due_at?: string | null; priority: Priority }) {
  const priorityRank: Record<Priority, number> = { urgent: 0, high: 1, medium: 2, low: 3 };
  return [task.due_at ? new Date(task.due_at).getTime() : Number.MAX_SAFE_INTEGER, priorityRank[task.priority]] as const;
}
