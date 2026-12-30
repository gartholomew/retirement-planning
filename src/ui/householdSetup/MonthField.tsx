import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import { DatePicker } from "@mui/x-date-pickers/DatePicker";
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import dayjs from "dayjs";
import type { YearMonth } from "@/engine";

/** A month and year, typed or picked. The one place the UI converts to and from Day.js. */
export function MonthField({
  label,
  value,
  onChange,
  refusalText,
}: {
  label: string;
  /** null while blank or partly typed. */
  value: YearMonth | null;
  onChange: (value: YearMonth | null) => void;
  refusalText: string | undefined;
}) {
  return (
    <LocalizationProvider dateAdapter={AdapterDayjs}>
      <DatePicker
        label={label}
        views={["year", "month"]}
        openTo="year"
        format="MMMM YYYY"
        value={value && dayjs(new Date(value.year, value.month - 1))}
        onChange={(date) => {
          onChange(
            date?.isValid()
              ? { year: date.year(), month: date.month() + 1 }
              : null,
          );
        }}
        slotProps={{
          textField: {
            error: refusalText !== undefined,
            helperText: refusalText,
          },
        }}
      />
    </LocalizationProvider>
  );
}
