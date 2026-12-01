import directory from "./mainland-schools.json";
import { regions, type School } from "./oracle-engine";

const mainland = new Set(Object.values(regions).flat());
export const schools: readonly School[] = directory.schools.filter(school => mainland.has(school.province));

export const source = {
  date: directory.asOf,
  title: directory.sourceTitle,
  url: directory.sourceUrl,
};

export function searchDirectory(pool: readonly School[], query: string) {
  const clean = (s: string) => s.normalize("NFKC").replace(/\s+/g, "").toLowerCase();
  const needle = clean(query);
  if (!needle) return pool;
  return pool.filter(school => [school.name, ...(school.aliases ?? []), school.id]
    .some(term => clean(term).includes(needle)));
}
