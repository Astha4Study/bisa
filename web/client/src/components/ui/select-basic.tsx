import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

export type SelectBasicItem = {
  label: string;
  value: string;
};

export function SelectBasic({
  items,
  value,
  onValueChange,
  className,
}: {
  items: SelectBasicItem[];
  value: string;
  onValueChange: (value: string) => void;
  className?: string;
}) {
  const selected = items.find((item) => item.value === value) ?? items[0];

  return (
    <Select
      items={items}
      onValueChange={(next: SelectBasicItem | null) => {
        if (next) onValueChange(next.value);
      }}
      value={selected}
    >
      <SelectTrigger className={className}>
        <SelectValue>
          {(item: SelectBasicItem) => (
            <span className="font-label text-xs tabular-nums">
              {item.label}
            </span>
          )}
        </SelectValue>
      </SelectTrigger>
      <SelectContent alignItemWithTrigger={false}>
        <SelectGroup>
          {items.map((item) => (
            <SelectItem key={item.value} value={item}>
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
