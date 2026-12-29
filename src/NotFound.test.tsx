import fs from 'fs';
import path from 'path';
import React from 'react';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import NotFound, { scenes } from './NotFound';

beforeEach(() => localStorage.clear());
const visit = () => {
  const view = render(<React.StrictMode><MemoryRouter><NotFound /></MemoryRouter></React.StrictMode>);
  const title = screen.getByRole('heading', { level: 1 }).textContent;
  expect(screen.getByRole('link')).toHaveAttribute('href', '/');
  view.unmount();
  return title;
};

test('each visit shows the next scene, and then the first again', () => {
  const seen = [...scenes, scenes[0]].map(visit);
  expect(seen).toEqual([...scenes, scenes[0]].map(scene => scene.title));
});

test('a stored value that makes no sense starts from the beginning', () => {
  localStorage.setItem('notFoundScene', 'plato');
  expect(visit()).toBe(scenes[0].title);
});

test('Sartre’s No Exit scene offers a way home, with a still for reduced motion', () => {
  const index = scenes.findIndex(scene => scene.name === 'sartre');
  expect(index).toBeGreaterThanOrEqual(0);
  localStorage.setItem('notFoundScene', String(index));
  render(<MemoryRouter><NotFound /></MemoryRouter>);
  expect(screen.getByRole('heading')).toHaveTextContent('No exit.');
  expect(screen.getByText('Hell is other people’s links.')).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Actually, there’s an exit' })).toHaveAttribute('href', '/');
  const image = screen.getByRole('img', { name: /Sartre.*rattling handle.*404.*stays shut/ });
  expect(image).toHaveAttribute('src', '/not-found/sartre.svg');
  expect(image.closest('picture')?.querySelector('source[media="(prefers-reduced-motion: reduce)"]'))
    .toHaveAttribute('srcset', '/not-found/sartre-still.svg');
});

test('every scene has its drawing, and a still one', () => {
  for (const { name } of scenes) {
    const read = (file: string) => fs.readFileSync(path.join('public/not-found', file), 'utf8');
    expect(read(`${name}.svg`)).toContain('<animate');
    expect(read(`${name}-still.svg`)).not.toContain('<animate');
  }
});
