import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { I18nextProvider } from 'react-i18next';
import i18n from '@/i18n';
import AICropAdvisor from '@/components/AICropAdvisor';
import DiseaseScanner from '@/pages/DiseaseScanner';
import CommunityForum from '@/pages/CommunityForum';
import CropCalendar from '@/pages/CropCalendar';
import PageSkeleton from '@/components/PageSkeleton';

vi.mock('@/hooks/useAuth', () => ({
  useAuth: () => ({
    user: null,
    profile: null,
    isGuest: true,
    isAuthenticated: false,
    loading: false,
  }),
}));

const renderWithProviders = (ui: React.ReactElement) =>
  render(
    <I18nextProvider i18n={i18n}>
      <MemoryRouter>{ui}</MemoryRouter>
    </I18nextProvider>
  );

describe('Harvestia New Features Smoke & Interaction Tests', () => {
  it('renders AICropAdvisor with live advice cards', () => {
    renderWithProviders(
      <AICropAdvisor
        weather={{ date: '2026-12-15', T2M: 29.5, RH2M: 88 }}
        soilMoisture={null}
        precipitation={null}
        loading={false}
        onRefresh={vi.fn()}
      />,
    );
    expect(screen.getByText(/High recent relative humidity/)).toBeInTheDocument();
    expect(screen.queryByText('Humidity (Air)')).not.toBeInTheDocument();
  });

  it('renders DiseaseScanner upload area', () => {
    renderWithProviders(<DiseaseScanner />);
    expect(screen.getByText(/Disease Scanner/i)).toBeInTheDocument();
  });

  it('renders CommunityForum and allows creating a post', () => {
    renderWithProviders(<CommunityForum />);
    const titleInput = screen.getByPlaceholderText(/শিরোনাম/);
    const bodyInput = screen.getByPlaceholderText(/বিস্তারিত লিখুন/);
    fireEvent.change(titleInput, { target: { value: 'টেস্ট পোস্ট' } });
    fireEvent.change(bodyInput, { target: { value: 'এটি একটি টেস্ট পোস্ট' } });
    fireEvent.click(screen.getByRole('button', { name: /পোস্ট করুন/ }));
    expect(screen.getByText('টেস্ট পোস্ট')).toBeInTheDocument();
  });

  it('renders CropCalendar and allows adding a reminder', () => {
    renderWithProviders(<CropCalendar />);
    const remInput = screen.getByPlaceholderText(/কাজের বিবরণ/);
    fireEvent.change(remInput, { target: { value: 'সেচ দেওয়া' } });
    fireEvent.submit(remInput.closest('form')!);
    expect(screen.getByText('সেচ দেওয়া')).toBeInTheDocument();
  });

  it('renders PageSkeleton without crashing', () => {
    const { container } = render(<PageSkeleton />);
    expect(container.firstChild).toBeTruthy();
  });
});
