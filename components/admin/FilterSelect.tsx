"use client";

/** A dropdown that submits its form as soon as a choice is made, e.g. a list's filter beside its search. */
export function FilterSelect({ name, label, value, options }: {
  name: string;
  label: string;
  value: string;
  options: { value: string; label: string }[];
}) {
  return (
    <select
      name={name}
      aria-label={label}
      className="adm-select adm-filter-select"
      defaultValue={value}
      onChange={(event) => event.currentTarget.form?.requestSubmit()}
    >
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  );
}
