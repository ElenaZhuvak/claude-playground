# Weather API

A small Express API that returns the current temperature in a city.
Data comes from [Open-Meteo](https://open-meteo.com/). No API key is needed.

## Commands

Requires Node.js 22.12 or later. Run these in `weather-api/`:

```sh
npm install
npm run dev     # start with reload on changes
npm run build   # compile to dist/
npm start       # run the compiled server
npm test        # run tests (no network needed)
```

The server uses port 3000. Set `PORT` to change it: `PORT=4000 npm start`.

## Usage

```sh
curl 'http://localhost:3000/weather?city=Kyiv'
```

```json
{
  "city": "Kyiv",
  "country": "Ukraine",
  "temperatureC": -0.1,
  "observedAt": "2026-12-28T12:45Z"
}
```

`observedAt` is in UTC. If several cities share a name, the first search result is used.
For Cyrillic names, `city` and `country` are returned in Ukrainian.

Errors look like `{ "error": "City not found" }`:

- `400`: `city` is missing, empty, or given more than once
- `404`: the city was not found
- `502`: Open-Meteo is unavailable or returned unexpected data
