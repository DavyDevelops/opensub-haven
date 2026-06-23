/** BullMQ custom job IDs cannot contain ':' */
export function toJobId(...parts: (string | number)[]): string {
  return parts.join("-");
}
