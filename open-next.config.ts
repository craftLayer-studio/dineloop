import { defineCloudflareConfig } from "@opennextjs/cloudflare";

// No R2/D1 incremental cache: every page reads live restaurant data and is rendered per request.
export default defineCloudflareConfig({});
