"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { format, parseISO, addDays, subDays } from "date-fns";
import { ChevronLeft, ChevronRight, CalendarDays } from "lucide-react";
import { DayPicker } from "react-day-picker";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

interface DateNavProps {
  date: string; // yyyy-MM-dd
}

export function DateNav({ date }: DateNavProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const current = parseISO(`${date}T12:00:00`);

  const navigate = (d: Date) => {
    const str = format(d, "yyyy-MM-dd");
    router.push(`/log/${str}`);
  };

  const handleSelect = (d: Date | undefined) => {
    if (!d) return;
    setOpen(false);
    navigate(d);
  };

  return (
    <div className="flex items-center gap-1">
      <Button
        variant="ghost"
        size="icon"
        className="size-8 text-muted-foreground"
        onClick={() => navigate(subDays(current, 1))}
        type="button"
        aria-label="Previous day"
      >
        <ChevronLeft className="size-4" />
      </Button>

      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="ghost"
            size="sm"
            className="gap-1.5 text-sm font-medium px-2"
            type="button"
          >
            <CalendarDays className="size-3.5 text-muted-foreground" />
            {format(current, "EEE, MMM d")}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0" align="center">
          <DayPicker
            mode="single"
            selected={current}
            onSelect={handleSelect}
            disabled={{ after: new Date() }}
            classNames={{ root: "p-3" }}
          />
        </PopoverContent>
      </Popover>

      <Button
        variant="ghost"
        size="icon"
        className="size-8 text-muted-foreground"
        onClick={() => navigate(addDays(current, 1))}
        disabled={format(addDays(current, 1), "yyyy-MM-dd") > format(new Date(), "yyyy-MM-dd")}
        type="button"
        aria-label="Next day"
      >
        <ChevronRight className="size-4" />
      </Button>
    </div>
  );
}
