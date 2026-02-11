import { useState, useCallback } from 'react';

interface ConfirmDialogState {
  isOpen: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  variant: 'danger' | 'warning' | 'info';
  onConfirm: () => void;
}

const defaultState: ConfirmDialogState = {
  isOpen: false,
  title: '',
  message: '',
  confirmLabel: 'Confirm',
  variant: 'info',
  onConfirm: () => {},
};

/**
 * Hook to manage ConfirmDialog state — replaces window.confirm() usage.
 *
 * Usage:
 *   const { dialogProps, showConfirm } = useConfirmDialog();
 *   showConfirm({ title, message, onConfirm, ... });
 *   <ConfirmDialog {...dialogProps} />
 */
export function useConfirmDialog() {
  const [state, setState] = useState<ConfirmDialogState>(defaultState);

  const showConfirm = useCallback(
    (opts: Omit<ConfirmDialogState, 'isOpen'>) => {
      setState({ ...opts, isOpen: true });
    },
    []
  );

  const close = useCallback(() => {
    setState(defaultState);
  }, []);

  return {
    dialogProps: {
      isOpen: state.isOpen,
      title: state.title,
      message: state.message,
      confirmLabel: state.confirmLabel,
      variant: state.variant,
      onConfirm: () => {
        state.onConfirm();
        close();
      },
      onCancel: close,
    },
    showConfirm,
  };
}
