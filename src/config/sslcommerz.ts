import dotenv from "dotenv";
import SSLCommerzPayment from "sslcommerz-lts";

dotenv.config();

const storeId = process.env.SSLCOMMERZ_STORE_ID;
const storePassword = process.env.SSLCOMMERZ_STORE_PASSWORD;

if (!storeId || !storePassword) {
throw new Error("SSLCommerz credentials are missing from .env");
}

const isLive = process.env.SSLCOMMERZ_IS_LIVE === "true";

const sslcommerz = new SSLCommerzPayment(
storeId,
storePassword,
isLive
);

export default sslcommerz;