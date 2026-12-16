"use client";

export type PopupTone = "pink" | "blue" | "celebrate";

export interface PopupPayload {
  title: string;
  message?: string;
  tone?: PopupTone;
  celebrate?: boolean;
}

export function triggerPopup(payload: PopupPayload): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent<PopupPayload>("catet:popup", { detail: payload })
  );
}