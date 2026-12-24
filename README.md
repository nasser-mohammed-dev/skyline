# Skyline

A weather app built with Angular: search for a city, look at the current weather and the next 7 days, and keep the cities you check often.

Weather data comes from [Open-Meteo](https://open-meteo.com/), which needs no API key.

**Live demo:** https://skyline-xi-woad.vercel.app/

City search, saved cities, the forecast page and its chart all work. The project is in active development; the roadmap lists what comes next.

## Features

### City search (`src/app/pages/home`)

- Up to 5 matching cities from the Open-Meteo geocoding API as you type.
- The query is debounced by 350 ms and starts at 2 characters.
- Loading, empty ("No city found") and error states.
- Each result shows the city name, its region and country, and its coordinates.
- Clicking a result opens the forecast page for those coordinates.

### Saved cities (`src/app/core/service/favorites.service.ts`)

- Star a city on the home page to save it. Remove it with the ✕ on its card.
- Saved in `localStorage` under `skyline.favorites`, so the list survives a reload.
- A city is identified by its coordinates rounded to 3 decimals, so the same place is not saved twice.
- The saved list and the counter in the heading are signals and update immediately.

### Forecast page (`src/app/pages/forecast`)

- Current conditions: temperature, weather description with an icon, humidity, wind speed and the city's timezone.
- The next 7 days as rows: weekday, icon, description, high and low.
- A save button that adds or removes the city.
- Loading, error and "back to search" states.

### Temperature chart (`src/app/shared/temp-chart`)

- A standalone SVG chart. No chart library.
- One line for the daily highs and one for the lows, with a dot and a value label on each point, grid lines and weekday labels.
- All the geometry is computed in a `computed()` from a single input, so the component holds no state of its own.

### Shell

- Header with the project name and the data source, a router outlet, and a footer.
- Dark theme built from CSS custom properties in `src/styles.css`.
- Server-side rendering is configured (Express plus prerender), with hydration and event replay enabled.

## Tech stack

| Area | Choice |
| --- | --- |
| Framework | Angular 21.2 (`@angular/core` ^21.2.0), generated with CLI 21.2.24 |
| Language | TypeScript ~5.9.2, `strict` and `strictTemplates` |
| HTTP | `@angular/common/http` |
| State | Angular signals (`signal`, `computed`, `effect`, `toSignal`). No state library |
| SSR | `@angular/ssr` on Express 5 |
| Tests | Vitest through the `@angular/build:unit-test` builder, with jsdom |
| Formatting | Prettier: `printWidth: 100`, single quotes, the Angular parser for HTML |

There is no UI kit, no chart library and no CSS framework.

## Getting started

You need Node.js and npm.

```bash
npm install
npm start
```

The dev server runs at http://localhost:4200 and reloads when you change a file.

### Scripts

| Command | What it does |
| --- | --- |
| `npm start` | `ng serve`, the dev server on port 4200 |
| `npm run build` | `ng build`, a production build into `dist/` |
| `npm run watch` | a development build in watch mode |
| `npm test` | `ng test`, the Vitest unit tests |
| `npm run serve:ssr:skyline` | runs the built SSR server, `node dist/skyline/server/server.mjs`, on port 4000 or `$PORT` |

The SSR script needs a build first: run `npm run build` and then `npm run serve:ssr:skyline`.

## Project structure

```
skyline/
├── angular.json                 # build, serve and test targets, SSR output mode
├── package.json                 # scripts and dependencies
├── tsconfig.json                # strict TypeScript and template settings
├── .prettierrc                  # formatting rules
├── public/
│   └── favicon.ico
└── src/
    ├── index.html               # page title, meta description, <app-root>
    ├── main.ts                  # browser bootstrap
    ├── main.server.ts           # server bootstrap
    ├── server.ts                # Express 5 server that renders the app
    ├── styles.css               # global dark theme (CSS custom properties)
    └── app/
        ├── app.ts               # root component
        ├── app.html             # header, <router-outlet>, footer
        ├── app.css
        ├── app.config.ts        # providers: HttpClient, router, hydration
        ├── app.config.server.ts # merges the server providers into the app config
        ├── app.routes.ts        # '' -> Home, 'city/:lat/:lon' -> Forecast
        ├── app.routes.server.ts # prerender mode for every route
        ├── app.spec.ts
        ├── core/
        │   ├── weather.models.ts    # City, CurrentWeather, DailyWeather, ForecastResponse, DayForecast
        │   ├── weather-codes.ts     # WMO code to label and icon, weekday name, city key
        │   └── service/
        │       ├── weather.service.ts       # Open-Meteo geocoding and forecast calls
        │       ├── weather.service.spec.ts
        │       ├── favorites.service.ts     # saved cities, persisted in localStorage
        │       └── favorites.service.spec.ts
        ├── pages/
        │   ├── home/                # search box and saved cities (ts, html, css, spec)
        │   └── forecast/            # current conditions and 7 days (ts, html, css, spec)
        └── shared/
            └── temp-chart/          # standalone SVG temperature chart (ts, html, css, spec)
```

## How it works

### Data

`WeatherService` (`src/app/core/service/weather.service.ts`) wraps two Open-Meteo endpoints and returns Observables. It keeps no state and does no caching.

- `searchCities(name)` calls `https://geocoding-api.open-meteo.com/v1/search` with `name`, `count=5` and `language=en`, then maps `results` to an array, using an empty array when nothing matches.
- `getForecast(latitude, longitude)` calls `https://api.open-meteo.com/v1/forecast` with `current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m`, `daily=weather_code,temperature_2m_max,temperature_2m_min`, `timezone=auto` and `forecast=7`.

Because `timezone=auto` is sent, the forecast is in the city's timezone rather than the visitor's.

### State

The app uses Angular signals, nothing else.

- `Home` keeps a `FormControl` for the search box. Its `valueChanges` stream is trimmed, debounced by 350 ms, then switched to the geocoding call, which is skipped below 2 characters. The stream becomes a signal through `toSignal(..., { initialValue: [] })`. `term`, `loading` and `error` are writable signals set inside the pipeline, and `showEmpty` is a `computed()` over them.
- `FavoritesService` holds `signal<SavedCity[]>`, seeded from `localStorage` at construction. It exposes `favorites` as a read-only signal and `count` as a `computed()`, and an `effect()` writes the list back to `localStorage` whenever it changes. `has()` compares the coordinate key, `toggle()` adds or removes, and `remove()` deletes by key.
- `Forecast` takes the city name and country from the query string, maps the API response into `DayForecast[]` with a `computed()`, and derives `saved` by asking `FavoritesService.has()` for the current coordinates.

### Routing

`app.routes.ts` has three entries: `''` renders `Home`, `city/:lat/:lon` renders `Forecast`, and `**` redirects to `''`. Each route sets a document title. The links on the home page point at `/city/<latitude>/<longitude>?name=<city>&country=<country>`.

### The chart

`TempChart` takes `days` as a required input and computes everything in one `computed()`: a 640 by 240 view box with padding, a vertical scale from the coldest low to the warmest high, x positions spread evenly across the days, a polyline for the highs and one for the lows, a dot and a value label per point, grid lines with their temperature, and weekday labels from `dayName()`. The template only binds those numbers, so there is no layout code in the template and no chart library.

`dayName()` builds a date at 12:00 local time and formats the short weekday name in `en-US`, which avoids the day shifting across a timezone boundary.

### SSR

`angular.json` builds with `outputMode: "server"`. `src/server.ts` serves the browser bundle from `dist/skyline/browser` and renders every other request through `AngularNodeAppEngine`, listening on port 4000 or `$PORT`. `app.config.server.ts` merges `provideServerRendering()` with `app.routes.server.ts`, which sets prerendering for `**`.

What this means in practice:

- `npm run build` writes `dist/skyline/browser` and `dist/skyline/server`. The server script only works after a build.
- `npm start` (the dev server) does not use the Express server. To try the server build, run `npm run build` and then `npm run serve:ssr:skyline`.
- Browser-only APIs have to be guarded. Favorites live in `localStorage`, which does not exist on the server: `readFromStorage()` catches the failure and starts empty, so a server-rendered page shows no saved cities and the list appears after hydration.
- `city/:lat/:lon` takes URL parameters and there is no `getPrerenderParams()` for it, so only parameter-free routes can be prerendered.
- The app has no backend of its own. Weather data comes straight from Open-Meteo.

## Data source

All weather data comes from [Open-Meteo](https://open-meteo.com/). No API key is needed.

- Geocoding API: https://geocoding-api.open-meteo.com/v1/search
- Forecast API: https://api.open-meteo.com/v1/forecast

Conditions come back as [WMO weather codes](https://open-meteo.com/en/docs). `src/app/core/weather-codes.ts` maps each code to an English label and an emoji, with an "Unknown" fallback for codes it does not list.

Open-Meteo is free for non-commercial use and asks for attribution. Check their terms before deploying this anywhere public.

## Testing

```bash
npm test
```

Vitest runs through the Angular CLI's `@angular/build:unit-test` builder. The specs are `app.spec.ts`, `home.spec.ts`, `forecast.spec.ts`, `temp-chart.spec.ts`, `weather.service.spec.ts` and `favorites.service.spec.ts`.

They are still the CLI scaffolds: each one creates the component or service and asserts it exists. Nothing yet covers the search pipeline, the favorites logic or the chart geometry. Some are already out of date with the code: `app.spec.ts` looks for the default template's "Hello, skyline" heading, which `app.html` no longer renders, and the page specs do not provide `HttpClient`, which `Home` and `Forecast` inject.

## Known issues

- **Some unit tests are out of date.** `npm test` currently reports 4 failures out of 7: `app.spec.ts` still asserts the old placeholder heading, and the `Forecast` and `TempChart` specs do not provide the router or the required `days` input. The component code itself builds and runs.
- **`app.ts` keeps an unused `title` signal.** The header in `app.html` hard-codes "Skyline" instead of reading it.
- **Saved cities can flash empty on first paint.** `FavoritesService` reads `localStorage` inside an effect, so a prerendered page shows "Saved cities (0)" before hydration fills in the stored cities.

## Roadmap

- Tests for `WeatherService` with `HttpTestingController`, for `FavoritesService` (toggle, remove, persistence) and for the chart geometry.
- A °C / °F toggle. The API is called in Celsius and km/h today.
- A forecast URL that reads well on its own: the city name comes from the query string, so a bare `/city/<lat>/<lon>` link has no name to show.
- "Use my location" through the browser geolocation API.
- Deployment. The SSR output needs a Node host or an adapter for whichever platform you pick.
