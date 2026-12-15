import React, { useId, useLayoutEffect, useRef, useState } from 'react';
import { useMediaQuery } from 'react-responsive';
import * as Popover from '@radix-ui/react-popover';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCheck, faChevronDown, faMagnifyingGlass } from '@fortawesome/free-solid-svg-icons';
import Avatar from './Avatar';
import { filterVoices, Voice } from './voices';

interface Props {
  voices: Voice[];
  selected: Voice;
  seat?: 'first' | 'second';
  onChoose: (voice: Voice) => void;
}

export default function PhilosopherPicker({ voices, selected, seat, onChoose }: Props) {
  const [open, setOpen] = useState(false);
  const mobile = useMediaQuery({ query: '(max-width: 600px)' });
  const label = seat ? `Change ${seat} philosopher` : 'Change philosopher';

  return <Popover.Root open={open} onOpenChange={setOpen}>
    <Popover.Trigger className={seat ? 'ph-seat' : 'ph-voice'} aria-label={`${label}, ${selected.name}`}>
      <Avatar voice={selected} />
      <span className="ph-identity">
        {!seat && <small>Rewritten by</small>}
        <strong>{seat ? selected.short : selected.name}</strong>
      </span>
      <FontAwesomeIcon icon={faChevronDown} />
    </Popover.Trigger>
    <Popover.Portal>
      <Popover.Content className="ph-picker" aria-label={label}
        sideOffset={8} align={seat === 'second' ? 'end' : 'start'}
        collisionPadding={{ top: 12, left: 12, right: 12, bottom: mobile ? 74 : 12 }}
        onOpenAutoFocus={e => {
          // Leave the list visible until a touch user actually taps Search.
          if (window.matchMedia?.('(pointer: coarse)').matches) {
            e.preventDefault();
            (e.currentTarget as HTMLElement).focus({ preventScroll: true });
          }
        }}>
        <PickerList selected={selected} voices={voices} onChoose={voice => {
          onChoose(voice);
          setOpen(false);
        }} />
      </Popover.Content>
    </Popover.Portal>
  </Popover.Root>;
}

function PickerList({ selected, voices, onChoose }: Props) {
  const [search, setSearch] = useState('');
  const id = useId();
  const results = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const matches = filterVoices(voices, search);
  const selectedIndex = matches.indexOf(selected);

  useLayoutEffect(() => {
    const list = results.current;
    if (!list) return;
    const row = list.children[selectedIndex] as HTMLElement | undefined;
    const position = () => {
      if (search || !row || row.offsetTop + row.offsetHeight <= list.clientHeight) {
        list.scrollTop = 0;
      } else {
        // Keep the selected name visible even when the popover flips or the keyboard opens.
        const above = Math.max(0, Math.floor((list.clientHeight / row.offsetHeight - 1) / 2));
        const first = list.children[Math.max(0, selectedIndex - above)] as HTMLElement;
        list.scrollTop = Math.max(first.offsetTop, row.offsetTop + row.offsetHeight - list.clientHeight);
      }
    };
    position();
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(position) : null;
    observer?.observe(list);
    return () => observer?.disconnect();
  }, [search, selectedIndex]);

  function handleKeys(event: React.KeyboardEvent) {
    if (event.nativeEvent.isComposing) return;
    const rows = results.current?.children;
    if (!rows || !matches.length) return;
    const inSearch = event.target === input.current;
    if (inSearch && event.key === 'Enter' && matches.length === 1) {
      event.preventDefault();
      onChoose(matches[0]);
      return;
    }
    const index = Array.from(rows).indexOf(event.target as Element);
    if (!inSearch && index < 0) return;
    let next: number;
    if (event.key === 'ArrowDown') next = inSearch && !search ? Math.max(0, selectedIndex) : Math.min(matches.length - 1, index + 1);
    else if (event.key === 'ArrowUp') next = inSearch ? matches.length - 1 : index - 1;
    else if (!inSearch && event.key === 'Home') next = 0;
    else if (!inSearch && event.key === 'End') next = matches.length - 1;
    else return;
    event.preventDefault();
    if (next < 0) input.current?.focus();
    else (rows[next] as HTMLElement).focus();
  }

  return <div className="ph-picker-body" onKeyDown={handleKeys}>
    <div className="ph-picker-search">
      <label>
        <FontAwesomeIcon icon={faMagnifyingGlass} />
        <input ref={input} type="search" value={search} aria-label="Search philosophers or schools"
          placeholder="Name or school" onChange={e => setSearch(e.target.value)} />
      </label>
      <Popover.Close aria-label="Close picker">Close</Popover.Close>
    </div>
    <div className="ph-picker-results" ref={results} role="group" aria-label="Philosophers">
      {matches.map((voice, index) =>
        <button key={voice.name} type="button" aria-pressed={voice === selected} aria-label={voice.name}
          aria-describedby={voice.school ? id + index : undefined}
          tabIndex={index === Math.max(0, selectedIndex) ? 0 : -1} onClick={() => onChoose(voice)}>
          <Avatar voice={voice} />
          <span className="ph-picker-name"><strong>{voice.name}</strong>{voice.school && <small id={id + index}>{voice.school}</small>}</span>
          {voice === selected && <FontAwesomeIcon icon={faCheck} />}
        </button>)}
      {!matches.length && <p role="status">No philosophers match “{search.trim()}”</p>}
    </div>
  </div>;
}
