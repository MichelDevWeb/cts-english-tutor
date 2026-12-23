/** Date and time for Vietnamese teachers and students (Vietnam time). */
export function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
    dateStyle: "short",
    timeStyle: "short",
  });
}

/** `<input type="datetime-local">` value (Vietnam time) to an ISO date-time with offset. */
export function vietnamLocalToIso(value: string): string {
  return `${value.length === 16 ? `${value}:00` : value}+07:00`;
}
