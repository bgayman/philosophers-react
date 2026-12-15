import { ApolloClient, gql } from '@apollo/client';
import { PhilosophizeQuery, SymposiumQuery } from '../gql/graphql';
import { Turn, Voice } from './voices';

export const REWRITE = gql`
  query Philosophize($text: String!, $philosopherNames: [String!]!, $provider: String) {
    philosophize(text: $text, philosopherNames: $philosopherNames, provider: $provider) {
      philosopherName
      text
    }
  }
`;

export const SYMPOSIUM = gql`
  query Symposium($question: String!, $philosopherNames: [String!]!, $turns: Int, $provider: String) {
    symposium(question: $question, philosopherNames: $philosopherNames, turns: $turns, provider: $provider) {
      philosopherName
      text
    }
  }
`;

export type Mode = 'rewrite' | 'symposium';
export interface Submission {
  mode: Mode;
  text: string;
  speakers: Voice[];
}

// A retry is a new generation, even with exactly the same variables.
export async function generate(client: ApolloClient<object>, submission: Submission,
                               signal: AbortSignal, token?: string): Promise<Turn[]> {
  const { mode, text, speakers } = submission;
  const rewrite = mode === 'rewrite';
  const { data } = await client.query<PhilosophizeQuery | SymposiumQuery>({
    query: rewrite ? REWRITE : SYMPOSIUM,
    variables: {
      philosopherNames: speakers.map(v => v.name), provider: 'claude',
      ...(rewrite ? { text } : { question: text, turns: 4 }),
    },
    fetchPolicy: 'no-cache',
    context: {
      queryDeduplication: false,
      fetchOptions: { signal },
      headers: token ? { authorization: `Bearer ${token}` } : {},
    },
  });
  const answers = 'philosophize' in data ? data.philosophize.slice(0, 1) : data.symposium;
  const turns = answers?.flatMap((answer, index) => {
    const speaker = speakers.find(v => v.name.toLowerCase() === answer.philosopherName.toLowerCase())
      ?? speakers[index % speakers.length];
    return answer.text.trim() ? [{ speaker, text: answer.text.trim() }] : [];
  });
  if (!turns?.length) throw new Error('Empty response');
  return turns;
}
