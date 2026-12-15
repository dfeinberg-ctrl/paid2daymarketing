import { creativeLibrary } from "@/lib/queries/creatives";
import { Creatives } from "./Creatives";

export const dynamic = "force-dynamic";

export default async function CreativesPage() {
  const { creatives, tags } = await creativeLibrary();
  return <Creatives creatives={creatives} tags={tags} />;
}
