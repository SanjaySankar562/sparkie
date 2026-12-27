import { describe, expect, it } from 'vitest';
import { DEFAULT_COOK_FILTERS } from '@/services/recipes/filter';
import { mealDbCuisinesFor, mealIdOf, mealItemId } from './mealDbDishes';

const withCuisines = (...cuisines: string[]) => ({ ...DEFAULT_COOK_FILTERS, cuisines });

describe('mealDbCuisinesFor', () => {
  it('adds TheMealDB cuisines picked by the same name, by country', () => {
    expect(mealDbCuisinesFor(withCuisines('italian', 'thai'))).toEqual([
      { label: 'Italian', country: 'Italy' },
      { label: 'Thai', country: 'Thailand' },
    ]);
  });

  it('adds nothing with no cuisine, or for a regional one TheMealDB lumps in with its country', () => {
    expect(mealDbCuisinesFor(DEFAULT_COOK_FILTERS)).toEqual([]);
    expect(mealDbCuisinesFor(withCuisines('tamil'))).toEqual([]);
    expect(mealDbCuisinesFor(withCuisines('korean'))).toEqual([]); // no dishes on TheMealDB
  });

  it('adds nothing when any other filter is on, since those dishes can’t be checked against it', () => {
    expect(mealDbCuisinesFor({ ...withCuisines('italian'), diet: 'vegetarian' })).toEqual([]);
    expect(mealDbCuisinesFor({ ...withCuisines('italian'), glutenFree: true })).toEqual([]);
    expect(mealDbCuisinesFor({ ...withCuisines('italian'), snackTypes: ['fried'] })).toEqual([]);
    expect(mealDbCuisinesFor({ ...withCuisines('italian'), people: 4 })).toHaveLength(1); // a serving count isn't a filter
  });

  it('still adds them with a kind of food picked, such as the time of day’s snacks', () => {
    expect(mealDbCuisinesFor({ ...withCuisines('italian'), categories: ['snacks'] })).toHaveLength(1);
  });
});

it('keeps TheMealDB ids apart from Sparkie recipe ids', () => {
  expect(mealIdOf(mealItemId('52772'))).toBe('52772');
  expect(mealIdOf('masala-dosa')).toBeNull();
});
