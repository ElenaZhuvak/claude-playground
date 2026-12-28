import request from "supertest";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { app } from "../src/app.js";

const fetchMock = vi.fn<typeof fetch>();

const kyiv = {
  results: [
    { name: "Kyiv", country: "Ukraine", latitude: 50.45466, longitude: 30.5238 },
  ],
};
const forecast = { current: { time: "2026-12-28T12:45", temperature_2m: -0.1 } };

function requestedUrl(call: number): URL {
  return new URL(String(fetchMock.mock.calls[call]?.[0]));
}

beforeEach(() => {
  vi.stubGlobal("fetch", fetchMock);
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  fetchMock.mockReset();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("GET /weather", () => {
  it("returns the current weather for a city", async () => {
    fetchMock
      .mockResolvedValueOnce(Response.json(kyiv))
      .mockResolvedValueOnce(Response.json(forecast));

    const res = await request(app).get("/weather").query({ city: "Kyiv" });

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      city: "Kyiv",
      country: "Ukraine",
      temperatureC: -0.1,
      observedAt: "2026-12-28T12:45Z",
    });
    expect(requestedUrl(0).searchParams.get("name")).toBe("Kyiv");
    expect(requestedUrl(0).searchParams.get("language")).toBe("en");
    expect(requestedUrl(1).searchParams.get("latitude")).toBe("50.45466");
    expect(requestedUrl(1).searchParams.get("longitude")).toBe("30.5238");
  });

  it("searches Cyrillic names in Ukrainian", async () => {
    fetchMock
      .mockResolvedValueOnce(Response.json(kyiv))
      .mockResolvedValueOnce(Response.json(forecast));

    const res = await request(app).get("/weather").query({ city: "Київ" });

    expect(res.status).toBe(200);
    expect(requestedUrl(0).searchParams.get("name")).toBe("Київ");
    expect(requestedUrl(0).searchParams.get("language")).toBe("uk");
  });

  it.each(["/weather", "/weather?city=", "/weather?city=%20", "/weather?city=Kyiv&city=Lviv"])(
    "returns 400 for %s",
    async (url) => {
      const res = await request(app).get(url);

      expect(res.status).toBe(400);
      expect(res.body.error).toEqual(expect.any(String));
      expect(fetchMock).not.toHaveBeenCalled();
    },
  );

  it("returns 404 when the city does not exist", async () => {
    fetchMock.mockResolvedValueOnce(Response.json({ generationtime_ms: 0.1 }));

    const res = await request(app).get("/weather").query({ city: "Qwxzzzq" });

    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: "City not found" });
  });

  it("returns 502 when the weather service is unreachable", async () => {
    fetchMock.mockRejectedValueOnce(new TypeError("fetch failed"));

    const res = await request(app).get("/weather").query({ city: "Kyiv" });

    expect(res.status).toBe(502);
    expect(res.body).toEqual({ error: "Weather service is unavailable" });
  });

  it("returns 502 when the weather service returns an error", async () => {
    fetchMock
      .mockResolvedValueOnce(Response.json(kyiv))
      .mockResolvedValueOnce(Response.json({ error: true }, { status: 500 }));

    const res = await request(app).get("/weather").query({ city: "Kyiv" });

    expect(res.status).toBe(502);
  });

  it("returns 502 when the temperature is missing", async () => {
    fetchMock
      .mockResolvedValueOnce(Response.json(kyiv))
      .mockResolvedValueOnce(Response.json({ current: {} }));

    const res = await request(app).get("/weather").query({ city: "Kyiv" });

    expect(res.status).toBe(502);
  });
});
