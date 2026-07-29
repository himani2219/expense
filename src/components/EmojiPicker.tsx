import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

interface EmojiPickerProps {
  label?: string;
  value: string;
  onChange: (emoji: string) => void;
  options: readonly string[];
  allowCustom?: boolean;
}

export function EmojiPicker({ label = "Emoji", value, onChange, options, allowCustom = true }: EmojiPickerProps) {
  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto rounded-2xl border border-border/60 bg-muted/30 p-2">
        {options.map((option) => (
          <button
            key={option}
            type="button"
            aria-label={`Use ${option} emoji`}
            onClick={() => onChange(option)}
            className={cn(
              "size-9 shrink-0 rounded-xl text-lg grid place-items-center transition-all",
              value === option
                ? "bg-primary text-primary-foreground scale-110 shadow-sm"
                : "bg-background hover:bg-accent",
            )}
          >
            {option}
          </button>
        ))}
      </div>
      {allowCustom && (
        <Input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          maxLength={4}
          placeholder="Or type your own"
          className="rounded-2xl h-11 text-center text-xl"
        />
      )}
    </div>
  );
}
