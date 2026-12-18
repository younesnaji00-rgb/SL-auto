'use client';

import * as React from 'react';

/**
 * The header row of the timeline step that wraps the current content (option
 * B, owner 2026-12-18): a desktop <StepTabs> portals its tab strip into it, so
 * the tabs take the place of the step title — the stepper above already names
 * the step. `null` outside a timeline step (phone step screen, other pages):
 * the strip then renders in place.
 */
export const StepHeaderSlotContext = React.createContext<HTMLElement | null>(null);
