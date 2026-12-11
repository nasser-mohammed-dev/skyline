import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { catchError, debounceTime, distinctUntilChanged, map, of, startWith, switchMap, tap } from 'rxjs';

import { FavoritesService } from '../../core/service/favorites.service';
import { WeatherService } from '../../core/service/weather.service';
import { cityKey, describeWeather } from '../../core/weather-codes';
import { City } from './../../core/weather.models';



@Component({
  standalone: true,
  selector: 'app-home',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './home.html',
  styleUrl: './home.css',
})
export class Home {
  private readonly weather = inject(WeatherService);
  protected readonly favorites = inject(FavoritesService);

  protected readonly searchControl = new FormControl('', { nonNullable: true });
  protected readonly term = signal('');
  protected readonly loading = signal(false);
  protected readonly error = signal<string | null>(null);

  protected readonly results = toSignal(
    this.searchControl.valueChanges.pipe(
      startWith(''),
      map((value) => value.trim()),
      debounceTime(350),
      tap((term) => {
        this.term.set(term);
        this.error.set(null);
        this.loading.set(term.length >= 2);
      }),
      switchMap((term) => {
        if (term.length < 2) {
          return of<City[]>([]);
        }
        return this.weather.searchCities(term).pipe(
          catchError(() => {
            this.error.set('Search failed. Check your connection and try again.');
            return of<City[]>([]);
          }),
        );
      }),
      tap(() => this.loading.set(false)),
    ),
    { initialValue: [] as City[] },
  )

  protected readonly showEmpty = computed(
    () =>
      this.term().length >= 2 &&
      !this.loading() &&
      this.error() === null &&
      this.results().length === 0,
  );

  protected readonly describe = describeWeather;
  protected readonly key = cityKey;

  protected toggleFavorite(city: City): void {
    this.favorites.toggle(city);
  }

}
