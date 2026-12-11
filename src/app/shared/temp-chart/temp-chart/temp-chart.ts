import { Component, computed, input } from '@angular/core';

import { DayForecast } from './../../../core/weather.models';
import { dayName } from '../../../core/weather-codes';

interface Point {
  x: number;
  y: number;
  value: number;
}

const round = (value: number) => Math.round(value * 10) / 10;


@Component({
  selector: 'app-temp-chart',
  imports: [],
  templateUrl: './temp-chart.html',
  styleUrl: './temp-chart.css',
})
export class TempChart {
  readonly days = input.required<DayForecast[]>();

  protected readonly geomerty = computed(() => {
    const days = this.days();
    if (days.length === 0) {
      return null;
    }

    const width = 640;
    const height = 240;
    const padX = 44;
    const padTop = 34;
    const padBottom = 36;

    const max = Math.max(...days.map((day) => day.max));
    const min = Math.min(...days.map((day) => day.min));

    const span = Math.max(max - min, 1);

    const x = (index: number) =>
      padX + (index * (width - padX * 2)) / Math.max(days.length -1, 1);

    const y = (temp: number) =>
      padTop + ((max - temp) * (height - padTop - padBottom)) / span;

    const high: Point[] = days.map((day, index) => ({
      x: round(x(index)),
      y: round(y(day.max)),
      value: Math.round(day.max),
    }));

    const low: Point[] = days.map((day, index) => ({
      x: round(x(index)),
      y: round(y(day.min)),
      value: Math.round(day.min),
    }));

    const path = (points: Point[]) =>
      points.map((point, index) => `${index === 0 ? 'M' : 'L'}${point.x},${point.y}`).join(' ');

    const gridLines = [0.25, 0.2, 0.75].map((fraction) => {
      const temp = min + span * fraction;
      return { value: Math.round(temp), y: round(y(temp)) };
    });

    const labels = days.map((day, index) => (
      { x: round(x(index)), text: dayName(day.date) }
    ));

    return {
      width,
      height,
      padX,
      high,
      low,
      highPath: path(high),
      lowPath: path(low),
      gridLines,
      labels,
    };

  });

}
