// GET /api/status → which services this site provides keys for (never the keys themselves).
import { env, json, GITHUB_REPO } from "../shared/edge.ts";

export default () =>
  json(200, {
    claude: !!env("ANTHROPIC_API_KEY"),
    github: !!env("GITHUB_TOKEN"),
    deepgram: !!env("DEEPGRAM_API_KEY"),
    repo: GITHUB_REPO(),
    uploadCode: !!env("KNOWLEDGE_UPLOAD_CODE"),
  });

export const config = { path: "/api/status" };
