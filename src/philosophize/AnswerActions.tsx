import React, { useEffect, useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faArrowUpFromBracket, faCheck, faCopy, faDownload, faRotateRight } from '@fortawesome/free-solid-svg-icons';
import { renderCard, shareText } from './shareCard';
import { Turn } from './voices';

type Props = { turns: Turn[]; input: string; onRetry: () => void };

export default function AnswerActions({ turns, input, onRetry }: Props) {
  const [image, setImage] = useState<{ file: File; url: string }>();
  const [copied, setCopied] = useState(false);
  const [manual, setManual] = useState(false);
  const text = shareText(turns, input);
  const native = typeof navigator.share === 'function';

  // Prepare the file before a click. Web Share requires a fresh user gesture on iOS.
  useEffect(() => {
    let cancelled = false;
    let url: string | undefined;
    renderCard(turns, input).then(file => {
      if (cancelled) return;
      url = URL.createObjectURL(file);
      setImage({ file, url });
    }).catch(() => { /* Text sharing remains available without a canvas or file API. */ });
    return () => {
      cancelled = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [turns, input]);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);

  async function share() {
    try {
      if (native) {
        // The picture carries the words, so it goes alone: sent with the text, apps show both, one above the other.
        const picture = image && navigator.canShare?.({ files: [image.file] });
        await navigator.share(picture ? { files: [image.file] } : { text });
      } else {
        await navigator.clipboard.writeText(text);
        setCopied(true);
      }
      setManual(false);
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') return;
      setManual(true);
    }
  }

  return <>
    <div className="ph-actions">
      <button type="button" onClick={share}>
        <FontAwesomeIcon icon={native ? faArrowUpFromBracket : copied ? faCheck : faCopy} />
        {native ? 'Share' : copied ? 'Copied' : 'Copy text'}
      </button>
      <button type="button" onClick={onRetry}><FontAwesomeIcon icon={faRotateRight} />Try again</button>
      {image && <a href={image.url} download={image.file.name} aria-label="Save image" title="Save image">
        <FontAwesomeIcon icon={faDownload} />Save
      </a>}
    </div>
    {manual && <textarea readOnly autoFocus aria-label="Select and copy the answer" rows={4}
      value={text} onFocus={e => e.target.select()} />}
  </>;
}
