import toast from 'react-hot-toast';

/**
 * Asks a yes/no question in a toast instead of the browser's confirm() dialog.
 * Resolves to true (confirmed) or false (cancelled).
 */
export function confirmToast(message, confirmLabel = 'Delete') {
  return new Promise((resolve) => {
    const answer = (id, value) => {
      toast.dismiss(id);
      resolve(value);
    };

    toast.custom(
      (t) => (
        <div className={`confirm-toast ${t.visible ? 'confirm-toast-in' : 'confirm-toast-out'}`} role="alertdialog">
          <p>{message}</p>
          <div className="confirm-toast-actions">
            <button className="btn btn-secondary btn-sm" onClick={() => answer(t.id, false)}>Cancel</button>
            <button className="btn btn-danger-solid btn-sm" onClick={() => answer(t.id, true)}>{confirmLabel}</button>
          </div>
        </div>
      ),
      { duration: Infinity, position: 'top-center' }
    );
  });
}
