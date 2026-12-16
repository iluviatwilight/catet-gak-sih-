"use client";

export interface PopupPayload {
  title: string;
  message?: string;
  tone?: "pink" | "blue" | "celebrate";
  celebrate?: boolean;
}

export function triggerPopup(payload: PopupPayload): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent<PopupPayload>("catet:popup", { detail: payload })
  );
}