import { Component, computed, inject, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { map, of, tap, catchError, switchMap } from 'rxjs';

import { DayForecast } from './../../core/weather.models';
import { dayName, describeWeather } from '../../core/weather-codes';

import { WeatherService } from '../../core/service/weather.service';
import { FavoritesService } from '../../core/service/favorites.service';
import { TempChart } from '../../shared/temp-chart/temp-chart';


@Component({
  standalone: true,
  selector: 'app-forecast',
  imports: [RouterLink, DecimalPipe, TempChart],
  templateUrl: './forecast.html',
  styleUrl: './forecast.css',
})
export class Forecast {
    private readonly route = inject(ActivatedRoute);
  private readonly weather = inject(WeatherService);
  protected readonly favorites = inject(FavoritesService);

  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);

  protected readonly cityName = toSignal(
    this.route.queryParamMap.pipe(map((params) => params.get('name') ?? 'Selected city')),
    { initialValue: 'Selected city' },
  );

  protected readonly country = toSignal(
    this.route.queryParamMap.pipe(map((params) => params.get('country') ?? '')),
    { initialValue: '' },
  );

  protected readonly coords = toSignal(
    this.route.paramMap.pipe(
      map((params) => ({
        latitude: Number(params.get('lat')),
        longitude: Number(params.get('lon')),
      })),
    ),
    { initialValue: { latitude: Number.NaN, longitude: Number.NaN, } },
  );

  protected readonly forecast = toSignal(
    this.route.paramMap.pipe(
      tap(() => {
        this.loading.set(true);
        this.error.set(null);
      }),
      switchMap((params) => {
        const rawLat = params.get('lat');
        const rawLon = params.get('lon');

        if (rawLat === null || rawLon === null) {
          this.error.set('That link has no valid location.');
          this.loading.set(false);
          return of(null);
        }

        const latitude = Number(rawLat);
        const longitude = Number(rawLon);

        if (Number.isNaN(latitude) || Number.isNaN(longitude)) {
          this.error.set('That link has no valid location.');
          this.loading.set(false);
          return of(null);
        }

        return this.weather.getForecast(latitude, longitude).pipe(
          catchError(() => {
            this.error.set('Could not load the forecast. Check your connection and try again.');
            return of(null);
          }),
          tap(() => this.loading.set(false)),
        );
      }),
    ),
    { initialValue: null },
  );

  protected readonly days = computed<DayForecast[]>(() => {
    const data = this.forecast();
    if (!data) {
      return [];
    }

    return data.daily.time.map((date, index) => ({
      date,
      code: data.daily.weather_code[index],
      max: data.daily.temperature_2m_max[index],
      min: data.daily.temperature_2m_min[index],
    }));
  });

  protected readonly describe = describeWeather;
  protected readonly dayName = dayName;

  protected readonly saved = computed(() => {
    const coords = this.coords();
    if (Number.isNaN(coords.latitude) || Number.isNaN(coords.longitude)) {
      return false;
    }
    return this.favorites.has(coords);
  });

  protected toggleFavorite(): void {
    const coords = this.coords();
    if (Number.isNaN(coords.latitude) || Number.isNaN(coords.longitude)) {
      return;
    }
    this.favorites.toggle({
      name: this.cityName(),
      country: this.country(),
      latitude: coords.latitude,
      longitude: coords.longitude,
    });
  }

}
