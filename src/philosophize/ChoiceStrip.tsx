import React, { useLayoutEffect, useRef, useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faChevronLeft, faChevronRight } from '@fortawesome/free-solid-svg-icons';

interface Props {
  label: string;
  children: React.ReactNode;
}

// Support the native horizontal swipe as well as mouse and keyboard navigation.
export default function ChoiceStrip({ label, children }: Props) {
  const strip = useRef<HTMLDivElement>(null);
  const [previous, setPrevious] = useState(false);
  const [next, setNext] = useState(false);
  const showArrows = previous || next;

  useLayoutEffect(() => {
    const node = strip.current;
    if (!node) return;
    const measure = () => {
      setPrevious(node.scrollLeft > 1);
      setNext(node.scrollWidth - node.clientWidth - node.scrollLeft > 1);
    };
    measure();
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    observer?.observe(node);
    node.addEventListener('scroll', measure, { passive: true });
    return () => {
      observer?.disconnect();
      node.removeEventListener('scroll', measure);
    };
  }, []);

  function page(direction: number) {
    const node = strip.current;
    if (node) node.scrollBy({ left: direction * node.clientWidth * 0.8 });
  }

  function move(event: React.KeyboardEvent) {
    const target = event.target;
    if (!(target instanceof HTMLButtonElement)) return;
    const dest = event.key === 'ArrowLeft' ? target.previousElementSibling :
      event.key === 'ArrowRight' ? target.nextElementSibling :
      event.key === 'Home' ? strip.current?.firstElementChild :
      event.key === 'End' ? strip.current?.lastElementChild : undefined;
    if (dest instanceof HTMLButtonElement) {
      event.preventDefault();
      dest.focus();
    }
  }

  return <div className="ph-rail" role="group" aria-label={label}>
    {showArrows && <button className="ph-arrow" type="button" disabled={!previous}
      aria-label={`Previous ${label.toLowerCase()}`} onClick={() => page(-1)}>
      <FontAwesomeIcon icon={faChevronLeft} />
    </button>}
    <div className="ph-strip" ref={strip} onKeyDown={move}>{children}</div>
    {showArrows && <button className="ph-arrow" type="button" disabled={!next}
      aria-label={`More ${label.toLowerCase()}`} onClick={() => page(1)}>
      <FontAwesomeIcon icon={faChevronRight} />
    </button>}
  </div>;
}
