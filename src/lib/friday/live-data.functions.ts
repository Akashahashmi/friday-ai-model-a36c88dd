import { createServerFn } from "@tanstack/react-start";
import { liveDataRequestSchema } from "./live-data";
import { getLiveData } from "./live-data.server";

export const fetchLiveData = createServerFn({ method: "POST" })
  .inputValidator((input) => liveDataRequestSchema.parse(input))
  .handler(async ({ data }) => getLiveData(data));