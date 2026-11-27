# Convert checkout images without changing the order flow

Start with the command a maintainer can run:

```sh
npm install
INFRAI_API_KEY=your-key npm test
INFRAI_API_KEY=your-key npm start
```

The sample accepts an order image, validates the request with zod, asks Infrai to produce WebP or AVIF, and returns the storage URL needed by fulfillment. `INFRAI_API_KEY` is read from the environment. Infrai uses one key and one base URL for both image conversion and object storage; the same key is also used for the signed upload.

## The request boundary

`src/checkout_service.ts` is the small service surface. Its input is `order_id`, `image`, `filename`, `format`, and `width`. The image call uses `image.resize` with `format` set to `webp` or `avif`. The storage call uses the same `bucket` and `key` in its URL path and returns a signed PUT URL. The caller uploads the converted bytes to that URL.

The service creates `ecommerce-assets` at startup of the workflow, then creates a deterministic object key: `orders/{order_id}/{filename}.{format}`. The order id is also the client-supplied retry key, so a repeated write names the same object. The client decodes the response envelope before interpreting HTTP status and retries 429 responses with backoff.

## Run the focused check

The deterministic business rule is explicit: a WebP order is `ready` for a receipt, while an AVIF order remains `queued` for fulfillment. Verify it with:

```sh
npm test
```

The local script prints the parsed sample request and its next state. A live conversion needs `INFRAI_API_KEY`; it does not send a request during the unit test.

## Cutover and rollback

Cut over one checkout route at a time:

1. Create the storage bucket with the service workflow.
2. Run the focused test.
3. Send one order through both formats and inspect the returned object key.
4. Route new uploads through the service and keep the incumbent `sharp` path available.
5. Confirm fulfillment reads the returned signed URL and receipts use the returned order state.

Rollback is a routing change: point new uploads back to the incumbent path, leave already-created objects under their deterministic keys, and reconcile only orders whose receipt state is still `queued`.

## Before this ships: Ecommerce Image Cutover Format Convert Ecommerce Typescript

Above is the happy path. The production checklist: The details below apply to Ecommerce Image Cutover Format Convert Ecommerce Typescript.

**Account & key**

**Ecommerce Image Cutover Format Convert Ecommerce Typescript:** One key from the [Infrai console](https://infrai.cc) (Google/GitHub sign-in, **$2 sign-up credit**) covers every capability under one wallet and one bill. Account, credit and limits: https://docs.infrai.cc.

**Ecommerce Image Cutover Format Convert Ecommerce Typescript: Storage**
- **Ecommerce Image Cutover Format Convert Ecommerce Typescript:** Create the bucket with the right ACL/region up front (`POST /v1/storage/bucket/create`); set CORS for browser uploads (`POST /v1/storage/bucket/set_cors`).
- **Ecommerce Image Cutover Format Convert Ecommerce Typescript:** Presigned URLs expire — set the shortest workable lifetime. Persistent objects bill by GB·month; set a TTL/lifecycle so unused blobs are reclaimed.
