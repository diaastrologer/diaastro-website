import React from 'react';
import { chartShapes, formatDegree, SIGNS } from './chartShapes';

export default function Chart({ style, varga, retrograde, title }) {
  const { lines, texts } = chartShapes(style, varga, retrograde);
  const summary = varga.values
    ? varga.values.map((v, s) => `${SIGNS[s]} ${v} points`).join(', ')
    : Object.entries(varga.planets).map(([p, s]) => `${p} in ${SIGNS[s]}${varga.degrees?.[p] === undefined ? '' : ` at ${formatDegree(varga.degrees[p])}`}`).join(', ');
  return (
    <svg className="k-chart" viewBox="-2 -2 404 404" role="img" aria-label={`${title}. Ascendant ${SIGNS[varga.ascendant]}. ${summary}`}>
      {lines.map(([x1, y1, x2, y2], i) => <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} />)}
      {texts.map((t, i) => (
        <text key={i} x={t.x} y={t.y} fontSize={t.size} textAnchor="middle" dominantBaseline="middle"
          className={t.muted ? 'muted' : ''}>{t.t}</text>
      ))}
    </svg>
  );
}
