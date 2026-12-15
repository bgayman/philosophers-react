import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Context as ResponsiveContext } from 'react-responsive';
import App from './App';
import client from './ApolloClient';
import { VOICES } from './philosophize/voices';

jest.mock('./Inspector', () => () => null);
jest.mock('./ForYou', () => () => null);

beforeEach(() => {
  jest.spyOn(window, 'scrollTo').mockImplementation(() => undefined);
});
afterEach(() => jest.restoreAllMocks());

test.each([1280, 768, 390])('Philosophize opens from the main navigation at %ipx', async width => {
  window.history.replaceState(null, '', '/');
  client.writeQuery({ query: VOICES, data: { allPhilosophers: [] } });
  render(<ResponsiveContext.Provider value={{ width }}><App /></ResponsiveContext.Provider>);

  const link = screen.getByRole('link', { name: 'Philosophize' });
  fireEvent.click(link);
  expect(link).toHaveAttribute('aria-current', 'page');
  expect(window.location.pathname).toBe('/philosophize');
  expect(await screen.findByRole('heading', { name: 'Philosophize' })).toBeVisible();
  expect(screen.getByLabelText('Say something ordinary')).toBeVisible();
  await waitFor(() => expect(document.title).toBe('Philosophize — Philosophers'));
});
