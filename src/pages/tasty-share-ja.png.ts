import { readFileSync } from "node:fs";
import { resolve } from "node:path";

/** The Japanese share image, read from its design source in vendor/share. */
export const GET = () =>
  new Response(readFileSync(resolve(process.cwd(), "vendor/share/tasty-share-ja.png")), {
    headers: { "Content-Type": "image/png" },
  });
