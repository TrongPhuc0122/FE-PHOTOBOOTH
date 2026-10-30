import { CanDeactivateFn, UrlTree } from '@angular/router';
import { Observable } from 'rxjs';

type CanDeactivateType =
  | Observable<boolean | UrlTree>
  | Promise<boolean | UrlTree>
  | boolean
  | UrlTree;

export interface CanComponentDeactivate {
  canDeactivate: () => CanDeactivateType;
}

export const canDeactiveGuard: CanDeactivateFn<CanComponentDeactivate> = (
  component: CanComponentDeactivate,
  currentRoute,
  currentState,
  nextState
): CanDeactivateType => {
  return component.canDeactivate ? component.canDeactivate() : true;
};
