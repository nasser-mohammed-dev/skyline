import { Injectable, computed, effect, signal } from '@angular/core';
import { cityKey } from '../weather-codes';

export interface SavedCity {
  key: string;
  name: string;
  country: string;
  latitude: number;
  longitude: number;
}

const STORAGE_KEY = 'skyline.favorites';

@Injectable({
  providedIn: 'root',
})
export class FavoritesService {
  private readonly cities = signal<SavedCity[]>(readFromStorage());

  readonly favorites = this.cities.asReadonly();
  readonly count = computed(() => this.cities().length);

  constructor() {
    effect(() => {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.cities()));
    });
  }

  has(city: {latitude: number; longitude: number;}) : boolean {
    const key = cityKey(city);
    return this.cities().some((saved) => saved.key === key);
  }

  toggle(city: {
    name: string; country: string;
    latitude: number; longitude: number;
  }): void {
    const key = cityKey(city);
    if (this.cities().some((saved) => saved.key === key)) {
      this.remove(key);
      return;
    }
    this.cities.update((list) => [
      ...list,
      {
        key,
        name: city.name,
        country: city.country,
        latitude: city.latitude,
        longitude: city.longitude
      },
    ]);
  }

  remove(key: string): void {
    this.cities.update((list) => list.filter((saved) => saved.key !== key));
  }

}


function readFromStorage(): SavedCity[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? (parsed as SavedCity[]) : [];
  } catch {
    return []
  }
}

