import React, { useRef } from 'react';
import { fireEvent, render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { useNativeDialog } from '../useNativeDialog';

const Harness: React.FC<{ open: boolean; onClose: () => void }> = ({ open, onClose }) => {
  const ref = useRef<HTMLDialogElement | null>(null);
  useNativeDialog(ref, open, onClose);
  return <dialog ref={ref}>body</dialog>;
};

describe('useNativeDialog', () => {
  it('opens the dialog attribute when open=true and invokes onClose on native close event', () => {
    const onClose = vi.fn();
    const { container, rerender } = render(<Harness open={true} onClose={onClose} />);
    const dialog = container.querySelector('dialog')!;
    expect(dialog.hasAttribute('open')).toBe(true);

    fireEvent(dialog, new Event('close'));
    expect(onClose).toHaveBeenCalledTimes(1);

    rerender(<Harness open={false} onClose={onClose} />);
    expect(dialog.hasAttribute('open')).toBe(false);
  });
});
