import { useEffect } from 'react';

/**
 * Warns the user before leaving or refreshing the browser tab when unsaved form edits exist.
 */
export function useUnsavedChanges(isDirty, message = 'You have unsaved changes. Leave without saving?') {
  useEffect(() => {
    if (!isDirty) return;

    const handleBeforeUnload = (e) => {
      e.preventDefault();
      e.returnValue = message;
      return message;
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isDirty, message]);
}
