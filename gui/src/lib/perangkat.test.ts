import { renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { useNamaPerangkat } from './perangkat';

describe('useNamaPerangkat', () => {
  it('memakai nama perangkat cadangan di luar runtime Tauri', async () => {
    const { result } = renderHook(() => useNamaPerangkat());
    await waitFor(() => expect(result.current).toBe('Perangkat ini'));
  });
});
