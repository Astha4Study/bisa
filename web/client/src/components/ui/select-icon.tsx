import type { ReactElement } from 'react';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

export type SelectIconItem = {
  label: string;
  value: string;
  /** Simbol pembanding, mis. ">" untuk ambang "di atas". */
  op?: string;
  icon?: ReactElement;
};

function OpMark({ op }: { op: string }) {
  return (
    <span className="w-3 shrink-0 text-center font-mono text-xs leading-none text-muted-foreground">
      {op}
    </span>
  );
}

export function SelectIcon({
  items,
  value,
  onValueChange,
  className,
  disabled,
}: {
  items: SelectIconItem[];
  value: string;
  onValueChange: (value: string) => void;
  className?: string;
  disabled?: boolean;
}) {
  const selected = items.find((item) => item.value === value) ?? items[0];

  return (
    <Select
      disabled={disabled}
      items={items}
      onValueChange={(next: SelectIconItem | null) => {
        if (next) onValueChange(next.value);
      }}
      value={selected}
    >
      <SelectTrigger className={className} disabled={disabled}>
        <SelectValue>
          {(item: SelectIconItem) => (
            <span className="flex items-center gap-2">
              {item.op && <OpMark op={item.op} />}
              <span className="font-label text-xs tabular-nums">
                {item.label}
              </span>
            </span>
          )}
        </SelectValue>
      </SelectTrigger>
      <SelectContent alignItemWithTrigger={false}>
        <SelectGroup>
          {items.map((item) => (
            <SelectItem key={item.value} value={item}>
              {item.op ? <OpMark op={item.op} /> : item.icon}
              <span className="font-label text-xs tabular-nums">
                {item.label}
              </span>
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  );
}
