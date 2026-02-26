import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

// Profile mock — grade will be overridden per test
const profileMock = { grade: '12' };
vi.mock('../../../hooks/useProfile', () => ({
  useProfile: () => ({ profile: profileMock, isLoading: false, reload: vi.fn() }),
}));

import Sidebar from '../Sidebar';

describe('Sidebar — Grade Awareness', () => {
  it('shows Explore + Goals for 9th graders', () => {
    profileMock.grade = '9th';
    render(<MemoryRouter><Sidebar /></MemoryRouter>);
    expect(screen.getByText('Explore')).toBeTruthy();
    expect(screen.getByText('My Goals')).toBeTruthy();
    expect(screen.queryByText('Applications')).toBeNull();
    expect(screen.queryByText('Essays')).toBeNull();
  });

  it('shows Applications + Essays for 12th graders', () => {
    profileMock.grade = '12';
    render(<MemoryRouter><Sidebar /></MemoryRouter>);
    expect(screen.getByText('Applications')).toBeTruthy();
    expect(screen.getByText('Essays')).toBeTruthy();
    expect(screen.queryByText('Explore')).toBeNull();
  });

  it('defaults to senior nav when grade is undefined', () => {
    profileMock.grade = undefined;
    render(<MemoryRouter><Sidebar /></MemoryRouter>);
    expect(screen.getByText('Applications')).toBeTruthy();
  });
});
