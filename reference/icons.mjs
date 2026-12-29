const shapes={
  calendar:'M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2ZM7 3v4M17 3v4M3 10h18M7 14h1m3 0h1m3 0h1M7 17h1m3 0h1',
  download:'M12 3v12m-5-5 5 5 5-5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4',
  undo:'M4 4v6h6M4.3 10a8 8 0 1 1 .7 7',
  info:'M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 0 1 19 0ZM12 11v5m0-9v.3',
  next:'m9 5 7 7-7 7',
  x:'M6 6l12 12M6 18 18 6',
  in:'M19 5 5 19M5 8v11h11',
  out:'M5 19 19 5M8 5h11v11',
  check:'m4 12 5 5L20 6',
  saved:'m8 12 3 3 5-6M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 0 1 19 0Z',
  relaxed:'M5 10h14v7a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4zm14 2h1a3 3 0 0 1 0 6h-1M8 7c-2-2 1-2 0-4m4 4c-2-2 1-2 0-4m4 4c-2-2 1-2 0-4',
  balance:'M12 3v17M7 21h10M3 7l9-2 9 2M5 7l-4 8q4 4 8 0ZM19 7l-4 8q4 4 8 0Z',
  lean:'M3 20 17 6m-6 0h6v6m3-1v8h-8m8 0-3-3',
  food:'M5 3v5m3-5v5m3-5v5q0 4-3 4v9m0-9q-3 0-3-4M19 3q-5 3-5 11h5m0-11v18',
  leisure:'M5 21h14a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2ZM9 7V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v3M7 7v14M17 7v14',
  shopping:'M5 7h14l2 14H3ZM8 10V7a4 4 0 0 1 8 0v3',
  shield:'m12 2 8 3v6q0 7-8 11-8-4-8-11V5zm-4 9 3 3 5-5'
};
export function icon(id) {
  return '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="'+shapes[id]+'"/></svg>';
}
