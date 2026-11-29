import type { ChatThemeConfig } from '../../types/theme';

export function buildExitKeyframes(
  exitStyle: NonNullable<ChatThemeConfig['animation']['exitStyle']>
): string {
  switch (exitStyle) {
    case 'none':
      return `@keyframes chatcraft-out {\n  from { opacity: 0; }\n  to { opacity: 0; }\n}`;
    case 'slide-up':
      return `@keyframes chatcraft-out {\n  from { opacity: 1; transform: translateY(0); }\n  to { opacity: 0; transform: translateY(-16px); }\n}`;
    case 'slide-down':
      return `@keyframes chatcraft-out {\n  from { opacity: 1; transform: translateY(0); }\n  to { opacity: 0; transform: translateY(16px); }\n}`;
    case 'slide-left':
      return `@keyframes chatcraft-out {\n  from { opacity: 1; transform: translateX(0); }\n  to { opacity: 0; transform: translateX(-28px); }\n}`;
    case 'slide-right':
      return `@keyframes chatcraft-out {\n  from { opacity: 1; transform: translateX(0); }\n  to { opacity: 0; transform: translateX(28px); }\n}`;
    case 'pop':
      return `@keyframes chatcraft-out {\n  0% { opacity: 1; transform: scale(1); }\n  32% { opacity: 1; transform: scale(1.06); }\n  100% { opacity: 0; transform: scale(0.8); }\n}`;
    case 'zoom-in':
      return `@keyframes chatcraft-out {\n  from { opacity: 1; transform: scale(1); }\n  to { opacity: 0; transform: scale(1.18); }\n}`;
    case 'zoom-out':
      return `@keyframes chatcraft-out {\n  from { opacity: 1; transform: scale(1); }\n  to { opacity: 0; transform: scale(0.75); }\n}`;
    case 'blur-out':
      return `@keyframes chatcraft-out {\n  from { opacity: 1; filter: blur(0); transform: translateY(0); }\n  to { opacity: 0; filter: blur(8px); transform: translateY(-4px); }\n}`;
    case 'flip-x':
      return `@keyframes chatcraft-out {\n  from { opacity: 1; transform: perspective(420px) rotateX(0deg); transform-origin: bottom center; }\n  to { opacity: 0; transform: perspective(420px) rotateX(55deg); transform-origin: bottom center; }\n}`;
    case 'wipe-left':
      return `@keyframes chatcraft-out {\n  from { opacity: 1; clip-path: inset(0 0 0 0); }\n  to { opacity: 0.2; clip-path: inset(0 100% 0 0); }\n}`;
    case 'fade':
    default:
      return `@keyframes chatcraft-out {\n  from { opacity: 1; }\n  to { opacity: 0; }\n}`;
  }
}

export function buildEntranceKeyframes(
  entrance: ChatThemeConfig['animation']['entrance']
): string {
  switch (entrance) {
    case 'fade':
      return `@keyframes chatcraft-in {\n  from { opacity: 0; }\n  to { opacity: 1; }\n}`;
    case 'slide-up':
      return `@keyframes chatcraft-in {\n  from { opacity: 0; transform: translateY(16px); }\n  to { opacity: 1; transform: translateY(0); }\n}`;
    case 'slide-down':
      return `@keyframes chatcraft-in {\n  from { opacity: 0; transform: translateY(-16px); }\n  to { opacity: 1; transform: translateY(0); }\n}`;
    case 'slide-left':
      return `@keyframes chatcraft-in {\n  from { opacity: 0; transform: translateX(28px); }\n  to { opacity: 1; transform: translateX(0); }\n}`;
    case 'slide-right':
      return `@keyframes chatcraft-in {\n  from { opacity: 0; transform: translateX(-28px); }\n  to { opacity: 1; transform: translateX(0); }\n}`;
    case 'pop':
      return `@keyframes chatcraft-in {\n  0% { opacity: 0; transform: scale(0.84); }\n  68% { opacity: 1; transform: scale(1.04); }\n  100% { opacity: 1; transform: scale(1); }\n}`;
    case 'zoom-in':
      return `@keyframes chatcraft-in {\n  from { opacity: 0; transform: scale(0.72); }\n  to { opacity: 1; transform: scale(1); }\n}`;
    case 'zoom-out':
      return `@keyframes chatcraft-in {\n  from { opacity: 0; transform: scale(1.16); }\n  to { opacity: 1; transform: scale(1); }\n}`;
    case 'blur-in':
      return `@keyframes chatcraft-in {\n  from { opacity: 0; filter: blur(8px); transform: translateY(4px); }\n  to { opacity: 1; filter: blur(0); transform: translateY(0); }\n}`;
    case 'flip-x':
      return `@keyframes chatcraft-in {\n  from { opacity: 0; transform: perspective(420px) rotateX(-55deg); transform-origin: top center; }\n  to { opacity: 1; transform: perspective(420px) rotateX(0deg); transform-origin: top center; }\n}`;
    case 'wipe-right':
      return `@keyframes chatcraft-in {\n  from { opacity: 0.4; clip-path: inset(0 100% 0 0); }\n  to { opacity: 1; clip-path: inset(0 0 0 0); }\n}`;
    case 'none':
    default:
      return '';
  }
}

export function getEntranceEasing(
  entrance: ChatThemeConfig['animation']['entrance'],
  easing?: ChatThemeConfig['animation']['easing']
): string {
  switch (easing) {
    case 'smooth':
      return 'cubic-bezier(0.22, 1, 0.36, 1)';
    case 'snappy':
      return 'cubic-bezier(0.16, 1, 0.3, 1)';
    case 'bouncy':
      return 'cubic-bezier(0.34, 1.56, 0.64, 1)';
    case 'linear':
      return 'linear';
    case 'auto':
    default:
      break;
  }
  switch (entrance) {
    case 'pop':
      return 'cubic-bezier(0.22, 1, 0.36, 1)';
    case 'slide-up':
    case 'slide-down':
    case 'slide-left':
    case 'slide-right':
    case 'zoom-in':
    case 'zoom-out':
    case 'flip-x':
    case 'wipe-right':
      return 'cubic-bezier(0.16, 1, 0.3, 1)';
    default:
      return 'ease-out';
  }
}
