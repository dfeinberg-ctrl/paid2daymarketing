import { MEDIA_ALLOWANCE } from "./config";

export type Status = "Within" | "Up to 25% over" | "Over";

/** Cost per funded against the media allowance, as on the Money view. */
export function cpfStatus(cpf: number | null): Status | null {
  if (cpf === null) return null;
  if (cpf <= MEDIA_ALLOWANCE) return "Within";
  if (cpf <= MEDIA_ALLOWANCE * 1.25) return "Up to 25% over";
  return "Over";
}
