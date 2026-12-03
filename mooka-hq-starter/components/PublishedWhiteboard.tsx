'use client';

import { useRef } from 'react';
import type { CSSProperties } from 'react';
import type { PublishedBoard } from '../lib/published-board';
import './published-whiteboard.css';

export function PublishedWhiteboard({ board }: { board: PublishedBoard }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const maxSize = board.message.length > 165 ? 11 : board.message.length > 95 ? 14 : 17;
  const size = Math.min(maxSize, board.fontSize * .52);

  return (
    <>
      <button
        ref={opener}
        type="button"
        className="hq-published-board"
        aria-label="Read the HQ noticeboard"
        aria-haspopup="dialog"
        onClick={() => dialog.current?.showModal()}
      >
        <span
          className="hq-published-board__writing"
          aria-hidden="true"
          style={{ color: board.ink, '--marker-size': size + 'cqw' } as CSSProperties}
        >
          {board.message}
        </span>
      </button>
      <dialog
        ref={dialog}
        className="hq-published-board__dialog"
        aria-label="HQ noticeboard"
        onClose={() => opener.current?.focus()}
        onClick={(event) => {
          if (event.target === event.currentTarget) dialog.current?.close();
        }}
      >
        <article>
          <button type="button" onClick={() => dialog.current?.close()} autoFocus>Close</button>
          <h2>HQ noticeboard</h2>
          <p>{board.message}</p>
        </article>
      </dialog>
    </>
  );
}
