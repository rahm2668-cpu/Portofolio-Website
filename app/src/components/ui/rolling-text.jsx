import React from 'react';

export function RollingText({children}) {
  const text = String(children);
  return (
    <span className="rolling-text" aria-label={text}>
      <span className="rolling-text-track" aria-hidden="true">
        {[...text].map((char, index) => (
          <span
            key={index}
            className="rolling-char"
            style={{'--char-i': index}}
          >
            {char === ' ' ? '\u00A0' : char}
          </span>
        ))}
      </span>
    </span>
  );
}
