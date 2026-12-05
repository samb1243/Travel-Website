"use client";

import { Suspense, use } from "react";
import { describeWeather, rainyShareText, summariseForecast, temp, WEATHER_CREDIT, type StopWeather } from "@/lib/weather";
import { cn } from "@/lib/utils";
import { tempUnit } from "@/lib/display";
import { useDisplayPrefs } from "@/components/display-prefs";

/** Weather per stop id, still loading: pages pass the promise down so they never wait for it */
export type WeatherPromise = Promise<Record<string, StopWeather>>;

/** Overview stop card: "⛅ 14°–22° forecast · 2 rainy days" or "Usually 14°–22°, rain on about 3 in 10 days" */
export function StopWeatherLine({ weather, stopId, className }: { weather: WeatherPromise | null; stopId: string; className?: string }) {
  if (!weather) return null;
  return (
    <Suspense fallback={null}>
      <StopWeatherInner weather={weather} stopId={stopId} className={className} />
    </Suspense>
  );
}

function StopWeatherInner({ weather, stopId, className }: { weather: WeatherPromise; stopId: string; className?: string }) {
  const prefs = useDisplayPrefs();
  const unit = tempUnit(prefs);
  const w = use(weather)[stopId];
  if (!w) return null;
  const f = summariseForecast(w.forecast);
  if (f) {
    const sky = describeWeather(f.code);
    return (
      <p className={cn("text-sm", className)}>
        <span aria-hidden>{sky.emoji}</span> {temp(f.min, prefs)}–{temp(f.max, prefs)}{unit} {sky.label.toLowerCase()}
        <span className="text-muted-foreground">
          {" "}
          · forecast{f.rainyDays ? `, ${f.rainyDays === 1 ? "1 rainy day" : `${f.rainyDays} rainy days`}` : ""}
        </span>
      </p>
    );
  }
  if (w.typical) {
    const sky = describeWeather(w.typical.code);
    return (
      <p className={cn("text-sm", className)}>
        <span aria-hidden>{sky.emoji}</span> Usually {temp(w.typical.min, prefs)}–{temp(w.typical.max, prefs)}{unit}
        <span className="text-muted-foreground">, {rainyShareText(w.typical.rainyShare)}</span>
      </p>
    );
  }
  return null;
}

/** Itinerary day: that day's forecast, or what it's usually like then */
export function DayWeatherLine({ weather, stopId, date }: { weather: WeatherPromise | null; stopId: string | null; date: string }) {
  if (!weather || !stopId) return null;
  return (
    <Suspense fallback={null}>
      <DayWeatherInner weather={weather} stopId={stopId} date={date} />
    </Suspense>
  );
}

function DayWeatherInner({ weather, stopId, date }: { weather: WeatherPromise; stopId: string; date: string }) {
  const prefs = useDisplayPrefs();
  const unit = tempUnit(prefs);
  const w = use(weather)[stopId];
  const day = w?.forecast.find((d) => d.date === date);
  if (day) {
    const sky = describeWeather(day.code);
    return (
      <p className="text-sm">
        <span aria-hidden>{sky.emoji}</span> {sky.label}, {temp(day.max, prefs)} / {temp(day.min, prefs)}{unit}
        {day.rainChance !== null && day.rainChance >= 20 ? <span className="text-muted-foreground"> · {day.rainChance}% chance of rain</span> : null}
      </p>
    );
  }
  if (w?.typical) {
    return (
      <p className="text-sm text-muted-foreground">
        <span aria-hidden>{describeWeather(w.typical.code).emoji}</span> Usually {temp(w.typical.max, prefs)} / {temp(w.typical.min, prefs)}{unit} this time of year
      </p>
    );
  }
  return null;
}

/** The credit Open-Meteo's licence asks for, shown once weather is on the page */
export function WeatherCredit({ weather }: { weather: WeatherPromise | null }) {
  if (!weather) return null;
  return (
    <Suspense fallback={null}>
      <WeatherCreditInner weather={weather} />
    </Suspense>
  );
}

function WeatherCreditInner({ weather }: { weather: WeatherPromise }) {
  if (!Object.keys(use(weather)).length) return null;
  return (
    <p className="text-xs text-muted-foreground">
      <a href={WEATHER_CREDIT.href} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">
        {WEATHER_CREDIT.label}
      </a>
      . Forecasts cover the next 16 days; further ahead it&apos;s the last three years on the same dates.
    </p>
  );
}
