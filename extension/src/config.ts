import { API_URL } from '@global/config';

/** The site, for "Open The Compiler" links. */
export const SITE_URL = import.meta.env.VITE_SITE_URL;

/** The API host as a match pattern: the host permission in the manifest. */
export const API_ORIGINS = [
  `${new URL(API_URL).protocol}//${new URL(API_URL).hostname}/*`,
];

/** Starts the site's normal sign-in; the backend then sends you to the site. */
export const LOGIN_URL = `${API_URL}/auth/login`;
