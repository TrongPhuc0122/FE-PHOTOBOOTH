import { CanDeactivateFn } from '@angular/router';

export interface ResetParamsOnDeactivate {
  resetParams: () => void;
}

export const resetParamsGuard: CanDeactivateFn<ResetParamsOnDeactivate> = (
  component: ResetParamsOnDeactivate,
  currentRoute,
  currentState,
  nextState
) => {
  component?.resetParams?.();
  return true;
};
