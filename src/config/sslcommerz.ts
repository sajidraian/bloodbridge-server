import SSLCommerzPayment from "sslcommerz-lts";

/**
 * Create the gateway lazily so the API can still boot when payment credentials
 * have not been configured yet. Checkout/callback routes return a clear error
 * instead of crashing the entire server during module import.
 */
export const getSslCommerz = (): SSLCommerzPayment => {
  const storeId = process.env.SSLCOMMERZ_STORE_ID?.trim();
  const storePassword = process.env.SSLCOMMERZ_STORE_PASSWORD?.trim();

  if (!storeId || !storePassword) {
    throw new Error("SSLCommerz is not configured. Set SSLCOMMERZ_STORE_ID and SSLCOMMERZ_STORE_PASSWORD.");
  }

  return new SSLCommerzPayment(
    storeId,
    storePassword,
    process.env.SSLCOMMERZ_IS_LIVE === "true"
  );
};
