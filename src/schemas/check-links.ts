import { z } from "zod";

/** Maximum number of links accepted per deep-check request. */
export const MAX_LINKS_PER_CHECK = 25;

/**
 * Schema for the `/api/check-links` request body: a small batch of absolute
 * http(s) URLs (the client is expected to send `links.sampledLinks` from a
 * prior `/api/analyze` response).
 */
export const checkLinksRequestSchema = z.object({
  links: z
    .array(
      z
        .string()
        .url("Cada link deve ser uma URL válida.")
        .refine((value) => value.startsWith("http://") || value.startsWith("https://"), {
          message: "Apenas links http:// ou https:// podem ser verificados.",
        }),
    )
    .min(1, "Informe ao menos um link.")
    .max(MAX_LINKS_PER_CHECK, `No máximo ${MAX_LINKS_PER_CHECK} links por verificação.`),
});

export type CheckLinksRequest = z.infer<typeof checkLinksRequestSchema>;
