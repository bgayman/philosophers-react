import { samples } from './samples';
import React from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MockedProvider, MockedResponse } from '@apollo/client/testing';
import Philosophize from './Philosophize';
import { REWRITE, SYMPOSIUM } from './requests';
import { VOICES, voiceCatalog } from './voices';
import { shareText } from './shareCard';
import { revealFrame, PLACEHOLDER_LINES } from './reveal';

jest.mock('../account/AccountContext', () => ({ useAccount: () => ({ session: null }) }));

const catalog = ['Aristotle', 'Plato', 'Søren Kierkegaard', 'Martin Heidegger', 'René Descartes'].map(name => ({
  id: name,
  name,
  school: name === 'René Descartes' ? 'Rationalism' : null,
  images: {
    thumbnailIllustrations: { thumbnailIll150x150: '/thumbnail.png' },
    illustrations: { ill500x500: '/illustration.png' },
  },
}));
const button = (name: string) => screen.getByRole('button', { name });
const enter = (value: string) => fireEvent.change(screen.getByRole('textbox'), { target: { value } });

async function openPage(...requests: MockedResponse[]) {
  const voices = { request: { query: VOICES }, result: { data: { allPhilosophers: catalog } } };
  render(<MockedProvider mocks={[voices, ...requests]} addTypename={false}><Philosophize /></MockedProvider>);
  await screen.findByText('Martin Heidegger');
}

beforeEach(() => {
  jest.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
});
afterEach(() => jest.restoreAllMocks());

test('filters by name and school, limits full characters, and resets to the first featured voice', async () => {
  await openPage();
  enter(' \n ');
  expect(button('Philosophize')).toBeDisabled();
  const value = 'x'.repeat(278) + 'e\u0301👩‍👩‍👧‍👧';
  enter(value + '!');
  expect(screen.getByRole('textbox')).toHaveValue(value);
  expect(screen.getByText('280/280')).toBeVisible();
  fireEvent.click(button('Change philosopher, Martin Heidegger'));
  const search = screen.getByRole('searchbox');
  fireEvent.change(search, { target: { value: 'Soren' } });
  expect(button('Søren Kierkegaard')).toBeVisible();
  fireEvent.change(search, { target: { value: 'rationalism' } });
  fireEvent.click(button('René Descartes'));
  expect(screen.getByText('René Descartes')).toBeVisible();
  fireEvent.click(button('Start Over'));
  expect(screen.getByRole('textbox')).toHaveValue('');
  expect(screen.getByText('Martin Heidegger')).toBeVisible();
});

test('keyboard selection moves between portraits and returns focus to the picker button', async () => {
  await openPage();
  fireEvent.click(button('Change philosopher, Martin Heidegger'));
  const picker = screen.getByRole('dialog', { name: 'Change philosopher' });
  expect(within(picker).getByRole('button', { name: 'Martin Heidegger' })).toHaveAttribute('aria-pressed', 'true');
  fireEvent.keyDown(screen.getByRole('searchbox'), { key: 'ArrowDown' });
  expect(button('Martin Heidegger')).toHaveFocus();
  fireEvent.keyDown(button('Martin Heidegger'), { key: 'ArrowDown' });
  expect(button('Plato')).toHaveFocus();
  const search = screen.getByRole('searchbox');
  fireEvent.change(search, { target: { value: 'Soren' } });
  expect(fireEvent.keyDown(search, { key: 'Enter' })).toBe(false);
  expect(screen.getByText('Søren Kierkegaard')).toBeVisible();
  await waitFor(() => expect(button('Change philosopher, Søren Kierkegaard')).toHaveFocus());
});

test('Escape dismisses the popover without changing the voice and clears the search on reopening', async () => {
  await openPage();
  const trigger = button('Change philosopher, Martin Heidegger');
  fireEvent.click(trigger);
  expect(trigger).toHaveAttribute('aria-expanded', 'true');
  const search = screen.getByRole('searchbox');
  fireEvent.change(search, { target: { value: 'not a philosopher' } });
  expect(screen.getByText(/No philosophers match/)).toBeInTheDocument();
  fireEvent.keyDown(search, { key: 'Escape' });
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(trigger).toHaveAttribute('aria-expanded', 'false');
  await waitFor(() => expect(trigger).toHaveFocus());
  fireEvent.click(trigger);
  expect(screen.getByRole('searchbox')).toHaveValue('');
  fireEvent.click(button('Close picker'));
  expect(screen.queryByRole('dialog')).toBeNull();
});

