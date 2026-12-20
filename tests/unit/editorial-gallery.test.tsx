import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { EditorialGallery } from '@/components/gallery/EditorialGallery';
import { BODHGAYA_PROPERTY } from '@/data/properties/bodhgaya';
import { DHANBAD_PROPERTY } from '@/data/properties/dhanbad';

describe('EditorialGallery (Public Gallery)', () => {
  it('renders pointed dome with BODHGAYA/DHANBAD toggle, 3 marquee sections without category UI, and opens/closes lightbox', () => {
    const { container } = render(
      <EditorialGallery
        initialProperties={[BODHGAYA_PROPERTY, DHANBAD_PROPERTY]}
        scope="all"
      />
    );

    // Property toggle inside central dome
    const bodhgayaTabs = screen.getAllByRole('tab', { name: 'BODHGAYA' });
    const dhanbadTabs = screen.getAllByRole('tab', { name: 'DHANBAD' });
    expect(bodhgayaTabs[0]).toHaveAttribute('aria-selected', 'true');
    expect(screen.getAllByText(/Hathiyar, Bodhgaya/i).length).toBeGreaterThan(0);

    // Exactly 9 dome images for Bodhgaya
    const bgDomeNodes = container.querySelectorAll('[data-dome-node]');
    expect(bgDomeNodes.length).toBe(9);
    const bgSrcs = Array.from(bgDomeNodes).map((n) =>
      n.querySelector('img')?.getAttribute('src')
    );

    // Switch to Dhanbad and verify 9 Dhanbad dome images replace Bodhgaya's
    fireEvent.click(dhanbadTabs[0]!);
    expect(dhanbadTabs[0]).toHaveAttribute('aria-selected', 'true');
    expect(screen.getAllByText(/Gobindpur, Dhanbad/i).length).toBeGreaterThan(0);
    const dbDomeNodes = container.querySelectorAll('[data-dome-node]');
    expect(dbDomeNodes.length).toBe(9);
    const dbSrcs = Array.from(dbDomeNodes).map((n) =>
      n.querySelector('img')?.getAttribute('src')
    );
    expect(dbSrcs).not.toEqual(bgSrcs);

    // Verify no public category filter UI
    expect(screen.queryByRole('group', { name: /Filter by category/i })).not.toBeInTheDocument();

    // Verify 3 horizontal marquee sections with alternating directions
    const rows = container.querySelectorAll('[data-direction]');
    expect(rows.length).toBe(3);
    expect(rows[0]).toHaveAttribute('data-direction', 'rtl');
    expect(rows[1]).toHaveAttribute('data-direction', 'ltr');
    expect(rows[2]).toHaveAttribute('data-direction', 'rtl');

    // Open lightbox on first photograph
    const openBtns = screen.getAllByRole('button', { name: /Open photograph:/i });
    expect(openBtns.length).toBeGreaterThan(0);
    fireEvent.click(openBtns[0]!);

    const dialog = screen.getByRole('dialog', { name: 'Gallery image viewer' });
    expect(dialog).toBeInTheDocument();

    // Close via Escape
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(
      screen.queryByRole('dialog', { name: 'Gallery image viewer' })
    ).not.toBeInTheDocument();
  });

  it('shows empty state when no published images exist', () => {
    const emptyBg = { ...BODHGAYA_PROPERTY, gallery: [] };
    const emptyDb = { ...DHANBAD_PROPERTY, gallery: [] };
    render(<EditorialGallery initialProperties={[emptyBg, emptyDb]} scope="all" />);
    expect(
      screen.getByRole('heading', { name: /No photographs published yet/i })
    ).toBeInTheDocument();
  });
});
