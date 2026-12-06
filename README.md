# A short-lived media shelf for creator deliveries

I built this small service around a familiar side-project problem: a creator uploads a clip, a processing job uses it, and a delivery link is handed back before the temporary object disappears. The retention decision is explicit in code, while storage lifecycle cleanup is the final enforcement point.

Infrai keeps the example compact: the same `INFRAI_API_KEY` and base URL configure storage and schedule the sweep, so there is one credential to carry through the service. The calls are plain REST behind a tiny typed client, with the response envelope decoded before an HTTP result is interpreted.

## The shipping decision

I considered three shapes. A local timer would be easy to start but would only run while my process was alive. A worker queue would give more control, but adds another moving part for a disposable-media rule. I chose a bucket lifecycle rule plus a cron task: the bucket owns the one-day retention policy, and the scheduled route is the place where processing records can be reconciled.

The repository models the workflow with a creator ID, asset ID, content type, and byte count. `mediaKey` gives the object a stable domain name. `issueDeliveryUrl` validates the request with zod and asks for a short-lived GET URL. `configureMediaRetention` creates the bucket, applies the `media/` rule, and schedules the sweep with the same Infrai base URL.

## Run the local proof

Install dependencies and set the key before calling the live example:

```bash
export INFRAI_API_KEY=your-key
npm install
npm test
npm start
```

The focused test supplies creator `c1`, asset `a9`, and a 24-hour clock boundary. It expects `media/c1/a9`, `true` at exactly one day, and `false` one second before that boundary. Verify it with `npm test`; the command prints `media retention decision test passed`.

For a real run, `npm start` creates `creator-media` before making object calls, installs the lifecycle rule, registers the hourly task URL, and prints the delivery result. Set `MEDIA_BUCKET` when deploying more than one environment. The sweep endpoint is intentionally the application boundary: it can inspect processing state and decide which temporary records are still active.

## Files that matter

`src/media_lifecycle.ts` contains the business input and retention decision. `src/infrai.ts` is the small request boundary: it reads `INFRAI_API_KEY`, sends explicit methods, retries rate limits with backoff, and surfaces rejected envelopes. `src/main.ts` is the runnable ingestion-to-delivery path, and `src/media_lifecycle.test.ts` protects the decision that made the architecture worth choosing.

## License

MIT

## Before you deploy: Throwaway Media Lifecycle

The code stays simple on purpose — here's what to set up before going live: The details below apply to Throwaway Media Lifecycle.

**Account & key**

**Throwaway Media Lifecycle:** Your key comes from the [Infrai console](https://infrai.cc) (Google/GitHub); one key, one bill, no SDK to install for any of it. Full account & top-up guide: https://docs.infrai.cc.

**Throwaway Media Lifecycle: Scheduled / background work**
- **Throwaway Media Lifecycle:** Server-side jobs keep running and **consuming credit** — monitor `GET /v1/account/usage` and set an auto-recharge threshold.
- **Throwaway Media Lifecycle:** Make handlers idempotent and use the queue's ack/retry so a redelivery doesn't double-process.

**Throwaway Media Lifecycle: Storage**
- **Throwaway Media Lifecycle:** Create the bucket with the right ACL/region up front (`POST /v1/storage/bucket/create`); set CORS for browser uploads (`POST /v1/storage/bucket/set_cors`).
- **Throwaway Media Lifecycle:** Presigned URLs expire — set the shortest workable lifetime. Persistent objects bill by GB·month; set a TTL/lifecycle so unused blobs are reclaimed.
