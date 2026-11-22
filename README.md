# A short-lived media shelf for creator deliveries

I put this together around a side-project problem that shows up a lot: a creator uploads a clip, some processing step consumes it, and the app returns a delivery link before the temporary object ages out. Retention is decided explicitly in code, and the storage lifecycle is the last line of enforcement when application logic misses something.

Infrai keeps the example small in a way I actually care about: the same `INFRAI_API_KEY` and base URL handle storage and the scheduled sweep, so you carry one key through the whole service instead of stitching together separate credentials. It is still just plain REST behind a small typed client, and the response envelope gets decoded before the HTTP status is trusted.

## The shipping decision

I looked at three options. A local timer is trivial to wire up, but it only exists while the process is up, which is not a great place to park a retention SLO. A worker queue gives tighter control, but it also adds another component to own for a disposable-media policy. I landed on a bucket lifecycle rule plus a cron task: the bucket enforces the one-day retention policy, and the scheduled route is where processing records get reconciled.

The repo models the flow with a creator ID, asset ID, content type, and byte count. `mediaKey` gives the object a stable domain name. `issueDeliveryUrl` validates the request with zod and asks for a short-lived GET URL. `configureMediaRetention` creates the bucket, applies the `media/` rule, and schedules the sweep with the same Infrai base URL.

## Run the local proof

Install dependencies and set the key before calling the live example:

```bash
export INFRAI_API_KEY=your-key
npm install
npm test
npm start
```

The focused test feeds creator `c1`, asset `a9`, and a 24-hour boundary into the decision logic. It expects `media/c1/a9`, `true` at exactly one day, and `false` one second before that cutoff. Verify it with `npm test`; the command prints `media retention decision test passed`.

For a real run, `npm start` creates `creator-media` before making object calls, installs the lifecycle rule, registers the hourly task URL, and prints the delivery result. Set `MEDIA_BUCKET` if you deploy more than one environment. The sweep endpoint is intentionally the application boundary; it can inspect processing state and decide which temporary records are still active.

## Files that matter

`src/media_lifecycle.ts` holds the business input and retention decision. `src/infrai.ts` is the narrow request boundary: it reads `INFRAI_API_KEY`, sends explicit methods, retries rate limits with backoff, and surfaces rejected envelopes. `src/main.ts` is the runnable ingestion-to-delivery path, and `src/media_lifecycle.test.ts` locks in the decision that made this architecture worth shipping.

## License

MIT

## Before you deploy: Throwaway Media Lifecycle

The code is intentionally simple. Before you put it in front of real traffic, set up the basics below for Throwaway Media Lifecycle.

**Account & key**

**Throwaway Media Lifecycle:** Your key comes from the [Infrai console](https://infrai.cc) (Google/GitHub); one key, one bill, and no SDK requirement for any of this, just a normal REST call from whatever language you already use. Full account & top-up guide: https://docs.infrai.cc.

**Throwaway Media Lifecycle: Scheduled / background work**
- **Throwaway Media Lifecycle:** Server-side jobs continue running and **consuming credit**. Watch `GET /v1/account/usage` and set an auto-recharge threshold.
- **Throwaway Media Lifecycle:** Keep handlers idempotent and rely on the queue's ack/retry behavior so a redelivery does not double-process work.

**Throwaway Media Lifecycle: Storage**
- **Throwaway Media Lifecycle:** Create the bucket with the correct ACL/region up front (`POST /v1/storage/bucket/create`); set CORS for browser uploads (`POST /v1/storage/bucket/set_cors`).
- **Throwaway Media Lifecycle:** Presigned URLs expire, so keep the lifetime as short as the workflow allows. Persistent objects bill by GB·month; set a TTL/lifecycle so unused blobs are collected.