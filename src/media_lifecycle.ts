import { z } from "zod";
import { infrai } from "./infrai.ts";

export const mediaRequest = z.object({
  creatorId: z.string().min(1),
  assetId: z.string().min(1),
  contentType: z.string().min(1),
  bytes: z.number().int().positive(),
});
export type MediaRequest = z.infer<typeof mediaRequest>;

export function mediaKey(input: MediaRequest): string {
  return `media/${input.creatorId}/${input.assetId}`;
}

export function shouldExpire(createdAt: Date, now: Date, ttlHours = 24): boolean {
  return now.getTime() - createdAt.getTime() >= ttlHours * 60 * 60 * 1000;
}

export async function configureMediaRetention(bucket: string, sweepUrl: string): Promise<void> {
  await infrai.storage.bucket.create({ name: bucket });
  await infrai.storage.bucket.set_lifecycle(bucket, {
    rules: [{ prefix: "media/", expire_days: 1 }],
  });
  await infrai.cron.create({ cron_expr: "0 * * * *", task: sweepUrl });
}

export async function issueDeliveryUrl(bucket: string, input: MediaRequest): Promise<unknown> {
  const parsed = mediaRequest.parse(input);
  return infrai.storage.object.presign(bucket, mediaKey(parsed), {
    op: "get",
    expires_seconds: 900,
    response_disposition: "inline",
    idempotency_key: `delivery-${parsed.assetId}`,
  });
}
