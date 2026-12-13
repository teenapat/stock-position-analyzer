import { cn } from "@/lib/utils";

type SwitchRowProps = {
  label: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
};

export function SwitchRow({ label, checked, onCheckedChange }: SwitchRowProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onCheckedChange(!checked)}
      className="inline-flex min-h-11 min-w-11 items-center justify-end gap-2 rounded-lg px-1 sm:min-h-0 sm:min-w-0"
    >
      <span className="text-[12px] text-muted-foreground">{label}</span>
      <span
        className={cn(
          "relative h-7 w-12 rounded-full border transition-colors",
          checked ? "border-primary/50 bg-primary/25" : "border-border bg-muted",
        )}
      >
        <span
          className={cn(
            "absolute top-0.5 block h-6 w-6 rounded-full bg-foreground transition-transform",
            checked ? "translate-x-[22px] bg-primary-foreground" : "translate-x-0.5",
          )}
        />
      </span>
    </button>
  );
}