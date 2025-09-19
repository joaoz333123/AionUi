/**
 * @license
 * Copyright 2025 AionUi (aionui.com)
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import Layout from './layout';
import Router from './router';
import Sider from './sider';
import { WorkspaceBoardProvider } from './hooks/useWorkspaceBoard';
import { AuditTrailProvider } from './hooks/useAuditTrail';

const Main = () => {
  return (
    <WorkspaceBoardProvider>
      <AuditTrailProvider>
        <Router layout={<Layout sider={<Sider></Sider>}></Layout>}></Router>
      </AuditTrailProvider>
    </WorkspaceBoardProvider>
  );
};

export default Main;
