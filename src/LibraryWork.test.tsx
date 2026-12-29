import React from 'react';
import { render, screen } from '@testing-library/react';
import { MockedProvider } from '@apollo/client/testing';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import LibraryWork from './LibraryWork';
import { AUDIOBOOK_QUERY } from './Audiobook';
import * as player from './audiobook/AudiobookPlayerContext';
import * as account from './account/AccountContext';

const edition = {
  slug: 'social-contract', title: 'The Social Contract', philosopher: 'Jean Jacques Rousseau',
  philosophers: ['Jean Jacques Rousseau'], translators: [], hasEBook: true, hasAudio: true, isNarrated: false,
  chapters: [], subjects: [], related: [], book: { id: 46333, title: 'The Social Contract', authors: [] },
  audiobooks: [{ id: '2230', title: 'Social Contract', totalTime: '4:46:47', totalTimeSecs: 17207, numberOfSections: 48, coverArtURL: '/x.jpg', sections: [] }],
};
const recording = {
  request: { query: AUDIOBOOK_QUERY, variables: { idString: '2230' } },
  result: { data: { philosopherByAudiobookID: { philosopher: { username: '@JJRousseau', images: null }, audiobook: null } } },
};
const realFetch = global.fetch;

beforeEach(() => {
  jest.spyOn(player, 'useAudiobookPlayer').mockReturnValue({} as any);
  jest.spyOn(account, 'useAccount').mockReturnValue({ library: { listeningProgress: {} } } as any);
});
afterEach(() => { jest.restoreAllMocks(); global.fetch = realFetch; });

const open = (philosopherHandle: string | null) => {
  global.fetch = jest.fn().mockResolvedValue({ ok: true, status: 200, json: async () => ({ ...edition, philosopherHandle }) }) as any;
  render(
    <MockedProvider mocks={[recording]} addTypename={false}>
      <MemoryRouter initialEntries={['/library/social-contract']}>
        <Routes><Route path="/library/:slug" element={<LibraryWork />} /></Routes>
      </MemoryRouter>
    </MockedProvider>);
};

test.each([['JJRousseau'], [null]])('the whole audiobook card opens its chapters and player (handle from the library: %s)', async handle => {
  open(handle);
  const button = await screen.findByText('Open Player', {}, { timeout: 4000 });
  const cover = screen.getByAltText('Social Contract');
  // eslint-disable-next-line testing-library/no-node-access
  const card = cover.closest('a');
  expect(card).toHaveAttribute('href', '/profile/JJRousseau/audiobooks/2230');
  expect(card).toContainElement(button);
  expect(screen.getByRole('link', { name: /^Listen/ })).toHaveAttribute('href', '/profile/JJRousseau/audiobooks/2230');
  expect(screen.getByRole('link', { name: 'Jean Jacques Rousseau' })).toHaveAttribute('href', '/profile/JJRousseau');
});
