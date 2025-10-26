// src/signal.ts

import type { Dependency, Listener, Signal, Computed, CleanupFn } from './types';

// Global stack to track the currently running effect (side effect).
// If a signal is read while an effect is running, that signal registers the effect as a dependency.
let currentEffect: Listener | null = null;

// A map from a signal's getter function to its set of dependent listeners (effects).
// This is the core dependency graph.
const dependencies = new WeakMap<Function, Dependency>();

/**
 * Called when a signal is read (get).
 * If there is a current active effect, it registers the effect as a dependency of the signal.
 * @param signalGetter - The signal's getter function
 */
const track = (signalGetter: Function) => {
    if (currentEffect) {
        // Get or initialize the dependency map entry
        let dep = dependencies.get(signalGetter);
        if (!dep) {
            dep = new Set();
            dependencies.set(signalGetter, dep);
        }
        // Register the current effect as a listener
        dep.add(currentEffect);
    }
};

/**
 * Called when a signal is mutated (set).
 * Executes all dependent effects (listeners).
 * @param signalGetter - The signal's getter function
 */
const trigger = (signalGetter: Function) => {
    const dep = dependencies.get(signalGetter);
    if (dep) {
        // Run all dependent effects immediately
        dep.forEach(effect => effect());
    }
};

/**
 * Creates a readable and writable signal.
 * @param initialValue - The initial value of the state
 * @returns A tuple of [getter, setter]
 */
export function createSignal<T>(initialValue: T): Signal<T> {
    let value = initialValue;

    // The reader function (getter)
    const getter = (): T => {
        // Track dependency when the getter is called
        track(getter);
        return value;
    };

    // The writer function (setter)
    const setter = (newValue: T) => {
        if (newValue !== value) {
            value = newValue;
            // Trigger dependent effects when the value changes
            trigger(getter);
        }
    };

    return [getter, setter];
}

/**
 * Creates a side effect that automatically re-runs when any signal it reads changes.
 * @param callback - The function to execute as a side effect
 * @returns A cleanup function to stop the effect (Cleanup logic is for future implementation)
 */
export function createEffect(callback: Listener): CleanupFn {
    // Defines the effect's execution wrapper
    const executeEffect = () => {
        // Set the current effect to track dependencies
        currentEffect = executeEffect;
        
        // Execute the side effect
        try {
            callback();
        } finally {
            // Reset the current effect after execution
            currentEffect = null;
        }
    };

    // Initial execution to establish dependencies
    executeEffect();

    // The cleanup logic is skipped in this MVP.
    return () => console.warn("Cleanup logic is not implemented in this MVP.");
}

/**
 * Creates a read-only signal that automatically re-calculates when its dependencies change.
 * This implementation ensures the computed callback runs only once on definition.
 * @param callback - A function that reads signals and returns the computed value
 * @returns A read-only getter function
 */
export function computed<T>(callback: () => T): Computed<T> {
    
    // The current calculated result
    let currentValue: T; 
    
    // A dummy signal used ONLY to notify dependent effects when the computed value changes
    const [getter, setter] = createSignal<T>(undefined as unknown as T); 

    // An effect that tracks dependencies and updates the value
    createEffect(() => {
        // Calculate the new value (This is where the calculation count increments)
        const newValue = callback();
        
        // Only update and trigger if the value has actually changed
        if (newValue !== currentValue) {
            currentValue = newValue;
            setter(newValue); // Triggers dependent effects of the computed signal
        }
    });

    // Expose the getter: it triggers tracking for its own dependencies but returns the cached value.
    return () => {
        getter(); // Call the dummy getter to enable dependency tracking for effects reading this computed signal
        return currentValue;
    };
}