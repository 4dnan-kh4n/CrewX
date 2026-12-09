import React from 'react';

const paths = {
  upRight: 'M5 19 19 5 M7 5h12v12',
  right: 'M4 12h16 M14 6l6 6-6 6',
  left: 'M20 12H4 M10 6l-6 6 6 6',
  down: 'M12 4v16 M6 14l6 6 6-6',
  up: 'M12 20V4 M6 10l6-6 6 6',
};
export default function Arrow({ direction = 'upRight' }) {
  return <svg className="arrow-icon" aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={paths[direction]}/></svg>;
}
