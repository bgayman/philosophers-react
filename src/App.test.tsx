import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Context as ResponsiveContext } from 'react-responsive';
import App from './App';
import client from './ApolloClient';
import { SEARCH_QUOTES } from './QuoteList';
import { VOICES } from './philosophize/voices';

jest.mock('./Inspector', () => () => null);
jest.mock('./ForYou', () => () => null);
jest.mock('./SuggestedCategories', () => () => null);
jest.mock('./SuggestedPhilosophers', () => () => null);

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

test.each([1280, 768])('AR Gallery opens from the sidebar alongside the Explore card at %ipx', async width => {
  window.history.replaceState(null, '', '/search');
  render(<ResponsiveContext.Provider value={{ width }}><App /></ResponsiveContext.Provider>);

  const link = screen.getByRole('link', { name: 'AR Gallery' });
  expect(link).toHaveAttribute('href', '/gallery');
  expect(screen.getByRole('link', { name: /3D Gallery/ })).toHaveAttribute('href', '/gallery');
  fireEvent.click(link);
  expect(link).toHaveAttribute('aria-current', 'page');
  expect(await screen.findByRole('heading', { name: '3D Gallery' })).toBeVisible();
});

test('mobile keeps the gallery in Explore without adding a bottom tab', async () => {
  window.history.replaceState(null, '', '/search');
  render(<ResponsiveContext.Provider value={{ width: 390 }}><App /></ResponsiveContext.Provider>);

  expect(screen.queryByRole('link', { name: 'AR Gallery' })).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('link', { name: /3D Gallery/ }));
  expect(await screen.findByRole('heading', { name: '3D Gallery' })).toBeVisible();
});

test('Explore shows the result categories only while a search is active', async () => {
  window.history.replaceState(null, '', '/search');
  client.writeQuery({ query: SEARCH_QUOTES, variables: { search: 'Plato' }, data: { searchQuotes: [] } });
  render(<ResponsiveContext.Provider value={{ width: 390 }}><App /></ResponsiveContext.Provider>);

  const input = screen.getByPlaceholderText('Search...');
  const categories = /^(Quotes|Philosophers|Categories|Key Ideas|Ebooks|Audiobooks)$/;
  expect(screen.queryAllByRole('button', { name: categories })).toHaveLength(0);
  fireEvent.change(input, { target: { value: '  P ' } });
  expect(screen.queryAllByRole('button', { name: categories })).toHaveLength(0);

  fireEvent.change(input, { target: { value: 'Plato' } });
  fireEvent.mouseDown(screen.getByRole('option', { name: /Search all for/ }));
  expect(await screen.findByText('No quotes found matching "Plato"')).toBeVisible();
  expect(screen.getAllByRole('button', { name: categories })).toHaveLength(6);

  fireEvent.click(screen.getByRole('button', { name: 'Clear search' }));
  expect(screen.queryAllByRole('button', { name: categories })).toHaveLength(0);
  expect(screen.getByRole('link', { name: /3D Gallery/ })).toBeVisible();
});
