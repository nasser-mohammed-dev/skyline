import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { map, Observable } from 'rxjs';

import { City, ForecastResponse, GeocodingResponse } from './../weather.models';

const GEOCODING_URL = 'https://geocoding-api.open-meteo.com/v1/search';
const FORECAST_URL =  'https://api.open-meteo.com/v1/forecast';

@Injectable({
  providedIn: 'root',
})
export class WeatherService {
  private readonly http = inject(HttpClient);

  searchCities(name: string): Observable<City[]> {
    const params = new HttpParams()
      .set('name', name)
      .set('count', 5)
      .set('language', 'en')
      .set('format', 'json');

    return this.http
      .get<GeocodingResponse>(GEOCODING_URL, { params })
      .pipe(map((response) => response.results ?? []));
  }

  getForecast(latitude: number, longitude: number,): Observable<ForecastResponse> {
    const params = new HttpParams()
      .set('latitude', latitude)
      .set('longitude', longitude)
      .set('current', 'temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m')
      .set('daily', 'weather_code,temperature_2m_max,temperature_2m_min')
      .set('timezone', 'auto')
      .set('forecast_days', 7)

    return this.http.get<ForecastResponse>(FORECAST_URL, { params })
  }
}
