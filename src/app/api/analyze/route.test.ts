import { describe, expect, it, vi } from "vitest";
import type { NextRequest } from "next/server";
import { MAX_FILE_SIZE } from "@/lib/file-validation";
import { POST } from "./route";

vi.mock("@/lib/auth-server", () => ({
  getSessionUser: vi.fn(async () => null),
  countMonthlyAnalyses: vi.fn(),
  extractAnalysisMeta: vi.fn(),
  PLAN_LIMITS: {},
  PLAN_NAMES: {},
  saveAnalysis: vi.fn(),
}));
vi.mock("@/lib/extract-text", () => ({
  extractTextFromBuffer: vi.fn(),
  MAX_TEXT_CHARS: 250000,
}));
vi.mock("@/lib/gemini", () => ({
  analyzeDocument: vi.fn(),
  GeminiError: class extends Error {},
}));
vi.mock("@/lib/sentry", () => ({ captureError: vi.fn() }));
vi.mock("@/lib/rate-limit", () => ({
  clientIp: () => "test-client",
  rateLimit: vi.fn(),
  RateLimitError: class extends Error {},
}));

describe("upload preflight", () => {
  it("rejects an oversized upload without reading another buffer", async () => {
    const file = new File(["%PDF-"], "document.pdf", { type: "application/pdf" });
    Object.defineProperty(file, "size", { value: MAX_FILE_SIZE + 1 });
    const read = vi.spyOn(file, "arrayBuffer");
    const req = {
      cookies: { get: () => undefined },
      formData: async () => ({ get: (key: string) => key === "file" ? file : null }),
    } as unknown as NextRequest;
    const response = await POST(req);
    expect(response.status).toBe(400);
    expect(read).not.toHaveBeenCalled();
  });
});
