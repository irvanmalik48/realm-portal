"use client";

import { CalendarDays, X } from "lucide-react";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

/** Runs when the form around the hidden input is reset, as it is after it was sent. */
function useFormReset(onReset: () => void) {
  const input = useRef<HTMLInputElement>(null);
  const reset = useEffectEvent(onReset);
  useEffect(() => {
    const form = input.current?.form;
    const listener = () => reset();
    form?.addEventListener("reset", listener);
    return () => form?.removeEventListener("reset", listener);
  }, []);
  return input;
}

type Option = { value: string; label: string };

/** A select that sends its value with the form around it. */
export function SelectField({
  id,
  name,
  options,
  defaultValue = options[0]?.value ?? "",
}: {
  id: string;
  name: string;
  options: Option[];
  defaultValue?: string;
}) {
  const [value, setValue] = useState(defaultValue);
  const input = useFormReset(() => setValue(defaultValue));
  return (
    <>
      <input ref={input} type="hidden" name={name} value={value} />
      <Select
        items={options}
        value={value}
        onValueChange={(next) => next && setValue(next)}
      >
        <SelectTrigger id={id} className="w-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent alignItemWithTrigger={false}>
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </>
  );
}

const two = (value: number) => String(value).padStart(2, "0");
const hours = Array.from({ length: 24 }, (_, hour) => two(hour));
const minutes = Array.from({ length: 12 }, (_, step) => two(step * 5));

function TimePart({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: string[];
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <Select value={value} onValueChange={(next) => next && onChange(next)}>
      <SelectTrigger
        size="sm"
        aria-label={label}
        className="flex-1 tabular-nums"
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent alignItemWithTrigger={false} className="max-h-60">
        {options.map((option) => (
          <SelectItem key={option} value={option}>
            {option}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

const dayFormat = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium" });

/**
 * Picks a date and time and sends it as "2026-01-31T18:00", or nothing. It carries no time
 * zone; the label says which one is meant.
 */
export function DateTimeField({
  id,
  name,
  empty,
}: {
  id: string;
  name: string;
  /** What it says while nothing is picked. */
  empty: string;
}) {
  const [day, setDay] = useState<Date>();
  const [hour, setHour] = useState("00");
  const [minute, setMinute] = useState("00");
  const clear = () => {
    setDay(undefined);
    setHour("00");
    setMinute("00");
  };
  const input = useFormReset(clear);
  const value = day
    ? `${day.getFullYear()}-${two(day.getMonth() + 1)}-${two(day.getDate())}T${hour}:${minute}`
    : "";

  return (
    <div className="flex gap-1">
      <input ref={input} type="hidden" name={name} value={value} />
      <Popover>
        <PopoverTrigger
          render={
            <Button
              id={id}
              type="button"
              variant="outline"
              className="min-w-0 flex-1 justify-start font-normal"
            />
          }
        >
          <CalendarDays className="text-muted-foreground" aria-hidden />
          {day ? (
            <span className="truncate tabular-nums">
              {dayFormat.format(day)}, {hour}:{minute}
            </span>
          ) : (
            <span className="text-muted-foreground">{empty}</span>
          )}
        </PopoverTrigger>
        <PopoverContent align="start" className="w-auto gap-0 p-0">
          <Calendar
            mode="single"
            selected={day}
            onSelect={setDay}
            disabled={{ before: new Date() }}
          />
          <div className="flex items-center gap-2 border-t p-3">
            <TimePart
              label="Hour"
              options={hours}
              value={hour}
              onChange={setHour}
            />
            <span aria-hidden>:</span>
            <TimePart
              label="Minute"
              options={minutes}
              value={minute}
              onChange={setMinute}
            />
          </div>
        </PopoverContent>
      </Popover>
      {day ? (
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label="Remove the date"
          onClick={clear}
        >
          <X aria-hidden />
        </Button>
      ) : null}
    </div>
  );
}
