import { IMAGE_CONFIG } from '@angular/common';

export const provideImageConfig = () => ({
  provide: IMAGE_CONFIG,
  useValue: {
    disableImageSizeWarning: true,
    disableImageLazyLoadWarning: true,
  },
});
