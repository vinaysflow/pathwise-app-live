/**
 * Tests for InputDialog component
 * @vitest-environment jsdom
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import InputDialog from '../../src/components/ui/InputDialog';

describe('InputDialog', () => {
  const defaultProps = {
    isOpen: true,
    title: 'Enter Value',
    message: 'Please type something',
    placeholder: 'Type here...',
    onSubmit: vi.fn(),
    onCancel: vi.fn(),
  };

  beforeEach(() => {
    defaultProps.onSubmit.mockClear();
    defaultProps.onCancel.mockClear();
  });

  it('renders when isOpen is true', () => {
    render(<InputDialog {...defaultProps} />);
    expect(screen.getByText('Enter Value')).toBeInTheDocument();
    expect(screen.getByText('Please type something')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Type here...')).toBeInTheDocument();
  });

  it('does not render when isOpen is false', () => {
    render(<InputDialog {...defaultProps} isOpen={false} />);
    expect(screen.queryByText('Enter Value')).not.toBeInTheDocument();
  });

  it('calls onSubmit with trimmed value on submit', () => {
    render(<InputDialog {...defaultProps} />);
    const input = screen.getByPlaceholderText('Type here...');
    fireEvent.change(input, { target: { value: '  hello  ' } });
    fireEvent.click(screen.getByText('Submit'));
    expect(defaultProps.onSubmit).toHaveBeenCalledWith('hello');
  });

  it('does not submit empty value', () => {
    render(<InputDialog {...defaultProps} />);
    fireEvent.click(screen.getByText('Submit'));
    expect(defaultProps.onSubmit).not.toHaveBeenCalled();
  });

  it('submit button is disabled when input is empty', () => {
    render(<InputDialog {...defaultProps} />);
    expect(screen.getByText('Submit')).toBeDisabled();
  });

  it('submit button is enabled when input has value', () => {
    render(<InputDialog {...defaultProps} />);
    const input = screen.getByPlaceholderText('Type here...');
    fireEvent.change(input, { target: { value: 'test' } });
    expect(screen.getByText('Submit')).not.toBeDisabled();
  });

  it('calls onCancel when cancel button is clicked', () => {
    render(<InputDialog {...defaultProps} />);
    fireEvent.click(screen.getByText('Cancel'));
    expect(defaultProps.onCancel).toHaveBeenCalledTimes(1);
  });

  it('calls onCancel on Escape key', () => {
    render(<InputDialog {...defaultProps} />);
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(defaultProps.onCancel).toHaveBeenCalledTimes(1);
  });

  it('submits on Enter key when input has value', () => {
    render(<InputDialog {...defaultProps} />);
    const input = screen.getByPlaceholderText('Type here...');
    fireEvent.change(input, { target: { value: 'test' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(defaultProps.onSubmit).toHaveBeenCalledWith('test');
  });
});
