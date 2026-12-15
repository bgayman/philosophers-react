import React from 'react';
import { getColorForUUID } from '../colorForUUID';
import { Voice } from './voices';

export default function Avatar({ voice }: { voice: Voice }) {
  return <span className="ph-avatar" aria-hidden="true" style={{ backgroundColor: getColorForUUID(voice.id) }}>
    <img src={voice.portrait} alt="" loading="lazy" />
  </span>;
}
