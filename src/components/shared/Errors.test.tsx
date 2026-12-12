import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { RouterProvider, createMemoryRouter } from 'react-router';
import { RouteError } from './Errors';

function renderFailedPage() {
  const router = createMemoryRouter([
    {
      path: '/',
      errorElement: <RouteError />,
      loader: () => {
        throw new TypeError('Failed to fetch dynamically imported module: /assets/WatchPage-old.js');
      },
      element: <p>never shown</p>,
    },
  ]);
  render(<RouterProvider router={router} />);
}

afterEach(() => vi.restoreAllMocks());

describe('RouteError when page code fails to load', () => {
  it('asks for a reload when online (the tab predates an update)', async () => {
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(true);
    renderFailedPage();
    expect(await screen.findByText('Sparkie was updated')).toBeInTheDocument();
  });

  it('explains the page isn’t cached yet when offline', async () => {
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    renderFailedPage();
    expect(await screen.findByText('This page isn’t available offline yet')).toBeInTheDocument();
  });
});
