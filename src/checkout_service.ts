import { z } from "zod";
import { InfraiClient } from "./infrai_client.ts";

// The REST capability represented here is infrai.image.resize.

export const checkoutBody = z.object({
  order_id: z.string().min(1),
  image: z.union([
    z.object({ base64: z.string().min(1) }).strict(),
    z.object({ url: z.string().url() }).strict(),
    z.object({ image_id: z.string().min(1) }).strict()
  ]),
  filename: z.string().min(1),
  format: z.enum(["webp", "avif"]),
  width: z.number().int().positive()
});
export type CheckoutBody = z.infer<typeof checkoutBody>;

export function chooseReceiptState(format: CheckoutBody["format"]): "ready" | "queued" {
  return format === "webp" ? "ready" : "queued";
}

export async function convertCheckoutImage(input: unknown, client = new InfraiClient(process.env.INFRAI_API_KEY ?? "")) {
  const request = checkoutBody.parse(input);
  const bucket = "ecommerce-assets";
  const key = `orders/${request.order_id}/${request.filename}.${request.format}`;
  await client.request("POST", "/v1/storage/bucket/create", { name: bucket });
  const converted = await client.request<{ image?: string }>("POST", "/v1/image/resize", {
    image: request.image, width: request.width, height: request.width, fit: "inside", enlarge: false,
    format: request.format, store: false
  });
  const signed = await client.request<{ url: string }>("POST", `/v1/storage/object/presign/${bucket}/${key}`, {
    op: "put", expires_seconds: 900, content_type: `image/${request.format}`, idempotency_key: request.order_id
  });
  return { order_id: request.order_id, object_key: key, upload_url: signed.url, image: converted.image, fulfillment: chooseReceiptState(request.format) };
}

if (process.argv[1]?.endsWith("checkout_service.ts")) {
  const sample = { order_id: "order-1007", image: { base64: "AA==" }, filename: "shoe", format: "webp", width: 1200 };
  console.log(JSON.stringify({ request: checkoutBody.parse(sample), next: chooseReceiptState("webp") }, null, 2));
}
