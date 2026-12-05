import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { I18nProvider } from '../../../i18n/I18nContext';
import { PET_STORAGE_KEY } from '../petStorage';
import { StudioPetOverlay, type StudioPetEvent } from '../StudioPetOverlay';

function renderPet(props: { suppressed?: boolean; petEvent?: StudioPetEvent | null } = {}) {
  return render(
    <I18nProvider>
      <StudioPetOverlay {...props} />
    </I18nProvider>
  );
}

describe('StudioPetOverlay', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('uses pointer-events-none on the fullscreen container and pointer-events-auto on the mascot', () => {
    renderPet();
    const overlay = screen.getByTestId('studio-pet-overlay');
    const mascot = screen.getByTestId('studio-pet-mascot');

    expect(overlay.className).toContain('pointer-events-none');
    expect(overlay.className).toContain('z-[45]');
    expect(mascot.className).toContain('pointer-events-auto');
  });

  it('suppresses the overlay completely while a modal is open', () => {
    renderPet({ suppressed: true });
    expect(screen.queryByTestId('studio-pet-overlay')).not.toBeInTheDocument();
  });

  it('opens right-click context menu, toggles Stay/Roam, and persists state to localStorage', () => {
    renderPet();
    const mascot = screen.getByTestId('studio-pet-mascot');

    fireEvent.contextMenu(mascot, { clientX: 200, clientY: 300 });
    const menu = screen.getByRole('menu');
    expect(menu.className).toContain('pointer-events-auto');

    // Toggle Roam -> Stay (index 0 is Feed Onyx, index 1 is Stay/Roam)
    const stayBtn = screen.getAllByRole('menuitem')[1];
    fireEvent.click(stayBtn);

    const storedAfterStay = JSON.parse(window.localStorage.getItem(PET_STORAGE_KEY) || '{}');
    expect(storedAfterStay.mode).toBe('stay');
    expect(storedAfterStay.hidden).toBe(false);
    expect(typeof storedAfterStay.x).toBe('number');
    expect(typeof storedAfterStay.y).toBe('number');

    // Feed Onyx via context menu (should close menu cleanly)
    fireEvent.contextMenu(mascot, { clientX: 200, clientY: 300 });
    const feedBtn = screen.getAllByRole('menuitem')[0];
    fireEvent.click(feedBtn);
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();

    // Hide pet via context menu (index 3)
    fireEvent.contextMenu(mascot, { clientX: 200, clientY: 300 });
    const hideBtn = screen.getAllByRole('menuitem')[3];
    fireEvent.click(hideBtn);

    expect(screen.queryByTestId('studio-pet-mascot')).not.toBeInTheDocument();
    const storedAfterHide = JSON.parse(window.localStorage.getItem(PET_STORAGE_KEY) || '{}');
    expect(storedAfterHide.hidden).toBe(true);
  });

  it('shows speech bubble immediately on user-triggered copy-success and copy-error events', () => {
    const { rerender } = renderPet({ petEvent: null });

    rerender(
      <I18nProvider>
        <StudioPetOverlay petEvent={{ type: 'copy-success', nonce: 1 }} />
      </I18nProvider>
    );
    expect(screen.getByTestId('studio-pet-bubble')).toBeInTheDocument();

    rerender(
      <I18nProvider>
        <StudioPetOverlay petEvent={{ type: 'copy-error', nonce: 2 }} />
      </I18nProvider>
    );
    expect(screen.getByTestId('studio-pet-bubble')).toBeInTheDocument();

    rerender(
      <I18nProvider>
        <StudioPetOverlay petEvent={{ type: 'low-contrast', nonce: 3 }} />
      </I18nProvider>
    );
    expect(screen.getByTestId('studio-pet-bubble')).toBeInTheDocument();
  });
});
