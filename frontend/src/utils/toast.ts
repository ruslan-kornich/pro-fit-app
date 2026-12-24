type ToastType = 'success' | 'error' | 'info';

interface ToastOptions {
  message: string;
  type?: ToastType;
  duration?: number;
}

const EXIT_DURATION_MS = 180;

const ICON_PATHS: Record<ToastType, string> = {
  success: 'm5.5 12.5 4.2 4.2 8.8-9.4',
  error: 'M12 6v7M12 17.5v.01',
  info: 'M12 11v6.5M12 6.5v.01',
};

const ICON_CLASSES: Record<ToastType, string> = {
  success: 'bg-emerald-500 text-white',
  error: 'bg-red-500 text-white',
  info: 'bg-white/20 text-white',
};

export function showToast({ message, type = 'info', duration = 3000 }: ToastOptions) {
  const toastElement = document.createElement('div');
  toastElement.setAttribute('role', type === 'error' ? 'alert' : 'status');
  toastElement.className =
    'fixed bottom-28 left-1/2 z-[70] flex w-max max-w-[calc(100%-2rem)] items-center gap-2.5 rounded-full bg-surface-900 py-2.5 pl-2.5 pr-5 text-sm font-semibold text-white shadow-float';

  const icon = document.createElement('span');
  icon.className = `flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${ICON_CLASSES[type]}`;
  icon.innerHTML = `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${ICON_PATHS[type]}"/></svg>`;

  const label = document.createElement('span');
  label.textContent = message;

  toastElement.append(icon, label);
  toastElement.style.transform = 'translateX(-50%)';
  document.body.appendChild(toastElement);

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!prefersReducedMotion) {
    toastElement.animate(
      [
        { transform: 'translateX(-50%) translateY(90px) scale(0.6)' },
        { transform: 'translateX(-50%) translateY(-5px) scale(1.02)', offset: 0.65 },
        { transform: 'translateX(-50%) translateY(0) scale(1)' },
      ],
      { duration: 420, easing: 'cubic-bezier(0.2, 0.8, 0.3, 1)' }
    );
  }

  setTimeout(() => {
    toastElement.style.transition = `opacity ${EXIT_DURATION_MS}ms`;
    toastElement.style.opacity = '0';
    setTimeout(() => toastElement.remove(), EXIT_DURATION_MS);
  }, duration);
}

export const toast = {
  success: (message: string) => showToast({ message, type: 'success' }),
  error: (message: string) => showToast({ message, type: 'error' }),
  info: (message: string) => showToast({ message, type: 'info' }),
};
