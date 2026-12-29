import "server-only";

const httpsOnly = (value: string | undefined) => (value?.trim().startsWith("https://") ? value.trim() : null);

/**
 * Private links for paid students. They live in environment variables, never in the
 * code, because the repository is public. Only call this for a student who has paid.
 */
export const classLinks = () => ({
  join: httpsOnly(process.env.CLASS_URL),
  whatsappGroup: httpsOnly(process.env.WHATSAPP_GROUP_URL),
});
