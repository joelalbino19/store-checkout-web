import '@testing-library/jest-dom';

Object.assign(HTMLDialogElement.prototype, {
  showModal(this: HTMLDialogElement) {
    this.open = true;
  },
  close(this: HTMLDialogElement) {
    this.open = false;
  },
});

window.scrollTo = jest.fn();

Object.defineProperty(globalThis, 'crypto', {
  value: { randomUUID: () => '00000000-0000-4000-8000-000000000001' },
});

beforeEach(() => localStorage.clear());
