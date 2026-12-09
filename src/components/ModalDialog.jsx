import React, { useId, useLayoutEffect, useRef } from 'react';

export default function ModalDialog({ title, onClose, children }) {
  const titleId = useId();
  const dialogRef = useRef(null);

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    const trigger = document.activeElement;
    dialog.showModal();
    return () => {
      dialog.close();
      if (trigger instanceof HTMLElement && trigger.isConnected) trigger.focus();
    };
  }, []);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      className="ops-dialog fixed inset-x-0 top-auto bottom-0 m-0 mx-auto h-fit w-full max-w-lg max-h-[90dvh] overflow-y-auto rounded-t-2xl border border-slate-200 bg-white p-5 text-slate-900 shadow-xl sm:inset-y-0 sm:my-auto sm:w-[calc(100%_-_2rem)] sm:rounded-xl sm:p-6"
    >
      <div className="mb-4 flex items-center justify-between gap-3 border-b border-slate-200 pb-3">
        <h2 id={titleId} className="text-lg font-bold">{title}</h2>
        <button type="button" autoFocus onClick={onClose} className="min-h-11 min-w-11 rounded-md px-2 text-sm font-semibold text-slate-700 hover:bg-slate-100">
          Tutup
        </button>
      </div>
      {children}
    </dialog>
  );
}