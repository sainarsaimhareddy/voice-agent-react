import { Search } from "lucide-react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { filtersSchema, clearFilters, type Filters } from "@/lib/contracts";
import { navigate } from "@/lib/location";

export function SearchFilters({ applied, cities }: { applied: Filters; cities: string[] }) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<Filters>({
    defaultValues: applied,
    resolver: zodResolver(filtersSchema),
  });
  const fields = [
    { id: "city", label: "City", options: cities },
    { id: "consent", label: "Consent", options: filtersSchema.shape.consent.options },
    { id: "interest", label: "AI interest", options: filtersSchema.shape.interest.options },
    { id: "analysis", label: "Analysis", options: filtersSchema.shape.analysis.options },
  ] as const;
  return (
    <form
      aria-label="Filter campaign leads"
      className="grid grid-cols-2 items-end gap-3 p-4 sm:grid-cols-3 xl:grid-cols-[1.6fr_1fr_1.15fr_1fr_1fr_auto]"
      onSubmit={handleSubmit((filters) => navigate({ filters }))}
    >
      <label className="field col-span-2 sm:col-span-1">
        Business name
        <span className="relative">
          <Search className="absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted" aria-hidden />
          <input
            type="search"
            placeholder="Search businesses"
            className="w-full pl-8!"
            maxLength={120}
            {...register("business")}
          />
        </span>
      </label>
      {fields.map(({ id, label, options }) => (
        <label key={id} className="field">
          {label}
          <select {...register(id)}>
            <option value="">All</option>
            {id === "city" && applied.city && !cities.includes(applied.city) && (
              <option>{applied.city}</option>
            )}
            {options.filter(Boolean).map((o) => (
              <option key={o} value={o}>
                {o}
              </option>
            ))}
          </select>
        </label>
      ))}
      <div className="col-span-2 flex items-center gap-2 sm:col-span-1">
        <button className="btn grow" type="submit">
          Apply
        </button>
        <button
          className="quiet"
          type="button"
          onClick={() => {
            reset(clearFilters);
            navigate({ filters: clearFilters });
          }}
        >
          Clear
        </button>
      </div>
      {Object.keys(errors).length > 0 && (
        <p className="danger col-span-full" role="alert">
          Check your filters and try again.
        </p>
      )}
    </form>
  );
}
