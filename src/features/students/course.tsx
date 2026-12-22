import { schoolName } from "@/features/problems/filter";

export const COURSES = [
  {
    value: "transfer",
    label: "編入コース",
    badge: "badge-transfer",
    border: "border-l-violet-500",
  },
  { value: "exam", label: "定期試験コース", badge: "badge-exam", border: "border-l-green-600" },
] as const;

export type Course = (typeof COURSES)[number]["value"];

const find = (course: string | null) => COURSES.find((c) => c.value === course);

export const isCourse = (value: string): value is Course => find(value) !== undefined;
export const courseBorder = (course: string | null) => find(course)?.border ?? "border-l-line";

export function CourseBadge({ course }: { course: string | null }) {
  const found = find(course);
  return <span className={`badge ${found?.badge ?? ""}`}>{found?.label ?? "コース未設定"}</span>;
}

/** 志望校と目標 */
export function StudentTags({ tags }: { tags: string[] }) {
  return (
    <span className="flex flex-wrap gap-1.5">
      {tags.map((tag) => (
        <span key={tag} className="badge badge-tag">
          {schoolName(tag)}
        </span>
      ))}
    </span>
  );
}
