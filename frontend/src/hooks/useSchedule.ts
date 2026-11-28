import { api } from "../services/api";
import type { ClassEntry } from "../services/types";
import { useApi } from "./useApi";

type FacultyLink = { id: number; name: string; designation: string } | null;

export function useSchedule() {
  const r = useApi(() => api.get<{ entries: ClassEntry[]; has_program: boolean; is_faculty?: boolean; faculty?: FacultyLink }>("/schedule/me"));
  return {
    ...r,
    entries: r.data?.entries ?? [],
    hasProgram: r.data?.has_program ?? true,
    /** true for faculty accounts: the schedule then shows the classes they TEACH */
    isFaculty: r.data?.is_faculty ?? false,
    /** the faculty-list entry that matches the faculty member's name (null = name not found) */
    faculty: (r.data?.faculty ?? null) as FacultyLink,
  };
}
