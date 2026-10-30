import { computed, inject, Injectable, signal } from '@angular/core';
import { initializeApp } from '@angular/fire/app';
import {
  getMessaging,
  getToken,
  MessagePayload,
  Messaging,
  onMessage,
} from '@angular/fire/messaging';
import {
  distinctUntilChanged,
  EMPTY,
  filter,
  from,
  interval,
  map,
  Observable,
  of,
  Subject,
  switchMap,
  tap,
} from 'rxjs';
import { MatSnackBar, MatSnackBarRef } from '@angular/material/snack-bar';
import { NotifPromptComponent } from '../components/notif-prompt.component';
import { FIREBASE_CONFIG } from '../tokens';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

@Injectable({
  providedIn: 'root',
})
export class FirebaseMessagingService {
  private readonly _snackbar = inject(MatSnackBar);
  private readonly _firebaseConfig = inject(FIREBASE_CONFIG);
  private readonly _notifChannel = new BroadcastChannel(
    'firebase-messaging-sw'
  );

  private readonly _messageSubject = new Subject<MessagePayload>();

  readonly message$ = this._messageSubject.asObservable();

  private _deferredPrompt: any = null;

  private _fcmToken = signal<string>('');

  get fcmToken() {
    return this._fcmToken.asReadonly();
  }

  get isInitialized() {
    return computed(() => !!this.fcmToken());
  }

  get isPushNotificationSupported() {
    return typeof Notification !== 'undefined';
  }

  private readonly _isNotifPermissionGranted = signal<boolean>(
    this.isPushNotificationSupported && Notification.permission === 'granted'
  );
  get isNotifPermissionGranted() {
    return this._isNotifPermissionGranted.asReadonly();
  }

  constructor() {
    this.openPwaPrompt();
    this.registerNotificationPermissionListner();
  }

  initialize(): Observable<string> {
    if (this.isInitialized()) return of(this.fcmToken());

    try {
      const isNotifPermissionGranted = Notification.permission === 'granted';

      const fcmToken$ = isNotifPermissionGranted
        ? this.initializeFirebaseApp()
        : from(Notification.requestPermission()).pipe(
            map((permission) => permission === 'granted'),
            switchMap((isPermitted) => {
              if (isPermitted) return this.initializeFirebaseApp();
              else {
                console.warn('Notification is not permitted!');
                return EMPTY;
              }
            })
          );

      fcmToken$.pipe(filter(Boolean)).subscribe((token) => {
        this._fcmToken.set(token);
      });

      return fcmToken$;
    } catch (error: any) {
      alert(
        `Notification Serivce --> Initialize --> ${
          error?.message || error?.toString() || 'Unknown error'
        }`
      );

      return of('');
    }
  }

  promptPwaInstaller(): Observable<boolean> {
    if (this._deferredPrompt) {
      this._deferredPrompt.prompt();
      return from(this._deferredPrompt.userChoice).pipe(
        tap(() => (this._deferredPrompt = null)),
        map((choiceResult: any) => choiceResult.outcome === 'accepted')
      );
    }
    return of(false);
  }

  //#region Private methods
  private openPwaPrompt() {
    // Check if the app is already installed
    // If the app is already installed, do not show the prompt
    if (this.isAppInstalled()) return;

    if (
      navigator.userAgent.indexOf('Safari') !== -1 &&
      navigator.userAgent.indexOf('Chrome') === -1
    ) {
      // The device is using Safari
      //Defer prompt component creation to avoid circular injection
      setTimeout(() => this.openPwaPromptPopup());
    } else {
      // The device is not using Safari
      // Show the popup request install
      window.addEventListener('beforeinstallprompt', (e) => {
        // Store the event to mark the app can be launched
        this._deferredPrompt = e;

        //Defer prompt component creation to avoid circular injection
        setTimeout(() => this.openPwaPromptPopup());
      });
    }
  }

  private isAppInstalled(): boolean {
    return window.matchMedia('(display-mode: standalone)').matches;
  }

  private openPwaPromptPopup(): MatSnackBarRef<NotifPromptComponent> {
    return this._snackbar.openFromComponent(NotifPromptComponent, {
      horizontalPosition: 'left',
      panelClass: ['*:!rounded-3xl', 'notif-prompt'],
    });
  }

  private emitNotif(payload: MessagePayload): void {
    this._messageSubject.next({
      ...payload,
      data: { ...payload.data, id: new Date().getTime().toString() },
    });
  }

  private initializeFirebaseApp(): Observable<string> {
    const app = initializeApp(this._firebaseConfig);
    const messaging = getMessaging(app);

    this.registerMessageEmitter(messaging);

    return from(
      getToken(messaging, {
        vapidKey: this._firebaseConfig.vapidKey,
      })
    );
  }

  private registerMessageEmitter(messaging: Messaging): void {
    onMessage(messaging, (payload) => {
      this.emitNotif(payload);
    });

    this._notifChannel.onmessage = (event) => {
      this.emitNotif(event.data);
    };
  }

  private registerNotificationPermissionListner(): void {
    interval(1000)
      .pipe(
        takeUntilDestroyed(),
        filter(() => this.isPushNotificationSupported),
        map(() => Notification.permission === 'granted'),
        distinctUntilChanged()
      )
      .subscribe((isPermitted) => {
        this._isNotifPermissionGranted.set(isPermitted);
      });
  }
  //#endregion
}
