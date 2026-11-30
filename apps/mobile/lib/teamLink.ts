import { WEB_URL } from "./config";

export const teamLink = (code: string, baseUrl = WEB_URL) => `${baseUrl.replace(/\/$/, "")}/join/${code}`;

export const shareMessage = (name: string, link: string) => `Sumate a ${name} en Potrero: ${link}`;

export const whatsappUrl = (message: string) => `https://wa.me/?text=${encodeURIComponent(message)}`;
