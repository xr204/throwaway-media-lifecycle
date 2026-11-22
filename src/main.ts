import { mediaRequest, configureMediaRetention, issueDeliveryUrl } from "./media_lifecycle.ts";

const bucket = process.env.MEDIA_BUCKET ?? "creator-media";
const request = mediaRequest.parse({ creatorId: "creator-7", assetId: "clip-42", contentType: "video/mp4", bytes: 1024 });

await configureMediaRetention(bucket, "https://example.test/internal/media-sweep");
const delivery = await issueDeliveryUrl(bucket, request);
console.log(JSON.stringify({ asset: request.assetId, delivery }));
