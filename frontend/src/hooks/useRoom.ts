import { useEffect, useState } from 'react';
import { api, ApiError } from '../api/client';
import type { Room } from '../api/types';

export type RoomLoadState =
  | { status: 'loading' }
  | { status: 'success'; room: Room }
  | { status: 'not-found' }
  | { status: 'error'; message: string };

type CompletedRoomState = Exclude<RoomLoadState, { status: 'loading' }>;

export function useRoom(roomId: string | undefined) {
  const parsedRoomId = Number(roomId);
  const isValidRoomId =
    roomId !== undefined &&
    /^[1-9]\d*$/.test(roomId) &&
    Number.isSafeInteger(parsedRoomId);
  const [retry, setRetry] = useState(0);
  const [roomState, setRoomState] = useState<{
    key: string;
    state: CompletedRoomState;
  } | null>(null);
  const requestKey = `${roomId ?? ''}:${retry}`;
  const state: RoomLoadState = !isValidRoomId
    ? { status: 'not-found' }
    : roomState?.key === requestKey
      ? roomState.state
      : { status: 'loading' };

  useEffect(() => {
    if (!isValidRoomId) return;

    const controller = new AbortController();
    let active = true;
    const key = requestKey;

    api
      .getRoom(parsedRoomId, controller.signal)
      .then((room) => {
        if (active) setRoomState({ key, state: { status: 'success', room } });
      })
      .catch((error: unknown) => {
        if (active && !controller.signal.aborted) {
          const state =
            error instanceof ApiError && error.status === 404
              ? { status: 'not-found' as const }
              : {
                  status: 'error' as const,
                  message:
                    error instanceof Error
                      ? error.message
                      : 'An unexpected error occurred.',
                };
          setRoomState({ key, state });
        }
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [isValidRoomId, parsedRoomId, requestKey]);

  return {
    state,
    retry: () => setRetry((attempt) => attempt + 1),
  };
}
