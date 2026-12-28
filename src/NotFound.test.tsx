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

test('every scene has its drawing, and a still one', () => {
  for (const { name } of scenes) {
    const read = (file: string) => fs.readFileSync(path.join('public/not-found', file), 'utf8');
    expect(read(`${name}.svg`)).toContain('<animate');
    expect(read(`${name}-still.svg`)).not.toContain('<animate');
  }
});
