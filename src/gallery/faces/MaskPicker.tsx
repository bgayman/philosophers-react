import React, { useEffect, useRef } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faChevronLeft, faChevronRight } from '@fortawesome/free-solid-svg-icons';
import { Mask, masks } from './masks';

type Props = { mask: Mask; onSelect(mask: Mask): void };

export default function MaskPicker({ mask, onSelect }: Props) {
  const strip = useRef<HTMLDivElement>(null);
  const index = masks.indexOf(mask);
  const choose = (i: number) => onSelect(masks[(i + masks.length) % masks.length]);

  useEffect(() => {
    const row = strip.current!;
    const current = row.children[index] as HTMLButtonElement;
    if (row.contains(document.activeElement)) current.focus({ preventScroll: true });
    row.scrollLeft = current.offsetLeft + (current.offsetWidth - row.clientWidth) / 2;
  }, [index]);

  function keyDown(event: React.KeyboardEvent) {
    switch (event.key) {
      case 'ArrowLeft': case 'ArrowUp': choose(index - 1); break;
      case 'ArrowRight': case 'ArrowDown': choose(index + 1); break;
      case 'Home': choose(0); break;
      case 'End': choose(masks.length - 1); break;
      default: return;
    }
    event.preventDefault();
  }

  return <>
    <div className="face-name">
      <button aria-label="Previous filter" onClick={() => choose(index - 1)}><FontAwesomeIcon icon={faChevronLeft} /></button>
      <h2 aria-live="polite">{mask.name}</h2>
      <button aria-label="Next filter" onClick={() => choose(index + 1)}><FontAwesomeIcon icon={faChevronRight} /></button>
    </div>
    <div ref={strip} role="radiogroup" aria-label="Choose a philosopher" className="face-picker" onKeyDown={keyDown}>
      {masks.map(item =>
        <button key={item.id} title={item.name} role="radio" aria-checked={item === mask}
          tabIndex={item === mask ? 0 : -1} onClick={() => onSelect(item)}>
          <img alt={item.name} src={item.thumbnail} width="64" height="64" />
        </button>)}
    </div>
  </>;
}
