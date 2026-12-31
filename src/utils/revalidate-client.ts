type RevalidatePayload = {
  tags?: string[];
  paths?: string[];
};

const getClientUrl = () => {
  if (process.env.CLIENT_URL) return process.env.CLIENT_URL.replace(/\/$/, "");
  const fallback =
    process.env.NODE_ENV === "production"
      ? process.env.PROD_APP_ORIGIN
      : process.env.APP_ORIGIN;
  return fallback?.replace(/\/$/, "");
};

/**
 * Fires a non-blocking on-demand revalidation request to the Next.js storefront.
 * Errors are logged and swallowed so cache invalidation never fails an API mutation.
 */
export const revalidateClient = (payload: RevalidatePayload) => {
  const clientUrl = getClientUrl();
  if (!clientUrl) return;

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };

  if (process.env.REVALIDATE_SECRET) {
    headers["x-revalidate-secret"] = process.env.REVALIDATE_SECRET;
  }

  void fetch(`${clientUrl}/api/revalidate`, {
    method: "POST",
    headers,
    body: JSON.stringify(payload),
  }).catch((error) => {
    console.warn("Failed to revalidate client cache:", error);
  });
};
