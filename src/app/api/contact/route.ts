import { website } from "@/lib/concierge/website";
export const POST = (req: Request) => website(req, "contact");
