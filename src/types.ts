// src/types.ts

// The callback function for a side effect that runs on change
export type EffectCallback = () => void;

// A listener function that runs when a signal is mutated
export type Listener = () => void;

// A Set of listeners/effects that depend on a specific signal
export type Dependency = Set<Listener>;

// A Signal is a tuple of [getter, setter]
export type Signal<T> = [() => T, (newValue: T) => void];

// A Computed signal is read-only (just the getter function)
export type Computed<T> = () => T;

// A function to stop/cleanup the effect (for future implementation)
export interface CleanupFn {
    (): void;
}