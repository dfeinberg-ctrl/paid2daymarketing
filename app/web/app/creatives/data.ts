import type { CreativeRow, EngineVerdict } from "@/lib/queries/creatives";

export type Kind = "video" | "image";

const STILL = new Set(["static_image", "carousel", "asset_group"]);
export const kindOf = (c: CreativeRow): Kind =>
  STILL.has(c.tags.find((t) => t.group === "format")?.tag ?? "") ? "image" : "video";

export const KIND_LABEL: Record<Kind, string> = { video: "Video", image: "Image or asset group" };

export const VERDICT_CLASS: Record<EngineVerdict, string> = {
  Scale: "badge b-good",
  Keep: "badge b-grey",
  Stop: "badge b-bad",
  Barred: "badge b-bad",
  "Not enough data": "badge b-warn",
};

export const VERDICT_HELP: Record<EngineVerdict, string> = {
  Scale: "Its whole cost-per-funded range beats the channel",
  Keep: "Range overlaps the channel average",
  Stop: "Its whole cost-per-funded range is worse than the channel",
  Barred: "Its borrowers show more arrears or hardship than the channel: never a winner (rule 6)",
  "Not enough data": "Fewer than 30 funded (tags: or fewer than 2 creatives)",
};

export const FILTERS = [
  ["all", "All"],
  ["video", "Video"],
  ["image", "Images and asset groups"],
  ["rev", "Needs tag review"],
] as const;
export type Filter = (typeof FILTERS)[number][0];
