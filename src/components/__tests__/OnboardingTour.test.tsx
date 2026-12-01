import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { I18nProvider } from '../../i18n/I18nContext';
import { OnboardingTour } from '../OnboardingTour';

describe('OnboardingTour', () => {
  it('walks through welcome card and all 7 spotlight steps, supporting Back and Done', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    const onBeforeStep = vi.fn();

    render(
      <I18nProvider>
        <OnboardingTour open startAtWelcome onClose={onClose} onBeforeStep={onBeforeStep} />
      </I18nProvider>
    );

    const dialog = screen.getByTestId('onboarding-tour');
    expect(dialog).toHaveAttribute('data-tour-step', 'welcome');

    await user.click(screen.getByRole('button', { name: /Start Tour|Mulai Tur/i }));
    expect(dialog).toHaveAttribute('data-tour-step', 'control-panel');
    expect(onBeforeStep).toHaveBeenCalledWith('control-panel');

    await user.click(screen.getByRole('button', { name: /Next|Lanjut/i }));
    expect(dialog).toHaveAttribute('data-tour-step', 'component-composer');

    await user.click(screen.getByRole('button', { name: /Back|Kembali/i }));
    expect(dialog).toHaveAttribute('data-tour-step', 'control-panel');

    await user.click(screen.getByRole('button', { name: /Next|Lanjut/i }));
    await user.click(screen.getByRole('button', { name: /Next|Lanjut/i }));
    expect(dialog).toHaveAttribute('data-tour-step', 'component-panel');
    expect(onBeforeStep).toHaveBeenCalledWith('component-panel');

    await user.click(screen.getByRole('button', { name: /Next|Lanjut/i }));
    expect(dialog).toHaveAttribute('data-tour-step', 'preview-toolbar');

    await user.click(screen.getByRole('button', { name: /Next|Lanjut/i }));
    expect(dialog).toHaveAttribute('data-tour-step', 'preview-message-bar');

    await user.click(screen.getByRole('button', { name: /Next|Lanjut/i }));
    expect(dialog).toHaveAttribute('data-tour-step', 'copy-css');

    await user.click(screen.getByRole('button', { name: /Next|Lanjut/i }));
    expect(dialog).toHaveAttribute('data-tour-step', 'header-tools');

    await user.click(screen.getByRole('button', { name: /Done|Selesai/i }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('supports keyboard navigation (ArrowRight, ArrowLeft, Escape) and replay mode', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();

    render(
      <I18nProvider>
        <OnboardingTour open startAtWelcome={false} onClose={onClose} />
      </I18nProvider>
    );

    const dialog = screen.getByTestId('onboarding-tour');
    expect(dialog).toHaveAttribute('data-tour-step', 'control-panel');

    await user.keyboard('{ArrowRight}');
    expect(dialog).toHaveAttribute('data-tour-step', 'component-composer');

    await user.keyboard('{ArrowLeft}');
    expect(dialog).toHaveAttribute('data-tour-step', 'control-panel');

    await user.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
