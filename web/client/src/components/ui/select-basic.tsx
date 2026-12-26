import { ButtonPrimary } from '@/components/pixel-button';
import { Input } from '@/components/ui/input';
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

type SelectBasicCustomInput = {
  value: string;
  placeholder: string;
  onChange: (value: string) => void;
  onCommit: () => void;
};

export function SelectBasic({
  items,
  value,
  onValueChange,
  className,
  open,
  onOpenChange,
  customInput,
}: {
  items: SelectBasicItem[];
  value: string;
  onValueChange: (value: string) => void;
  className?: string;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  customInput?: SelectBasicCustomInput;
}) {
  const selected = items.find((item) => item.value === value) ?? items[0];

  return (
    <Select
      items={items}
      onOpenChange={onOpenChange}
      onValueChange={(next: SelectBasicItem | null) => {
        if (next) onValueChange(next.value);
      }}
      open={open}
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
      <SelectContent
        alignItemWithTrigger={false}
        footer={
          customInput ? (
            <div className="border-t border-border p-1.5">
              <div className="flex items-center gap-1.5">
                <Input
                  aria-label={customInput.placeholder}
                  className="h-8 min-w-0 flex-1 rounded-md text-xs"
                  maxLength={100}
                  onChange={(event) => customInput.onChange(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === 'Tab' || event.key === 'Escape') return;
                    event.stopPropagation();
                    if (event.key === 'Enter') {
                      event.preventDefault();
                      customInput.onCommit();
                    }
                  }}
                  placeholder={customInput.placeholder}
                  value={customInput.value}
                />
                <ButtonPrimary
                  className="shrink-0 px-2.5 py-1"
                  disabled={!customInput.value.trim()}
                  onClick={customInput.onCommit}
                  onKeyDown={(event) => {
                    if (event.key === 'Tab' || event.key === 'Escape') return;
                    event.stopPropagation();
                  }}
                  type="button"
                >
                  Pakai
                </ButtonPrimary>
              </div>
            </div>
          ) : undefined
        }
      >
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
