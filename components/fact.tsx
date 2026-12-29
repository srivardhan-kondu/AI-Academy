/** Shows a fact from lib/site.ts, or a highlighted placeholder until it is filled in. */
export function Fact({ value, placeholder }: { value: string | null; placeholder: string }) {
  return value ? <>{value}</> : <span className="todo">[{placeholder}]</span>;
}