test('empty responses can be retried with the submitted text and voice after an edit', async () => {
  const request = { query: REWRITE, variables: { text: 'Coffee?', philosopherNames: ['Martin Heidegger'], provider: 'claude' } };
  const answer = { philosopherName: 'Martin Heidegger', text: '  What is it to be without coffee?  ' };
  await openPage(
    { request, result: { data: { philosophize: [] } } },
    { request, result: { data: { philosophize: [answer] } } },
  );
  enter('  Coffee? ');
  fireEvent.click(button('Philosophize'));
  const retry = await screen.findByText("Couldn't reach the Forms. Try again");
  enter('Different text');
  fireEvent.click(button('Change philosopher, Martin Heidegger'));
  fireEvent.click(button('Plato'));
  fireEvent.click(retry);
  expect(await screen.findByText('“What is it to be without coffee?”')).toBeVisible();
  // The answer is headed by whoever wrote it, not by whoever is selected now, and is marked as AI.
  expect(screen.getByText('Martin Heidegger', { selector: '.ph-by' })).toBeVisible();
  expect(screen.getByText('AI rewrite')).toBeVisible();
  expect(screen.getByRole('textbox')).toHaveValue('Different text');
});

test('switching modes preserves the input, swaps distinct seats, and requests a four-turn dialogue', async () => {
  const question = 'Can art tell the truth?';
  const philosopherNames = ['Aristotle', 'Plato'];
  const symposium = ['First', 'Second', 'Third', 'Fourth'].map((text, i) => ({
    text, philosopherName: philosopherNames[i % 2],
  }));
  await openPage({
    request: { query: SYMPOSIUM, variables: { question, philosopherNames, provider: 'claude', turns: 4 } },
    result: { data: { symposium } },
  });
  enter(question);
  fireEvent.click(button('Symposium'));
  expect(screen.getByLabelText('Pose a question')).toHaveValue(question);
  fireEvent.click(button('Change first philosopher, Plato'));
  fireEvent.click(button('Aristotle'));
  expect(button('Change second philosopher, Plato')).toBeVisible();
  fireEvent.click(button('Swap philosophers'));
  expect(button('Change first philosopher, Plato')).toBeVisible();
  fireEvent.click(button('Swap philosophers'));
  fireEvent.click(button('Begin Symposium'));
  expect(await screen.findByText('“Fourth”')).toBeVisible();
  expect(screen.getAllByText(/^“(First|Second|Third|Fourth)”$/)).toHaveLength(4);
  fireEvent.click(button('Rewrite'));
  expect(screen.queryByText('“First”')).toBeNull();
});

test('share text credits each speaker and keeps the submitted prompt', () => {
  const { suggestions: [{ first, second }] } = voiceCatalog(catalog);
  expect(shareText([{ speaker: first, text: 'One' }, { speaker: second, text: 'Two' }], 'Why?'))
    .toBe('“One”\n— Plato\n\n“Two”\n— Aristotle\n\n(on “Why?”)');
});

test('the reveal pulses while waiting, unfolds from nine lines, and settles on the full answer', () => {
  const pending = revealFrame(0, -1, 0);
  expect(pending).toMatchObject({ glow: 0.375, presence: 0, height: PLACEHOLDER_LINES, done: false });
  for (const rows of [1, 5, 9, 15, 30]) {
    const ghost = revealFrame(1, 0.2, rows);
    expect(ghost.presence).toBeGreaterThan(0);
    expect(ghost.height).toBe(9);
    expect(ghost.fold).toBeCloseTo(9 / rows);
    expect(revealFrame(10, 8, rows)).toMatchObject({
      glow: 0, ether: 0, presence: 1, fold: 1, height: rows, done: true,
    });
  }
});

test('the lightbulb fills the box with an idea for the mode, and a different one each time', async () => {
  await openPage();
  fireEvent.click(button('Give me an idea'));
  const first = (screen.getByRole('textbox') as HTMLTextAreaElement).value;
  expect(samples.rewrite).toContain(first);
  expect(button('Philosophize')).toBeEnabled();
  const random = jest.spyOn(Math, 'random').mockReturnValue(samples.rewrite.indexOf(first) / samples.rewrite.length);
  fireEvent.click(button('Give me an idea'));
  expect(screen.getByRole('textbox')).not.toHaveValue(first);
  random.mockRestore();
  fireEvent.click(screen.getByText('Symposium'));
  fireEvent.click(button('Give me an idea'));
  expect(samples.symposium).toContain((screen.getByRole('textbox') as HTMLTextAreaElement).value);
});

test('a link seats two philosophers and poses its question', async () => {
  window.history.replaceState(null, '', '/philosophize?first=Plato&second=Aristotle&q=Is+there+one+Good%3F');
  try {
    const voices = { request: { query: VOICES }, result: { data: { allPhilosophers: catalog } } };
    render(<MockedProvider mocks={[voices]} addTypename={false}><Philosophize /></MockedProvider>);
    expect(screen.getByRole('textbox')).toHaveValue('Is there one Good?');
    await waitFor(() => expect(button('Begin Symposium')).toBeEnabled());
    expect(document.querySelector('.ph-pair')).toHaveTextContent(/Plato.*Aristotle/);
  } finally {
    window.history.replaceState(null, '', '/');
  }
});
