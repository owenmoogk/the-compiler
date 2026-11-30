import { MantineProvider } from '@mantine/core';
import '@mantine/core/styles.css';
import { Notifications } from '@mantine/notifications';
import '@mantine/notifications/styles.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import { mantineCssVariableResolver } from '@frontend/cssVariableResolver';
import { mantineTheme } from '@frontend/theme';

import Popup from './Popup';
import './popup.css';

createRoot(document.getElementById('root') as HTMLElement).render(
  <StrictMode>
    <MantineProvider
      defaultColorScheme="auto"
      theme={mantineTheme}
      cssVariablesResolver={mantineCssVariableResolver}
    >
      <Notifications position="top-center" />
      <Popup />
    </MantineProvider>
  </StrictMode>
);
