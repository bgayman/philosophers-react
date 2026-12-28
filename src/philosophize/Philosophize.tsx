import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useApolloClient, useQuery } from '@apollo/client';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faArrowRightArrowLeft, faWandMagicSparkles } from '@fortawesome/free-solid-svg-icons';
import { faLightbulb } from '@fortawesome/free-regular-svg-icons';
import { another } from './samples';
import { useAccount } from '../account/AccountContext';
import usePageTitle from '../usePageTitle';
import { Turn, Voice, voiceCatalog, VOICES } from './voices';
import { generate, Mode, Submission } from './requests';
import { count } from '../count';
import { PhilosophizeVoicesQuery } from '../gql/graphql';
import OwlImage from '../OwlImage';
import SegmentedControl from '../SegmentedControl';
import Avatar from './Avatar';
import PhilosopherPicker from './PhilosopherPicker';
import ChoiceStrip from './ChoiceStrip';
import AnswerActions from './AnswerActions';
import { characters } from './text';
import RewriteReveal from './RewriteReveal';
import './Philosophize.css';

const limit = 280;

// A link can open a symposium with its speakers seated and its question written: ?first=Plato&second=Aristotle&q=…
function linked(): { first: string; second: string; question: string } | null {
  const params = new URLSearchParams(window.location.search);
  const first = params.get('first');
  const second = params.get('second');
  if (!first || !second || first === second) return null;
  return { first, second, question: characters(params.get('q') ?? '', limit).join('') };
}

type Seat = 'voice' | 'first' | 'second';
type Result = { submission: Submission; phase: 'loading' | 'failure' | 'revealing' | 'success'; turns: Turn[] };

// Marks generated text as generated, wherever it appears.
function AiTag({ children }: { children: React.ReactNode }) {
  return <span className="ph-ai"><FontAwesomeIcon icon={faWandMagicSparkles} />{children}</span>;
}

