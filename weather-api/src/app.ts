import express from "express";
import { getWeather, UpstreamError } from "./weather.js";

export const app = express();

app.get("/weather", async (req, res) => {
  const { city } = req.query;
  if (typeof city !== "string" || city.trim() === "") {
    res
      .status(400)
      .json({ error: "Query parameter 'city' is required and must be a single value" });
    return;
  }

  try {
    const weather = await getWeather(city.trim());
    if (!weather) {
      res.status(404).json({ error: "City not found" });
      return;
    }
    res.json(weather);
  } catch (error) {
    if (!(error instanceof UpstreamError)) {
      throw error;
    }
    console.error(error);
    res.status(502).json({ error: "Weather service is unavailable" });
  }
});
