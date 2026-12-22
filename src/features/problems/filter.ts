export type ProblemFilter = { subject: string; unit: string; q: string };

type Filterable = { subject: string; unit: string; title: string; body: string };

export function filterProblems<T extends Filterable>(problems: T[], filter: ProblemFilter): T[] {
  const words = filter.q.toLowerCase().split(/\s+/).filter(Boolean);
  return problems.filter((p) => {
    const text = `${p.title}\n${p.body}`.toLowerCase();
    return (
      (!filter.subject || p.subject === filter.subject) &&
      (!filter.unit || p.unit === filter.unit) &&
      words.every((w) => text.includes(w))
    );
  });
}

export const unique = (values: string[]) => [...new Set(values)];