export default function Philosophize() {
  usePageTitle('Philosophize');
  const { session } = useAccount();
  const client = useApolloClient();
  const { data, loading, error, refetch } = useQuery<PhilosophizeVoicesQuery>(VOICES);
  const { voices, byName, suggestions } = useMemo(() => voiceCatalog(data?.allPhilosophers ?? []), [data]);
  const [link] = useState(linked);
  const [mode, setMode] = useState<Mode>(link ? 'symposium' : 'rewrite');
  const [input, setInput] = useState(link?.question ?? '');
  const [selection, setSelection] = useState<Partial<Record<Seat, string>>>(
    link ? { first: link.first, second: link.second } : {});
  const [result, setResult] = useState<Result | null>(null);
  const active = useRef<AbortController | null>(null);
  const field = useRef<HTMLTextAreaElement>(null);
  const card = useRef<HTMLElement>(null);
  const rewrite = mode === 'rewrite';
  const voice = byName.get(selection.voice ?? '') ?? voices[0];
  const first = byName.get(selection.first ?? '') ?? suggestions[0]?.first ?? voices[0];
  const second = byName.get(selection.second ?? '') ?? suggestions[0]?.second ?? voices[1];
  const busy = result?.phase === 'loading' || result?.phase === 'revealing';
  const onFinish = useCallback(() => {
    setResult(current => current?.phase === 'revealing' ? { ...current, phase: 'success' } : current);
  }, []);
  const ready = !loading && !error && !!input.trim() && !busy && (rewrite ? !!voice : first && second && first !== second);
  const canReset = input || result || (rewrite ? voice !== voices[0] :
    first !== (suggestions[0]?.first ?? voices[0]) || second !== (suggestions[0]?.second ?? voices[1]));

  useEffect(() => () => active.current?.abort(), []);
  useEffect(() => {
    const node = card.current;
    if (result?.phase === 'loading' && node && node.getBoundingClientRect().top > window.innerHeight - 180) {
      node.scrollIntoView?.({ block: 'start' });
    }
  }, [result?.phase]);

  useLayoutEffect(() => {
    const node = field.current;
    if (!node) return;
    let width = 0;
    const resize = () => {
      if (width === node.clientWidth) return;
      width = node.clientWidth;
      node.style.height = 'auto';
      node.style.height = node.scrollHeight + node.offsetHeight - node.clientHeight + 'px';
    };
    resize();
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    observer?.observe(node);
    return () => observer?.disconnect();
  }, [input, mode]);

  function clearResult() {
    active.current?.abort();
    active.current = null;
    setResult(null);
  }

  function reset() {
    clearResult();
    setInput('');
    setSelection({});
    field.current?.focus();
  }

  function choose(seat: Seat, v: Voice) {
    const next = { ...selection, [seat]: v.name };
    if (seat === 'first' && v === second) next.second = first.name;
    if (seat === 'second' && v === first) next.first = second.name;
    setSelection(next);
  }

  async function submit(submission: Submission) {
    if (active.current || busy) return;
    const controller = new AbortController();
    active.current = controller;
    field.current?.blur();
    setResult({ submission, phase: 'loading', turns: [] });
    count(submission.mode === 'rewrite' ? 'philosophize:rewrite' : 'philosophize:symposium');
    try {
      const turns = await generate(client, submission, controller.signal, session?.token);
      if (!controller.signal.aborted) setResult({ submission, phase: submission.mode === 'rewrite' ? 'revealing' : 'success', turns });
    } catch {
      if (!controller.signal.aborted) setResult({ submission, phase: 'failure', turns: [] });
    } finally {
      if (active.current === controller) active.current = null;
    }
  }

  return (
    <main className="philosophize">
      <header className="ph-toolbar">
        <div className="ph-title">
          <h1>Philosophize</h1>
          <button type="button" disabled={!canReset} onClick={reset}>Start Over</button>
        </div>
        <SegmentedControl segments={['Rewrite', 'Symposium']} defaultSelected={rewrite ? 'Rewrite' : 'Symposium'}
          onSelect={segment => {
            const next = segment === 'Rewrite' ? 'rewrite' : 'symposium';
            if (mode !== next) { clearResult(); setMode(next); }
          }} />
      </header>
      <div className="ph-content">
        <div className="ph-card">
        <div className="ph-input">
          <label htmlFor="ph-input">{rewrite ? 'Say something ordinary' : 'Pose a question'}</label>
          <div className="ph-compose">
            <span aria-hidden="true"><OwlImage width="50px" height="50px" /></span>
            <textarea id="ph-input" ref={field} rows={1} value={input}
              placeholder={rewrite ? "I'm out of coffee" : 'Is free will an illusion?'}
              onChange={e => setInput(characters(e.target.value, limit).join(''))}
              aria-describedby="ph-count" />
          </div>
          <div className="ph-foot">
            <button type="button" className="ph-idea" disabled={busy} onClick={() => setInput(another(mode, input))}>
              <FontAwesomeIcon icon={faLightbulb} />Give me an idea
            </button>
            <small id="ph-count">{characters(input).length}/{limit}</small>
          </div>
        </div>
        <div className="ph-controls">
          {loading ? <div role="status">Loading philosophers…</div> :
            error || !voice || (!rewrite && !second) ?
              <button type="button" onClick={() => refetch().catch(() => undefined)}>Couldn't load philosophers. Try again</button> :
            rewrite ?
              <PhilosopherPicker voices={voices} selected={voice} onChoose={v => choose('voice', v)} /> :
              <div className="ph-pair">
                <PhilosopherPicker seat="first" voices={voices} selected={first} onChoose={v => choose('first', v)} />
                <button type="button" className="ph-swap" aria-label="Swap philosophers" onClick={() => {
                  setSelection({ ...selection, first: second.name, second: first.name });
                }}><FontAwesomeIcon icon={faArrowRightArrowLeft} /></button>
                <PhilosopherPicker seat="second" voices={voices} selected={second} onChoose={v => choose('second', v)} />
              </div>}
        </div>
        </div>
        <button className="ph-submit" type="button" disabled={!ready} onClick={() =>
          submit({ mode, text: input.trim(), speakers: rewrite ? [voice] : [first, second] })}>
          <FontAwesomeIcon icon={faWandMagicSparkles} />{rewrite ? 'Philosophize' : 'Begin Symposium'}
        </button>
        {!rewrite && suggestions.length > 0 && <div className="ph-suggestions">
          <h2>Suggested pairings</h2>
          <ChoiceStrip label="Suggested pairings">
            {suggestions.map(({ first: a, second: b, relation }) =>
              <button type="button" key={a.name + b.name}
                aria-pressed={(first === a && second === b) || (first === b && second === a)}
                onClick={() => setSelection({ ...selection, first: a.name, second: b.name })}>
                <span className="ph-busts"><Avatar voice={a} /><Avatar voice={b} /></span>
                <span><strong>{a.short} &amp; {b.short}</strong><small>{relation}</small></span>
              </button>)}
          </ChoiceStrip>
        </div>}
        {result && <section ref={card} className={rewrite ? 'ph-results ph-rewrite' : 'ph-results'} aria-live="polite">
          {rewrite && result.phase !== 'failure' && <header className="ph-byline">
            <Avatar voice={result.turns[0]?.speaker ?? result.submission.speakers[0]} />
            <strong className="ph-by">{(result.turns[0]?.speaker ?? result.submission.speakers[0]).name}</strong>
            <AiTag>AI rewrite</AiTag>
          </header>}
          {!rewrite && result.phase === 'success' && <AiTag>AI dialogue</AiTag>}
          {busy && (rewrite ?
            <RewriteReveal text={result.turns[0]?.text} onFinish={onFinish} /> :
            <div role="status" className="ph-dialogue-loading">
              <div>{result.submission.speakers.map(v => <Avatar key={v.name} voice={v} />)}</div>
              {result.submission.speakers.map(v => v.short).join(' and ')} are in dialogue…
            </div>
          )}
          {result.phase === 'failure' && <button onClick={() => submit(result.submission)}>
            Couldn't reach the Forms. Try again
          </button>}
          {result.phase === 'success' && <>
            {rewrite ? <div className="ph-answer">
              <blockquote>“{result.turns[0].text}”</blockquote>
            </div> : result.turns.map(({ speaker, text }, index) =>
              <div className="ph-turn" key={index} style={{ animationDelay: (index * 0.14) + 's' }}>
                <strong><Avatar voice={speaker} /> {speaker.name}</strong>
                <blockquote>“{text}”</blockquote>
              </div>)}
            <AnswerActions turns={result.turns} input={result.submission.text} onRetry={() => submit(result.submission)} />
          </>}
        </section>}
      </div>
    </main>
  );
}
